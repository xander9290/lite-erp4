import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { ModelValidationError, type ActionContext, type ReactionContext } from "@/lib/orm";
import { AccessError } from "@/lib/auth/policy";
import { assignSequences } from "@/lib/orm/sequence.server";
import { recordActivity } from "@/lib/orm/activity.server";
import { nestedWrite } from "@/lib/orm/environment";
import { decimal, divide, MILLION, assertStep } from "./arithmetic";
import { adjustStock, lockValuations, postMovement, saveValuations } from "./ledger";
import { document } from "./documents";
import { receivingApplications, settleReceivingApplications } from "./receiving-applications";
import { inventoryFolioPrefix } from "./folios";

type Reader = Pick<ReactionContext, "tx" | "actor" | "company" | "env">;
const required = {
  "inventory.operation": ["companyId", "warehouseId", "state", "type", "destinationLocationId", "lineIds"],
  "inventory.movement": ["operationId", "productId", "uomId", "quantity", "sourceLocationId", "destinationLocationId"],
  "inventory.receivingallocation": ["receiptMovementId", "outgoingMovementId", "quantity", "companyId"],
  "inventory.storagerule": ["name", "active", "warehouseId", "companyId", "productId", "categoryId", "destinationLocationId"],
  "inventory.location": ["name", "parentId", "type", "warehouseId", "companyId", "active"],
  "product.product": ["name", "sku", "categoryId", "uomId", "active", "type"],
  "product.category": ["parentId"], "product.uom": ["name", "quantityStep", "active"],
};
export async function storagePlan(record: Readonly<Record<string, unknown>>, context: Reader) {
  const { authorizeModel, readActorElementPolicies } = await import("@/lib/access/engine");
  if (!record.id || record.state !== "confirmed" || record.putawayOfId || !context.company || record.companyId !== context.company.id) throw new ModelValidationError("Usa un documento de recepción confirmado de la sucursal activa.");
  const policies = await readActorElementPolicies(context.tx, context.actor);
  for (const [model, fields] of Object.entries(required)) {
    await authorizeModel(context.tx, context.actor, model, "read");
    if (fields.some(field => policies.fieldAccess[model]?.[field]?.noRead)) throw new AccessError("DENIED");
  }
  const location = record.destinationLocationId ? await context.env.InventoryLocation.read(String(record.destinationLocationId), ["type", "warehouseId", "active", "companyId"]) : null;
  if (!location || location.type !== "receiving" || location.companyId !== context.company.id || !location.warehouseId) throw new ModelValidationError("Este documento no ingresó mercancía a Recepción.");
  if (!(record.type === "receipt" || record.type === "transfer")) throw new ModelValidationError("El acomodo automático corresponde a compras y traslados recibidos.");
  const warehouse = await context.env.InventoryWarehouse.read(location.warehouseId, ["active", "companyId"]);
  if (!location.active || !warehouse?.active || warehouse.companyId !== context.company.id) throw new ModelValidationError("Reactiva el almacén y su Recepción antes de acomodar.");
  const incoming = await context.tx.inventoryMovement.findMany({ where: { operationId: String(record.id), destinationLocationId: location.id, companyId: context.company.id }, orderBy: { posting: "asc" }, take: 51 });
  if (!incoming.length || incoming.length > 50) throw new ModelValidationError("La recepción debe tener entre 1 y 50 movimientos.");
  const movementScope = (await authorizeModel(context.tx, context.actor, "inventory.movement", "read") ?? {}) as Prisma.InventoryMovementWhereInput;
  const allocationScope = (await authorizeModel(context.tx, context.actor, "inventory.receivingallocation", "read") ?? {}) as Prisma.InventoryReceivingallocationWhereInput;
  const rows = [];
  const balances = new Map<string, Awaited<ReturnType<typeof receivingApplications>>>();
  for (const input of incoming) {
    let applications = balances.get(input.productId);
    if (!applications) {
      applications = await receivingApplications(context, location.id, input.productId);
      if (await context.tx.inventoryMovement.count({ where: { AND: [{ id: { in: applications.movementIds } }, movementScope] } }) !== applications.movementIds.length) throw new AccessError("DENIED");
      if (await context.tx.inventoryReceivingallocation.count({ where: { AND: [{ id: { in: applications.allocationIds } }, allocationScope] } }) !== applications.allocationIds.length) throw new AccessError("DENIED");
      balances.set(input.productId, applications);
    }
    const amount = applications.remaining.get(input.id) ?? 0n;
    const product = await context.env.ProductProduct.read(input.productId, ["name", "sku", "categoryId", "active", "type", "uomId"]);
    if (!product) throw new AccessError("DENIED");
    const unit = await context.env.ProductUom.read(input.uomId, ["name", "quantityStep", "active"]);
    if (!unit) throw new AccessError("DENIED");
    let categoryId = product.categoryId;
    const categories: string[] = [];
    while (categoryId) {
      if (categories.includes(categoryId) || categories.length >= 4) throw new ModelValidationError("Revisa la jerarquía de categorías.");
      categories.push(categoryId);
      const category = await context.env.ProductCategory.read(categoryId, ["parentId"]);
      if (!category) throw new AccessError("DENIED");
      categoryId = category.parentId;
    }
    const candidates = amount > 0n ? await context.tx.inventoryStoragerule.findMany({ where: { companyId: context.company.id, warehouseId: location.warehouseId, active: true, OR: [{ productId: input.productId }, { categoryId: { in: categories } }] } }) : [];
    candidates.sort((a, b) => (a.productId ? -1 : categories.indexOf(a.categoryId!)) - (b.productId ? -1 : categories.indexOf(b.categoryId!)));
    const selected = candidates[0];
    const rule = selected ? await context.env.InventoryStoragerule.read(selected.id, ["name", "destinationLocationId", "active", "productId", "categoryId", "warehouseId", "companyId"]) : null;
    if (selected && !rule) throw new AccessError("DENIED");
    const target = rule ? await context.env.InventoryLocation.read(rule.destinationLocationId, ["name", "parentId", "type", "warehouseId", "active", "companyId"]) : null;
    const invalid = Boolean(rule && (!target || !target.active || target.type !== "internal" || target.warehouseId !== location.warehouseId || target.companyId !== context.company.id));
    const labels = target ? await (await import("@/lib/modules/registry")).modelService("inventory.location").lookupInTransaction(context.tx, context.actor, { id: target.id, query: "", page: 1, pageSize: 1 }) : null;
    rows.push({ input, product, unit, amount, rule, target, invalid, destination: labels?.items[0]?.label ?? null });
  }
  return { location, rows };
}

export async function storageStatus(record: Readonly<Record<string, unknown>>, context: Reader) {
  try {
    const plan = await storagePlan(record, context);
    return plan.rows.map(row => `${row.product.sku ? `[${row.product.sku}] ` : ""}${row.product.name}: ${decimal(row.amount, 6, 24)} ${row.unit.name} pendientes · ${row.invalid ? "Revisar destino de la regla" : row.destination ?? (row.amount ? "Sin regla; permanece en Recepción" : "Sin pendiente")}`).join("\n");
  } catch (error) {
    if (error instanceof AccessError) return "No tienes acceso suficiente para consultar el acomodo.";
    if (error instanceof ModelValidationError) return error.message;
    throw error;
  }
}

async function putawayType(context: ActionContext, warehouseId: string, sourceId: string) {
  const snapshot = await context.tx.inventoryWarehouse.findUniqueOrThrow({ where: { id: warehouseId }, select: { updatedAt: true } });
  await context.tx.inventoryWarehouse.update({ where: { id: warehouseId }, data: snapshot });
  const existing = await context.env.InventoryOperationtype.search(d => d.all(d.eq("warehouseId", warehouseId), d.eq("code", "ERP-PUT")), { fields: ["active", "type", "sourceLocationId", "companyId"], limit: 1 });
  if (existing.length) {
    if (!existing[0].active || existing[0].type !== "transfer" || existing[0].sourceLocationId !== sourceId || existing[0].companyId !== context.company!.id) throw new ModelValidationError("Revisa el tipo técnico ERP-PUT del almacén.");
    return existing[0].id;
  }
  const { modelService, getModuleModel } = await import("@/lib/modules/registry");
  const saved = await nestedWrite(context.tx, "InventoryOperationtype", () => modelService("inventory.operationtype").transaction.persist(context.tx, context.actor, { ...getModuleModel("inventory.operationtype")!.entry.contract.createDefaults(), name: "Acomodo de Recepción", code: "ERP-PUT", type: "transfer", companyId: context.company!.id, warehouseId, sourceLocationId: sourceId, destinationLocationId: null, backorderPolicy: "never", active: true }, "Tipo técnico de acomodo", { action: "crearTipoAcomodo" }));
  return String(saved.id);
}

export async function sendToStorage(record: Readonly<Record<string, unknown>>, context: ActionContext) {
  const { authorizeModel, readActorElementPolicies } = await import("@/lib/access/engine");
  const plan = await storagePlan(record, context);
  const pending = plan.rows.filter(row => row.amount > 0n);
  if (pending.some(row => row.invalid)) throw new ModelValidationError("Hay una regla con destino no disponible. Corrígela antes de enviar a ubicación.");
  const ready = pending.filter(row => row.rule && row.target);
  if (!ready.length) throw new ModelValidationError(pending.length ? "Los productos pendientes no tienen regla de almacenamiento; permanecen en Recepción." : "Esta recepción no tiene cantidades pendientes de acomodar.");
  const costs = await lockValuations(context, context.company!.parentId, ready.map(row => row.input.productId));
  // Reconcile older manual departures under the same matrix/product locks.
  for (const productId of [...new Set(ready.map(row => row.input.productId))]) await settleReceivingApplications(context, plan.location.id, productId);
  const policies = await readActorElementPolicies(context.tx, context.actor);
  for (const model of ["inventory.operation", "inventory.operationline"]) {
    await authorizeModel(context.tx, context.actor, model, "create"); await authorizeModel(context.tx, context.actor, model, "write");
    if (Object.values(policies.fieldAccess[model] ?? {}).some(policy => policy.noRead || policy.noWrite)) throw new AccessError("DENIED");
  }
  const typeId = await putawayType(context, plan.location.warehouseId!, plan.location.id);
  const { getModuleModel } = await import("@/lib/modules/registry");
  const contract = getModuleModel("inventory.operation")!.entry.contract;
  const sequence = await assignSequences(context.tx, "InventoryOperation", contract.metadata, { name: "" }, null, new Date(), await inventoryFolioPrefix(plan.location.warehouseId!, context));
  const confirmedAt = new Date();
  const doc = await context.tx.inventoryOperation.create({ data: { name: String(sequence.values.name), operationTypeId: typeId, companyId: context.company!.id, warehouseId: plan.location.warehouseId!, type: "transfer", state: "confirmed", backorderPolicy: "never", sourceLocationId: plan.location.id, destinationLocationId: null, putawayOfId: String(record.id), reference: String(record.name), confirmedAt, createBy: context.actor.id } });
  await adjustStock(context, context.company!.id, ready.flatMap(row => [{ productId: row.input.productId, locationId: plan.location.id, quantity: -row.amount }, { productId: row.input.productId, locationId: row.target!.id, quantity: row.amount }]));
  for (const row of ready) {
    if (!row.product.active || row.product.type !== "goods" || row.product.uomId !== row.input.uomId || !row.unit.active) throw new ModelValidationError("Revisa el producto y la unidad de la recepción antes de acomodar.");
    assertStep(decimal(row.amount, 6, 24), row.unit.quantityStep, "lineIds");
    const own = await context.tx.inventoryOperationline.create({ data: { operationId: doc.id, productId: row.input.productId, uomId: row.input.uomId, plannedQuantity: decimal(row.amount, 6, 24), doneQuantity: decimal(row.amount, 6, 24), putawayDestinationId: row.target!.id, storageRuleId: row.rule!.id, storageRuleSnapshot: `${row.rule!.name} · ${row.rule!.productId ? "Producto" : "Categoría"} → ${row.destination}`, createBy: context.actor.id } });
    const cost = costs.get(row.input.productId)!;
    await postMovement(document({ ...doc, lineIds: [] }), { id: own.id, productId: own.productId, uomId: own.uomId, plannedQuantity: own.plannedQuantity.toFixed(), doneQuantity: own.doneQuantity.toFixed(), inputUnitCost: null, costReason: null }, context, cost, row.amount, cost.state.average, divide(row.amount * cost.state.average, MILLION), confirmedAt, plan.location.id, row.target!.id, row.input.id);
  }
  await saveValuations(context, costs);
  const opScope = (await authorizeModel(context.tx, context.actor, "inventory.operation", "write") ?? {}) as Prisma.InventoryOperationWhereInput;
  if (!await context.tx.inventoryOperation.count({ where: { AND: [{ id: doc.id }, opScope] } })) throw new AccessError("DENIED");
  const lineScope = (await authorizeModel(context.tx, context.actor, "inventory.operationline", "write") ?? {}) as Prisma.InventoryOperationlineWhereInput;
  if (await context.tx.inventoryOperationline.count({ where: { AND: [{ operationId: doc.id }, lineScope] } }) !== ready.length) throw new AccessError("DENIED");
  await recordActivity(context.tx, "InventoryOperation", context.actor.id, contract.metadata, null, { id: doc.id });
  return {};
}
