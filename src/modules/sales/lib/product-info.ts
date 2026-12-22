import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { ModelActor, ModelContext } from "@/lib/orm";
import { AccessError } from "@/lib/auth/policy";
import { actorCompany } from "@/lib/company/context";
import { remainingQuantity } from "@/modules/product/lib/quantities";
import type { PriceRow } from "./price-options";
import { productPrices } from "./prices";
import { warehouseAvailability } from "./quote";
import { deliveryWarehouses } from "./warehouses";

const denied = (error: unknown) => error instanceof AccessError && error.code === "DENIED";

/** Quantity promised in confirmed orders of the active branch that has not left the warehouse yet. */
async function committed(tx: Prisma.TransactionClient, companyId: string, warehouseId: string, productId: string) {
  const { _sum } = await tx.salesOrderline.aggregate({ where: { productId, order: { companyId, warehouseId, state: { in: ["confirmed", "partial"] } } }, _sum: { baseQuantity: true, deliveredQuantity: true, closedQuantity: true } });
  return remainingQuantity(_sum.baseQuantity?.toFixed(6), _sum.deliveredQuantity?.toFixed(6), _sum.closedQuantity?.toFixed(6));
}

/**
 * What a seller asks about a product. Stock of sister branches is an exception approved for Ventas
 * (2026-12-21): only warehouse, branch and internal quantity, inside the same parent company and
 * for whoever can already read stock. Never costs, locations or movements.
 */
export async function productInfo(tx: Prisma.TransactionClient, actor: ModelActor, { warehouseId, productId }: { warehouseId: string; productId: string }) {
  const { modelService } = await import("@/lib/modules/registry");
  const company = await actorCompany(tx, actor);
  const warehouse = await modelService("inventory.warehouse").environment(tx, actor).read(warehouseId, ["name", "companyId"]);
  const product = await modelService("product.product").environment(tx, actor).read(productId, ["name", "sku", "type", "uomId"]);
  if (!company || !product || warehouse?.companyId !== company.id) throw new AccessError("DENIED");
  const stock = await warehouseAvailability(tx, actor, warehouseId, [productId]);
  let prices: PriceRow[] | null = null;
  try { prices = (await productPrices(tx, actor, [productId]))[productId]; } catch (error) { if (!denied(error)) throw error; }
  const goods = product.type === "goods";
  const rows = goods && stock ? await tx.inventoryStock.findMany({
    where: { productId, quantity: { gt: 0 }, location: { type: "internal", warehouseId: { not: warehouseId }, warehouse: { active: true, company: { parentId: company.parentId } } } },
    select: { quantity: true, location: { select: { warehouse: { select: { id: true, name: true, company: { select: { name: true } } } } } } },
  }) : [];
  const elsewhere = new Map<string, { id: string; warehouse: string; branch: string; quantity: typeof rows[number]["quantity"] }>();
  for (const { quantity, location } of rows) {
    const place = location.warehouse!, current = elsewhere.get(place.id);
    elsewhere.set(place.id, { id: place.id, warehouse: place.name, branch: place.company.name, quantity: current ? current.quantity.plus(quantity) : quantity });
  }
  return {
    product: `[${product.sku}] ${product.name}`, uomId: String(product.uomId), warehouse: String(warehouse.name), goods,
    quantity: stock?.[productId] ?? null, committed: goods && stock ? await committed(tx, company.id, warehouseId, productId) : null, prices,
    elsewhere: goods && stock ? [...elsewhere.values()].map(row => ({ ...row, quantity: row.quantity.toFixed(6) })).sort((a, b) => a.branch.localeCompare(b.branch, "es") || a.warehouse.localeCompare(b.warehouse, "es")) : null,
  };
}

/** Values shown in a new quotation; the server decides them again when it is saved. */
export async function orderDefaults(tx: Prisma.TransactionClient, actor: ModelActor) {
  const { modelService } = await import("@/lib/modules/registry");
  const { authorizeModel } = await import("@/lib/access/engine");
  await authorizeModel(tx, actor, "sales.order", "create");
  const env = { InventoryWarehouse: modelService("inventory.warehouse").environment(tx, actor), InventoryOperationtype: modelService("inventory.operationtype").environment(tx, actor) } as unknown as ModelContext["env"];
  return { userId: actor.id, companyId: (await actorCompany(tx, actor))?.id ?? null, warehouses: await deliveryWarehouses(env) };
}
