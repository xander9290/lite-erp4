import "server-only";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import type { ModelActor } from "@/lib/orm";
import { AccessError } from "@/lib/auth/policy";
import { replenishmentForRule } from "./replenishment";
import { requestCoverage, requestGap } from "./request-coverage";
import { quantity } from "./arithmetic";
import { requestRouting } from "./request-routing";

const ruleFields = ["companyId", "warehouseId", "productId", "active"];
const dependencies = {
  "inventory.transferrequest": ["name", "state", "companyId", "matrixId", "warehouseKey", "supplierCompanyId", "lineIds"],
  "inventory.transferrequestline": ["requestId", "productId", "requestedQuantity", "authorizedQuantity", "closedQuantity", "sentQuantity"],
};

/** Complete, recipient-owned coverage across every supplying branch. */
export async function replenishmentRequestSnapshot(tx: Prisma.TransactionClient, actor: ModelActor, id: string) {
  const { modelService, getModuleModel } = await import("@/lib/modules/registry");
  const { authorizeModel, readActorElementPolicies } = await import("@/lib/access/engine");
  const { actorCompany } = await import("@/lib/company/context");
  const snapshot = await replenishmentForRule(tx, actor, id);
  const rule = await modelService("inventory.replenishmentrule").environment(tx, actor).read(id, ruleFields);
  const company = await actorCompany(tx, actor);
  if (!rule || !company?.parentId || rule.companyId !== company.id) throw new AccessError("DENIED");
  const policies = await readActorElementPolicies(tx, actor);
  const scopes: Record<string, object> = {};
  for (const [model, fields] of Object.entries(dependencies)) {
    scopes[model] = await authorizeModel(tx, actor, model, "read") ?? {};
    if (fields.some(field => policies.fieldAccess[model]?.[field]?.noRead)) throw new AccessError("DENIED");
  }
  const base: Prisma.InventoryTransferrequestlineWhereInput = { productId: String(rule.productId), request: {
    companyId: company.id, matrixId: company.parentId, warehouseKey: String(rule.warehouseId), state: { in: ["draft", "requested", "approved", "attending"] },
  } };
  const visible: Prisma.InventoryTransferrequestlineWhereInput = { AND: [base, scopes["inventory.transferrequestline"] as Prisma.InventoryTransferrequestlineWhereInput,
    { request: scopes["inventory.transferrequest"] as Prisma.InventoryTransferrequestWhereInput }] };
  if (await tx.inventoryTransferrequestline.count({ where: base }) !== await tx.inventoryTransferrequestline.count({ where: visible })) throw new AccessError("DENIED");
  const rows = await tx.inventoryTransferrequestline.findMany({ where: visible, select: {
    requestedQuantity: true, authorizedQuantity: true, closedQuantity: true, sentQuantity: true,
    request: { select: { id: true, name: true, state: true } },
  }, orderBy: [{ request: { createdAt: "asc" } }, { requestId: "asc" }] });
  let covered = 0n;
  const drafts: { id: string; name: string; href: string }[] = [], requests: typeof drafts = [];
  const route = getModuleModel("inventory.transferrequest")!.entry.route;
  for (const row of rows) {
    covered += requestCoverage(row.request.state, {
      requestedQuantity: row.requestedQuantity.toFixed(6), authorizedQuantity: row.authorizedQuantity.toFixed(6),
      closedQuantity: row.closedQuantity.toFixed(6), sentQuantity: row.sentQuantity.toFixed(6),
    });
    const item = { id: row.request.id, name: row.request.name, href: `${route}/${encodeURIComponent(row.request.id)}` };
    (row.request.state === "draft" ? drafts : requests).push(item);
  }
  let canCreate = false;
  try {
    await authorizeModel(tx, actor, "inventory.transferrequest", "create");
    await authorizeModel(tx, actor, "inventory.transferrequestline", "create");
    canCreate = !["supplierCompanyId", "warehouseKey", "lineIds"].some(field => policies.fieldAccess["inventory.transferrequest"]?.[field]?.noWrite)
      && !["productId", "uomId", "requestedQuantity"].some(field => policies.fieldAccess["inventory.transferrequestline"]?.[field]?.noWrite);
  } catch (error) { if (!(error instanceof AccessError) || error.code !== "DENIED") throw error; }
  return { ...snapshot, ...requestGap(snapshot.suggestedQuantity, covered), drafts, requests, canCreate: canCreate && Boolean(rule.active) };
}

/** Caller owns a Serializable transaction. Locking the unique rule coordinates creators. */
export async function createReplenishmentRequest(tx: Prisma.TransactionClient, actor: ModelActor, id: string, supplierCompanyId: string) {
  const { modelService, getModuleModel } = await import("@/lib/modules/registry");
  const service = modelService("inventory.replenishmentrule");
  const rule = await service.environment(tx, actor).read(id, ruleFields);
  if (!rule) throw new AccessError("DENIED");
  await tx.$queryRaw`SELECT "id" FROM "inventory_replenishmentrule" WHERE "id" = ${id} FOR UPDATE`;
  const snapshot = await replenishmentRequestSnapshot(tx, actor, id);
  if (!snapshot.canCreate) throw new AccessError("DENIED");
  if (snapshot.drafts.length) return { kind: "draft" as const, href: snapshot.drafts[0].href };
  if (quantity(snapshot.remainingQuantity) <= 0n) return { kind: "covered" as const, snapshot };
  const routing = await requestRouting(tx, actor);
  if (!routing.suppliers.some(supplier => supplier.id === supplierCompanyId) || !routing.warehouses.some(warehouse => warehouse.id === rule.warehouseId)) throw new AccessError("DENIED");
  const product = await modelService("product.product").environment(tx, actor).read(String(rule.productId), ["uomId"]);
  if (!product) throw new AccessError("DENIED");
  const line: Record<string, unknown> = { ...getModuleModel("inventory.transferrequestline")!.entry.contract.createDefaults() };
  delete line.requestId;
  const document = await modelService("inventory.transferrequest").transaction.persist(tx, actor, {
    ...getModuleModel("inventory.transferrequest")!.entry.contract.createDefaults(),
    supplierCompanyId, warehouseKey: rule.warehouseId, reference: "Reabastecimiento",
    lineIds: [{ ...line, productId: rule.productId, uomId: product.uomId, requestedQuantity: snapshot.remainingQuantity }],
  }, "Solicitud desde reabastecimiento");
  return { kind: "created" as const, href: `${getModuleModel("inventory.transferrequest")!.entry.route}/${encodeURIComponent(String(document.id))}` };
}

/** Retry the whole snapshot after SSI rejects a competing creator. */
export async function prepareReplenishmentRequest(prisma: PrismaClient, actor: ModelActor, id: string, supplierCompanyId: string) {
  const { withActor } = await import("@/lib/modules/registry");
  for (let attempt = 0; ; attempt++) {
    try {
      return await withActor(actor, () => prisma.$transaction(tx => createReplenishmentRequest(tx, actor, id, supplierCompanyId), { isolationLevel: "Serializable", timeout: 15000 }));
    } catch (error) {
      if (attempt === 2 || !(error && typeof error === "object" && "code" in error && error.code === "P2034")) throw error;
    }
  }
}
