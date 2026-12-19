import "server-only";
import { ModelValidationError, type ModelContext, type ActionContext, type ReactionContext } from "@/lib/orm";
import { AccessError } from "@/lib/auth/policy";
import { assignSequences } from "@/lib/orm/sequence.server";
import { inventoryFolioPrefix } from "./folios";
import { recordActivity } from "@/lib/orm/activity.server";
import { assertStep, deliver, quantity, units } from "./arithmetic";
import { adjustStock, lockValuations, postMovement, saveValuations, type LockedCost } from "./ledger";
import { quarantineLocation } from "./quarantine-locations";
import { customerReturnCost } from "./return-values";
import { document } from "./documents";

type Return = { id?: string; name: string; state: string; originalMovementId: string; companyId: string; warehouseId: string; productId: string; uomId: string; type: "customer" | "supplier"; quantity: string; locationId: string | null; reason: string | null; confirmedAt: string | null };
function fail(message: string): never { throw new ModelValidationError(message); }

async function original(id: string, context: Pick<ReactionContext, "env" | "company">) {
  const row = await context.env.InventoryMovement.read(id, ["type", "companyId", "productId", "uomId", "operationId", "sourceLocationId", "destinationLocationId", "quantity"]);
  if (!row || row.companyId !== context.company?.id || !["receipt", "delivery"].includes(row.type)) fail("Selecciona una compra o entrega original confirmada de la sucursal activa.");
  const operation = await context.env.InventoryOperation.read(row.operationId, ["state", "warehouseId", "companyId", "operationTypeId", "branchTransferKey", "stockReturnId"]);
  if (!operation || operation.state !== "confirmed" || operation.companyId !== context.company.id || operation.branchTransferKey || operation.stockReturnId) fail("El origen debe ser una compra o entrega ordinaria confirmada.");
  return { row, operation };
}

export async function returnDefaults(id: string, context: Pick<ReactionContext, "env" | "company">) {
  const { row, operation } = await original(id, context);
  return { companyId: row.companyId, warehouseId: operation.warehouseId, productId: row.productId, uomId: row.uomId, type: row.type === "delivery" ? "customer" : "supplier", locationId: row.type === "receipt" ? row.destinationLocationId : null };
}

export async function prepareStockReturn(values: Record<string, unknown>, context: ModelContext) {
  const next = values as unknown as Return, previous = context.previous as unknown as Return | null;
  if (previous && previous.state !== "draft") fail("Las devoluciones cerradas son inmutables; conserva el original.");
  const copied = await returnDefaults(next.originalMovementId, context);
  if (previous && previous.originalMovementId === next.originalMovementId && ["companyId", "warehouseId", "productId", "uomId", "type"].some(key => values[key] !== context.previous?.[key])) fail("Conserva los datos del movimiento original.");
  const cancelling = previous?.state === "draft" && context.action === "cancelar" && next.state === "cancelled";
  const confirming = previous?.state === "draft" && context.action === "confirmar" && next.state === "confirmed" && Boolean(next.confirmedAt);
  if (!confirming && !cancelling && (next.state !== "draft" || next.confirmedAt)) fail("Las devoluciones nuevas comienzan en Borrador, sin ejecución.");
  if (cancelling && next.confirmedAt) fail("Cancelar no confirma mercancía.");
  if (confirming && (!next.reason?.trim() || quantity(next.quantity) <= 0n)) fail("Confirma una cantidad positiva con motivo.");
  const unit = await context.env.ProductUom.read(copied.uomId, ["quantityStep"]);
  if (!unit) fail("La unidad original no está disponible.");
  assertStep(next.quantity, unit.quantityStep, "quantity");
  if (copied.type === "customer" && next.locationId) fail("Las devoluciones de cliente ingresan siempre a cuarentena.");
  return { ...values, ...copied, locationId: copied.type === "customer" ? null : next.locationId ?? copied.locationId };
}

export async function confirmStockReturn(input: unknown, context: ActionContext) {
  const record = input as Return;
  if (!record.id || record.state !== "draft" || !record.reason?.trim() || quantity(record.quantity) <= 0n) fail("Confirma el borrador con cantidad positiva y motivo.");
  const { row, operation } = await original(record.originalMovementId, context);
  const copied = await returnDefaults(record.originalMovementId, context);
  if (record.companyId !== context.company?.id || Object.entries(copied).some(([key, value]) => key !== "locationId" && record[key as keyof Return] !== value)) fail("La identidad de la devolución no coincide con el original.");
  const unit = await context.env.ProductUom.read(record.uomId, ["quantityStep"]);
  if (!unit) fail("La unidad no está disponible.");
  assertStep(record.quantity, unit.quantityStep, "quantity");
  const warehouse = await context.env.InventoryWarehouse.read(record.warehouseId, ["active", "companyId"]);
  if (!warehouse?.active || warehouse.companyId !== record.companyId) fail("Reactiva el almacén original antes de devolver.");
  const customer = record.type === "customer";
  const counterpartId = customer ? row.destinationLocationId : row.sourceLocationId;
  const counterpart = counterpartId ? await context.env.InventoryLocation.read(counterpartId, ["type", "companyId", "active"]) : null;
  if (!counterpart?.active || counterpart.companyId !== record.companyId || counterpart.type !== (customer ? "customer" : "supplier")) fail("Reactiva la contraparte original compatible de la sucursal.");
  // Same matrix/product lock as all ordinary postings. Concurrent returns cannot
  // observe and consume the same original remainder under Serializable.
  const costs = await lockValuations(context, context.company!.parentId, [record.productId]);
  const returned = await context.tx.inventoryStockreturn.aggregate({ where: { originalMovementId: record.originalMovementId, state: "confirmed" }, _sum: { quantity: true } });
  const remaining = quantity(row.quantity) - quantity(returned._sum.quantity?.toFixed() ?? "0"), amount = quantity(record.quantity);
  if (amount > remaining) fail("La devolución supera la cantidad aún retornable del movimiento original.");
  const location = customer ? await quarantineLocation(context, record.warehouseId, true) : record.locationId ? await context.env.InventoryLocation.read(record.locationId, ["type", "companyId", "warehouseId", "active"]) : null;
  if (!location?.active || location.companyId !== record.companyId || location.warehouseId !== record.warehouseId || !(customer ? ["quarantine"] : ["internal", "quarantine", "receiving"]).includes(location.type)) fail("Selecciona una ubicación activa del almacén original; interna, Recepción o Cuarentena para proveedor.");
  const cost = costs.get(record.productId)!;
  let unitCost = cost.state.average, value: bigint;
  if (customer) {
    // Read historical money only after authorizing the original movement. It is
    // never accepted from the browser nor published in this operational document.
    const historical = await context.tx.inventoryMovement.findUniqueOrThrow({ where: { id: record.originalMovementId } });
    const posted = await context.tx.inventoryMovement.aggregate({ where: { operation: { stockReturnId: { not: null }, stockReturn: { originalMovementId: record.originalMovementId } } }, _sum: { value: true } });
    const result = customerReturnCost(cost.state, amount, remaining, units(historical.value.toFixed(), 12) - units(posted._sum.value?.toFixed() ?? "0", 12), units(historical.unitCost.toFixed(), 12));
    cost.state = result.next; unitCost = result.unitCost; value = result.value;
  } else {
    const result = deliver(cost.state, amount); cost.state = result.next; value = result.value;
  }
  await adjustStock(context, record.companyId, [{ productId: record.productId, locationId: location.id, quantity: customer ? amount : -amount }]);
  await returnOperation(record, operation.operationTypeId, customer ? counterpartId! : location.id, customer ? location.id : counterpartId!, cost, unitCost, value, context);
  await saveValuations(context, costs);
  return { state: "confirmed", confirmedAt: new Date().toISOString() };
}

async function returnOperation(record: Return, operationTypeId: string, sourceLocationId: string, destinationLocationId: string, cost: LockedCost, unitCost: bigint, value: bigint, context: ActionContext) {
  const { authorizeModel, readActorElementPolicies } = await import("@/lib/access/engine");
  for (const model of ["inventory.operation", "inventory.operationline"]) {
    await authorizeModel(context.tx, context.actor, model, "create"); await authorizeModel(context.tx, context.actor, model, "write");
  }
  const policies = await readActorElementPolicies(context.tx, context.actor);
  for (const model of ["inventory.operation", "inventory.operationline"]) if (Object.values(policies.fieldAccess[model] ?? {}).some(field => field.noRead || field.noWrite)) throw new AccessError("DENIED");
  const { getModuleModel } = await import("@/lib/modules/registry");
  const contract = getModuleModel("inventory.operation")!.entry.contract;
  const sequence = await assignSequences(context.tx, "InventoryOperation", contract.metadata, { name: "" }, null, new Date(), await inventoryFolioPrefix(record.warehouseId, context));
  const confirmedAt = new Date();
  const saved = await context.tx.inventoryOperation.create({ data: { name: String(sequence.values.name), state: "confirmed", companyId: record.companyId, warehouseId: record.warehouseId, operationTypeId,
    type: record.type === "customer" ? "customer_return" : "supplier_return", backorderPolicy: "never", sourceLocationId, destinationLocationId, stockReturnId: record.id, confirmedAt, reference: record.name, quarantineReason: record.reason, createBy: context.actor.id } });
  const line = await context.tx.inventoryOperationline.create({ data: { operationId: saved.id, productId: record.productId, uomId: record.uomId, plannedQuantity: record.quantity, doneQuantity: record.quantity, createBy: context.actor.id } });
  await postMovement(document({ ...saved, lineIds: [] }), { id: line.id, productId: record.productId, uomId: record.uomId, plannedQuantity: record.quantity, doneQuantity: record.quantity, inputUnitCost: null, costReason: null }, context, cost, quantity(record.quantity), unitCost, value, confirmedAt);
  await recordActivity(context.tx, "InventoryOperation", context.actor.id, contract.metadata, null, { id: saved.id });
}
