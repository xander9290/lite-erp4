import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { ModelActor, ReactionContext } from "@/lib/orm";
import { AccessError } from "@/lib/auth/policy";
import { replenishmentAmounts } from "./replenishment-values";
import { quantity } from "./arithmetic";

const required = {
  "inventory.replenishmentrule": ["companyId", "warehouseId", "productId", "minimumQuantity", "maximumQuantity", "active", "supplyMethod", "sourceWarehouseId"],
  "inventory.stock": ["companyId", "locationId", "productId", "quantity", "availableQuantity", "receivingQuantity"],
  "inventory.location": ["companyId", "warehouseId", "type"],
  "inventory.warehouse": ["companyId", "active"],
  "inventory.branchtransfer": ["destinationWarehouseKey", "destinationCompanyId", "matrixId", "state"],
  "inventory.branchtransferline": ["transferId", "productId", "incomingQuantity"],
  "product.product": ["type", "active", "uomId"], "product.uom": ["name", "symbol", "quantityStep", "active"],
};
const empty = (suggestionStatus: string) => ({ unitName: "", availableQuantity: "0.000000", receivingQuantity: "0.000000", incomingQuantity: "0.000000", consideredQuantity: "0.000000", suggestedQuantity: "0.000000", suggestionStatus });

/** A live advisory snapshot, never a reservation or a persisted replenishment order. */
export async function replenishmentSnapshot(values: Readonly<Record<string, unknown>>, context: Pick<ReactionContext, "tx" | "actor" | "id" | "company"> & { env: Pick<ReactionContext["env"], "InventoryWarehouse" | "ProductProduct" | "ProductUom"> }) {
  const { authorizeModel, readActorElementPolicies } = await import("@/lib/access/engine");
  if (!values.warehouseId || !values.productId || !values.maximumQuantity) return empty("Completa la regla");
  if (!values.active) return empty("Inactiva");
  if (!context.company || values.companyId !== context.company.id) throw new AccessError("DENIED");
  const policies = await readActorElementPolicies(context.tx, context.actor);
  const scopes: Record<string, object> = {};
  for (const [model, fields] of Object.entries(required)) {
    scopes[model] = await authorizeModel(context.tx, context.actor, model, "read") ?? {};
    if (fields.some(field => policies.fieldAccess[model]?.[field]?.noRead)) throw new AccessError("DENIED");
  }
  const warehouse = await context.env.InventoryWarehouse.read(String(values.warehouseId), ["companyId", "active"]);
  const product = await context.env.ProductProduct.read(String(values.productId), ["active", "type", "uomId"]);
  if (!warehouse || !product || warehouse.companyId !== context.company.id) throw new AccessError("DENIED");
  const unit = await context.env.ProductUom.read(product.uomId, ["name", "symbol", "quantityStep", "active"]);
  if (!unit) throw new AccessError("DENIED");
  if (!warehouse.active || !product.active || product.type !== "goods" || !unit.active) return empty("Revisa almacén, producto y UdM activos");
  if (quantity(String(values.minimumQuantity)) % quantity(unit.quantityStep) || quantity(String(values.maximumQuantity)) % quantity(unit.quantityStep)) return empty("Actualiza los límites a la UdM vigente");
  if (values.supplyMethod === "transfer") {
    const source = values.sourceWarehouseId ? await context.env.InventoryWarehouse.read(String(values.sourceWarehouseId), ["active", "companyId"]) : null;
    if (!source) throw new AccessError("DENIED");
    if (!source.active || source.companyId !== context.company.id || source.id === warehouse.id) return empty("Revisa el almacén abastecedor");
  }
  const base: Prisma.InventoryStockWhereInput = { companyId: context.company.id, productId: String(values.productId), location: { companyId: context.company.id, warehouseId: warehouse.id, type: { in: ["internal", "receiving"] } } };
  const visible: Prisma.InventoryStockWhereInput = { AND: [base, scopes["inventory.stock"] as Prisma.InventoryStockWhereInput, { location: scopes["inventory.location"] as Prisma.InventoryLocationWhereInput }] };
  // Refuse incomplete totals instead of quietly treating hidden stock as zero.
  if (await context.tx.inventoryStock.count({ where: base }) !== await context.tx.inventoryStock.count({ where: visible })) throw new AccessError("DENIED");
  const available = await context.tx.inventoryStock.aggregate({ where: { AND: [visible, { location: { type: "internal" } }] }, _sum: { quantity: true } });
  const receiving = await context.tx.inventoryStock.aggregate({ where: { AND: [visible, { location: { type: "receiving" } }] }, _sum: { quantity: true } });
  const transferBase: Prisma.InventoryBranchtransferWhereInput = { matrixId: context.company.parentId, destinationCompanyId: context.company.id, destinationWarehouseKey: warehouse.id, state: "transit" };
  const lineBase: Prisma.InventoryBranchtransferlineWhereInput = { productId: String(values.productId), transfer: transferBase };
  const lineVisible: Prisma.InventoryBranchtransferlineWhereInput = { AND: [lineBase, scopes["inventory.branchtransferline"] as Prisma.InventoryBranchtransferlineWhereInput, { transfer: scopes["inventory.branchtransfer"] as Prisma.InventoryBranchtransferWhereInput }] };
  if (await context.tx.inventoryBranchtransferline.count({ where: lineBase }) !== await context.tx.inventoryBranchtransferline.count({ where: lineVisible })) throw new AccessError("DENIED");
  const transit = await context.tx.inventoryBranchtransferline.aggregate({ where: lineVisible, _sum: { incomingQuantity: true } });
  const availableQuantity = available._sum.quantity?.toFixed(6) ?? "0.000000";
  const incomingQuantity = transit._sum.incomingQuantity?.toFixed(6) ?? "0.000000";
  const amounts = replenishmentAmounts(String(values.minimumQuantity), String(values.maximumQuantity), availableQuantity, incomingQuantity, unit.quantityStep);
  return { unitName: unit.symbol ? `${unit.name} (${unit.symbol})` : unit.name, availableQuantity, receivingQuantity: receiving._sum.quantity?.toFixed(6) ?? "0.000000", incomingQuantity, ...amounts,
    suggestionStatus: quantity(amounts.suggestedQuantity) > 0n ? "Reponer" : "Sin reposición sugerida" };
}

/** Saved-rule read path for read-only forms; never accepts a browser draft. */
export async function replenishmentForRule(tx: Prisma.TransactionClient, actor: ModelActor, id: string) {
  const { modelService } = await import("@/lib/modules/registry");
  const { actorCompany } = await import("@/lib/company/context");
  const { authorizeModelEntry } = await import("@/lib/access/engine");
  await authorizeModelEntry(tx, actor, "inventory.replenishmentrule");
  const values = await modelService("inventory.replenishmentrule").environment(tx, actor).read(id, ["companyId", "warehouseId", "productId", "minimumQuantity", "maximumQuantity", "supplyMethod", "sourceWarehouseId", "active"]);
  if (!values) throw new AccessError("DENIED");
  return replenishmentSnapshot(values, { tx, actor, id, company: await actorCompany(tx, actor), env: {
    InventoryWarehouse: modelService("inventory.warehouse").environment(tx, actor),
    ProductProduct: modelService("product.product").environment(tx, actor),
    ProductUom: modelService("product.uom").environment(tx, actor),
  } as unknown as Pick<ReactionContext["env"], "InventoryWarehouse" | "ProductProduct" | "ProductUom"> });
}
