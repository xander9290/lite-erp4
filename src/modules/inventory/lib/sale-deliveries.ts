import "server-only";
import { ModelValidationError, type ActionContext } from "@/lib/orm";
import { recordActivity } from "@/lib/orm/activity.server";
import { assignSequences } from "@/lib/orm/sequence.server";
import { assertStep, decimal, deliver, quantity } from "./arithmetic";
import { takeFrom } from "./delivery-sources";
import { document } from "./documents";
import { inventoryFolioPrefix } from "./folios";
import { adjustStock, lockValuations, postMovement, saveValuations } from "./ledger";
import { authorizePosting } from "./posting";

export type SaleDelivery = Readonly<{ warehouseId: string; reference: string; lines: readonly Readonly<{ productId: string; uomId: string; quantity: string }>[] }>;

/** The warehouse's own delivery type says which customer location receives the goods. */
async function deliveryType(warehouseId: string, context: ActionContext) {
  const types = await context.env.InventoryOperationtype.search(d => d.all(d.eq("warehouseId", warehouseId), d.eq("companyId", context.company!.id), d.eq("type", "delivery"), d.eq("active", true)), { fields: ["sourceLocationId", "destinationLocationId"], order: "code", limit: 50 });
  const targets = await context.env.InventoryLocation.readMany([...new Set(types.flatMap(type => type.destinationLocationId ? [type.destinationLocationId] : []))], ["type", "active"]);
  const usable = new Set(targets.filter(target => target.active && target.type === "customer").map(target => target.id));
  const type = types.find(type => type.destinationLocationId && usable.has(type.destinationLocationId));
  if (!type) throw new ModelValidationError("Falta el destino de las entregas. En Inventario → Configuración → Tipos de operación, abre el de clase Entrega de este almacén y elige como destino una ubicación de tipo Cliente.");
  return { id: type.id, sourceLocationId: type.sourceLocationId, destinationLocationId: type.destinationLocationId! };
}

/**
 * Posts goods already sold elsewhere as one confirmed, immutable delivery. They leave the type's
 * usual location first and then the other internal ones of the warehouse, by name; Recepción and
 * Cuarentena are never used. Nothing stays pending here: the remainder belongs to the caller's
 * document. It must run inside the caller's Serializable action, with Inventory permissions.
 */
export async function deliverSale({ warehouseId, reference, lines }: SaleDelivery, context: ActionContext) {
  if (!context.company) throw new ModelValidationError("Selecciona una sucursal activa.");
  const company = context.company;
  await authorizePosting(context);
  const warehouse = await context.env.InventoryWarehouse.read(warehouseId, ["active", "companyId"]);
  if (!warehouse?.active || warehouse.companyId !== company.id) throw new ModelValidationError("El almacén de salida no está activo en esta sucursal.");
  const type = await deliveryType(warehouseId, context);
  const productIds = [...new Set(lines.map(line => line.productId))];
  const products = new Map((await context.env.ProductProduct.readMany(productIds, ["name", "type", "active", "uomId"])).map(product => [product.id, product]));
  const units = new Map((await context.env.ProductUom.readMany([...new Set(lines.map(line => line.uomId))], ["active", "quantityStep"])).map(unit => [unit.id, unit]));
  // One total per product: two lines of the order cannot use the same stock.
  const totals = new Map<string, bigint>();
  for (const line of lines) {
    const product = products.get(line.productId), unit = units.get(line.uomId);
    if (!product?.active || product.type !== "goods" || product.uomId !== line.uomId || !unit?.active || quantity(line.quantity) <= 0n) throw new ModelValidationError("Sólo se entregan productos físicos activos, en su unidad de medida vigente.");
    assertStep(line.quantity, unit.quantityStep);
    totals.set(line.productId, (totals.get(line.productId) ?? 0n) + quantity(line.quantity));
  }

  // Same order as every other posting: cost rows first, then stock.
  const costs = await lockValuations(context, company.parentId, productIds);
  const locations = await context.env.InventoryLocation.search(d => d.all(d.eq("warehouseId", warehouseId), d.eq("companyId", company.id), d.eq("type", "internal"), d.eq("active", true)), { fields: ["name"], order: "name", limit: 500 });
  const position = new Map([...locations].sort((a, b) => Number(b.id === type.sourceLocationId) - Number(a.id === type.sourceLocationId)).map((location, index) => [location.id, index]));
  const balances = (await context.tx.inventoryStock.findMany({ where: { companyId: company.id, productId: { in: productIds }, locationId: { in: [...position.keys()] }, quantity: { gt: 0 } }, select: { productId: true, locationId: true, quantity: true } }))
    .map(row => ({ ...row, quantity: quantity(row.quantity.toFixed()) })).sort((a, b) => position.get(a.locationId)! - position.get(b.locationId)!);
  const parts = [...totals].flatMap(([productId, amount]) => {
    const taken = takeFrom(amount, balances.filter(row => row.productId === productId));
    if (!taken) throw new ModelValidationError(`No hay existencias suficientes de ${products.get(productId)!.name} en el almacén. Entrega lo disponible; el resto queda pendiente en el pedido.`);
    return taken.map(({ source, quantity: part }) => ({ productId, locationId: source.locationId, amount: part }));
  });
  if (parts.length > 50) throw new ModelValidationError("La mercancía sale de demasiadas ubicaciones para un solo documento. Entrega menos productos a la vez.");
  await adjustStock(context, company.id, parts.map(({ productId, locationId, amount }) => ({ productId, locationId, quantity: -amount })));

  const { getModuleModel } = await import("@/lib/modules/registry");
  const contract = getModuleModel("inventory.operation")!.entry.contract;
  const confirmedAt = new Date(), origins = new Set(parts.map(part => part.locationId));
  const sequence = await assignSequences(context.tx, "InventoryOperation", contract.metadata, { name: "" }, null, confirmedAt, await inventoryFolioPrefix(warehouseId, context));
  const saved = await context.tx.inventoryOperation.create({ data: {
    name: String(sequence.values.name), state: "confirmed", companyId: company.id, warehouseId, operationTypeId: type.id, type: "delivery", backorderPolicy: "never",
    // With several origins, each movement keeps its own.
    sourceLocationId: origins.size === 1 ? parts[0].locationId : null, destinationLocationId: type.destinationLocationId,
    confirmedAt, reference: reference.slice(0, 120), createBy: context.actor.id,
  } });
  const record = document({ ...saved, lineIds: [] });
  for (const { productId, locationId, amount } of parts) {
    const cost = costs.get(productId)!, unitCost = cost.state.average, text = decimal(amount, 6, 24);
    const data = { productId, uomId: products.get(productId)!.uomId, plannedQuantity: text, doneQuantity: text, inputUnitCost: null, costReason: null };
    const own = await context.tx.inventoryOperationline.create({ data: { ...data, operationId: saved.id, createBy: context.actor.id } });
    const result = deliver(cost.state, amount);
    cost.state = result.next;
    await postMovement(record, { ...data, id: own.id }, context, cost, amount, unitCost, result.value, confirmedAt, locationId, type.destinationLocationId);
  }
  await saveValuations(context, costs);
  await recordActivity(context.tx, "InventoryOperation", context.actor.id, contract.metadata, null, { id: saved.id });
  return { id: saved.id, name: saved.name, confirmedAt };
}
