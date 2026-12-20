import "server-only";
import { ModelValidationError, type ActionContext } from "@/lib/orm";
import { AccessError } from "@/lib/auth/policy";
import { recordActivity } from "@/lib/orm/activity.server";
import { assignSequences } from "@/lib/orm/sequence.server";
import { assertStep, MILLION, quantity, receive } from "./arithmetic";
import { document } from "./documents";
import { inventoryFolioPrefix } from "./folios";
import { adjustStock, lockValuations, postMovement, saveValuations } from "./ledger";
import { receivingLocation } from "./receiving";

export type PurchaseArrival = Readonly<{ warehouseId: string; reference: string; costReason: string; lines: readonly Readonly<{ productId: string; uomId: string; quantity: string; unitCost: string }>[] }>;

/** The warehouse's own receipt type says which supplier location the goods come from. */
async function receiptType(warehouseId: string, context: ActionContext) {
  const types = await context.env.InventoryOperationtype.search(d => d.all(d.eq("warehouseId", warehouseId), d.eq("companyId", context.company!.id), d.eq("type", "receipt"), d.eq("active", true)), { fields: ["sourceLocationId"], order: "code", limit: 50 });
  const sources = await context.env.InventoryLocation.readMany([...new Set(types.flatMap(type => type.sourceLocationId ? [type.sourceLocationId] : []))], ["type", "active"]);
  const usable = new Set(sources.filter(source => source.active && source.type === "supplier").map(source => source.id));
  const type = types.find(type => type.sourceLocationId && usable.has(type.sourceLocationId));
  if (!type) throw new ModelValidationError("Falta un tipo de operación para recibir compras. En Inventario → Configuración → Tipos de operación, crea uno de clase Recepción para este almacén, con una ubicación de proveedor como origen.");
  return { id: type.id, sourceLocationId: type.sourceLocationId! };
}

/**
 * Posts goods already agreed elsewhere as one confirmed, immutable receipt into Recepción.
 * Nothing stays pending here: the remainder belongs to the caller's document. It must run
 * inside the caller's Serializable action, and the actor needs Inventory permissions.
 */
export async function receivePurchase({ warehouseId, reference, costReason, lines }: PurchaseArrival, context: ActionContext) {
  if (!context.company) throw new ModelValidationError("Selecciona una sucursal activa.");
  const { authorizeModel, readActorElementPolicies } = await import("@/lib/access/engine");
  for (const model of ["inventory.operation", "inventory.operationline"]) for (const permission of ["create", "write"] as const) await authorizeModel(context.tx, context.actor, model, permission);
  const policies = await readActorElementPolicies(context.tx, context.actor);
  for (const model of ["inventory.operation", "inventory.operationline"]) if (Object.values(policies.fieldAccess[model] ?? {}).some(field => field.noRead || field.noWrite)) throw new AccessError("DENIED");

  const location = (await receivingLocation(warehouseId, context))!;
  const type = await receiptType(warehouseId, context);
  const products = new Map((await context.env.ProductProduct.readMany([...new Set(lines.map(line => line.productId))], ["type", "active", "uomId"])).map(product => [product.id, product]));
  const units = new Map((await context.env.ProductUom.readMany([...new Set(lines.map(line => line.uomId))], ["active", "quantityStep"])).map(unit => [unit.id, unit]));
  for (const line of lines) {
    const product = products.get(line.productId), unit = units.get(line.uomId);
    if (!product?.active || product.type !== "goods" || product.uomId !== line.uomId || !unit?.active || quantity(line.quantity) <= 0n) throw new ModelValidationError("Sólo se reciben productos físicos activos, en su unidad de medida vigente.");
    assertStep(line.quantity, unit.quantityStep);
  }

  // Same order as every other posting: cost rows first, then stock.
  const costs = await lockValuations(context, context.company.parentId, lines.map(line => line.productId));
  await adjustStock(context, context.company.id, lines.map(line => ({ productId: line.productId, locationId: location.id, quantity: quantity(line.quantity) })));
  const { getModuleModel } = await import("@/lib/modules/registry");
  const contract = getModuleModel("inventory.operation")!.entry.contract;
  const confirmedAt = new Date();
  const sequence = await assignSequences(context.tx, "InventoryOperation", contract.metadata, { name: "" }, null, confirmedAt, await inventoryFolioPrefix(warehouseId, context));
  const saved = await context.tx.inventoryOperation.create({ data: {
    name: String(sequence.values.name), state: "confirmed", companyId: context.company.id, warehouseId, operationTypeId: type.id, type: "receipt", backorderPolicy: "never",
    sourceLocationId: type.sourceLocationId, destinationLocationId: location.id, confirmedAt, reference: reference.slice(0, 120), createBy: context.actor.id,
  } });
  const record = document({ ...saved, lineIds: [] });
  for (const line of lines) {
    const amount = quantity(line.quantity), input = quantity(line.unitCost), reason = input === 0n ? costReason : null, cost = costs.get(line.productId)!;
    const data = { productId: line.productId, uomId: line.uomId, plannedQuantity: line.quantity, doneQuantity: line.quantity, inputUnitCost: line.unitCost, costReason: reason };
    const own = await context.tx.inventoryOperationline.create({ data: { ...data, operationId: saved.id, createBy: context.actor.id } });
    cost.state = receive(cost.state, amount, input);
    await postMovement(record, { ...data, id: own.id }, context, cost, amount, input * MILLION, amount * input, confirmedAt);
  }
  await saveValuations(context, costs);
  await recordActivity(context.tx, "InventoryOperation", context.actor.id, contract.metadata, null, { id: saved.id });
  return { id: saved.id, name: saved.name, confirmedAt };
}
