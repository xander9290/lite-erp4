import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { ModelActor, ModelContext } from "@/lib/orm";
import { AccessError } from "@/lib/auth/policy";
import { actorCompany } from "@/lib/company/context";
import { customerConditions } from "@/modules/directory/lib/commercial-terms";
import { customerCredit } from "./credit";
import { priceLists } from "./prices";
import { productTerms } from "./terms";

export type QuoteRequest = { customerId: string | null; productId: string; packagingId: string | null };
export type LineQuote = { uomId: string; packagingQuantity: string; taxDetail: string; unitPrice: string | null; discount: string };

/** Values proposed when a product or packaging is chosen. Reads with the actor's own permissions; saving recalculates. */
export async function quoteLine(tx: Prisma.TransactionClient, actor: ModelActor, { customerId, productId, packagingId }: QuoteRequest): Promise<LineQuote> {
  // Dynamic imports avoid a model/registry initialization cycle.
  const { modelService } = await import("@/lib/modules/registry");
  const { authorizeModel } = await import("@/lib/access/engine");
  await authorizeModel(tx, actor, "sales.order", "create");
  const reader = (id: string) => modelService(id).environment(tx, actor);
  const env = {
    ProductProduct: reader("product.product"), ProductUom: reader("product.uom"),
    ProductPackaging: reader("product.packaging"), ProductTax: reader("product.tax"),
  } as unknown as ModelContext["env"];
  const terms = await productTerms(productId, packagingId, { env, tx });
  const [prices] = await priceLists(tx, actor, [{ productId, packagingId }]);
  return {
    uomId: terms.product.uomId, packagingQuantity: terms.packagingQuantity, taxDetail: JSON.stringify(terms.taxes),
    unitPrice: prices[0]?.price ?? null,
    discount: customerId ? (await customerConditions(tx, customerId)).discount : "0.00",
  };
}

/** Credit shown while selling; whoever cannot prepare orders never receives it. */
export async function creditSummary(tx: Prisma.TransactionClient, actor: ModelActor, customerId: string, orderId: string | null) {
  const { authorizeModel } = await import("@/lib/access/engine");
  await authorizeModel(tx, actor, "sales.order", "create");
  const { creditLimit, used, available, suspended, paymentDays } = await customerCredit(tx, customerId, orderId ?? undefined);
  return { creditLimit, used, available, suspended, hasCredit: paymentDays > 0 };
}

/**
 * Stock of internal locations of the warehouse, by product. Informative: it reserves nothing.
 * Services are left out. Null when the actor cannot see all of it: a partial total would mislead.
 */
export async function warehouseAvailability(tx: Prisma.TransactionClient, actor: ModelActor, warehouseId: string, productIds: readonly string[]): Promise<Record<string, string> | null> {
  const { modelService } = await import("@/lib/modules/registry");
  const { authorizeModel, readActorElementPolicies } = await import("@/lib/access/engine");
  await authorizeModel(tx, actor, "sales.order", "read");
  try {
    const company = await actorCompany(tx, actor);
    if (!company) return null;
    const stock = await authorizeModel(tx, actor, "inventory.stock", "read") ?? {};
    const location = await authorizeModel(tx, actor, "inventory.location", "read") ?? {};
    const policies = (await readActorElementPolicies(tx, actor)).fieldAccess["inventory.stock"];
    if (["productId", "locationId", "quantity", "availableQuantity"].some(field => policies?.[field]?.noRead)) return null;
    const products = await modelService("product.product").environment(tx, actor).readMany([...new Set(productIds)], ["type"]);
    const goods = products.filter(product => product.type === "goods").map(product => product.id);
    if (!goods.length) return {};
    const base: Prisma.InventoryStockWhereInput = { companyId: company.id, productId: { in: goods }, location: { companyId: company.id, warehouseId, type: "internal" } };
    const visible: Prisma.InventoryStockWhereInput = { AND: [base, stock as Prisma.InventoryStockWhereInput, { location: location as Prisma.InventoryLocationWhereInput }] };
    if (await tx.inventoryStock.count({ where: base }) !== await tx.inventoryStock.count({ where: visible })) return null;
    const rows = await tx.inventoryStock.groupBy({ by: ["productId"], where: visible, _sum: { quantity: true } });
    const totals = new Map(rows.map(row => [row.productId, row._sum.quantity?.toFixed(6) ?? "0.000000"]));
    return Object.fromEntries(goods.map(id => [id, totals.get(id) ?? "0.000000"]));
  } catch (error) {
    if (error instanceof AccessError && error.code === "DENIED") return null;
    throw error;
  }
}
