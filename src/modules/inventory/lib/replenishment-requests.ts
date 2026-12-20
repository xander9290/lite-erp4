import "server-only";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import type { ModelActor } from "@/lib/orm";
import { AccessError } from "@/lib/auth/policy";
import { replenishmentForRule } from "./replenishment";
import { requestCoverage, requestGap } from "./request-coverage";
import { decimal, quantity } from "./arithmetic";
import { requestRouting } from "./request-routing";
import { composedRule, type ReplenishmentSourceContext } from "./replenishment-sources";

const ruleFields = ["companyId", "warehouseId", "productId", "active", "supplyMethod"];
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
  // Other supplying modules (Compras) add what is already agreed; each source is shown apart.
  const sources = await (await composedRule()).replenishmentSources(sourceContext(tx, actor, company, id, rule));
  const fromSources = sources.reduce((sum, source) => sum + (source.coveredQuantity === null ? 0n : quantity(source.coveredQuantity)), 0n);
  return {
    ...snapshot, coveredQuantity: decimal(covered, 6), remainingQuantity: requestGap(snapshot.suggestedQuantity, covered + fromSources).remainingQuantity,
    // Named, never silent: the shortage leaves out what the actor cannot see.
    incomplete: sources.filter(source => source.coveredQuantity === null).map(source => source.label),
    sources, drafts, requests, canCreate: canCreate && Boolean(rule.active),
  };
}

function sourceContext(tx: Prisma.TransactionClient, actor: ModelActor, company: { id: string; parentId: string | null }, id: string, rule: Record<string, unknown>): ReplenishmentSourceContext {
  return { tx, actor, company: { id: company.id, parentId: company.parentId }, rule: {
    id, companyId: String(rule.companyId), warehouseId: String(rule.warehouseId), productId: String(rule.productId), supplyMethod: String(rule.supplyMethod), active: Boolean(rule.active),
  } };
}

/** Same lock and revalidation as requests; the supplying module writes its own draft. */
export async function createReplenishmentSource(tx: Prisma.TransactionClient, actor: ModelActor, id: string, key: string, choiceId: string) {
  const { modelService } = await import("@/lib/modules/registry");
  const { actorCompany } = await import("@/lib/company/context");
  const rule = await modelService("inventory.replenishmentrule").environment(tx, actor).read(id, ruleFields);
  if (!rule) throw new AccessError("DENIED");
  await tx.$queryRaw`SELECT "id" FROM "inventory_replenishmentrule" WHERE "id" = ${id} FOR UPDATE`;
  const snapshot = await replenishmentRequestSnapshot(tx, actor, id);
  const source = snapshot.sources.find(item => item.key === key);
  if (!source?.create || source.coveredQuantity === null || !rule.active) throw new AccessError("DENIED");
  if (source.drafts.length) return { kind: "draft" as const, href: source.drafts[0].href };
  if (quantity(snapshot.remainingQuantity) <= 0n) return { kind: "covered" as const, snapshot };
  if (!source.create.choices.some(choice => choice.id === choiceId)) throw new AccessError("DENIED");
  const company = await actorCompany(tx, actor);
  if (!company) throw new AccessError("DENIED");
  const { href } = await (await composedRule()).replenishmentCreate(key, choiceId, snapshot.remainingQuantity, sourceContext(tx, actor, company, id, rule));
  return { kind: "created" as const, href };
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
async function serializable<T>(prisma: PrismaClient, actor: ModelActor, work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  const { withActor } = await import("@/lib/modules/registry");
  for (let attempt = 0; ; attempt++) {
    try {
      return await withActor(actor, () => prisma.$transaction(work, { isolationLevel: "Serializable", timeout: 15000 }));
    } catch (error) {
      if (attempt === 2 || !(error && typeof error === "object" && "code" in error && error.code === "P2034")) throw error;
    }
  }
}

export const prepareReplenishmentRequest = (prisma: PrismaClient, actor: ModelActor, id: string, supplierCompanyId: string) =>
  serializable(prisma, actor, tx => createReplenishmentRequest(tx, actor, id, supplierCompanyId));

export const prepareReplenishmentSource = (prisma: PrismaClient, actor: ModelActor, id: string, key: string, choiceId: string) =>
  serializable(prisma, actor, tx => createReplenishmentSource(tx, actor, id, key, choiceId));
