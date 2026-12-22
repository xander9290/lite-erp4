import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { ModelActor } from "@/lib/orm";
import { AccessError } from "@/lib/auth/policy";
import { priceOptions, type PriceOption, type PriceRow } from "./price-options";

export type PriceRequest = Readonly<{ productId: string; packagingId: string | null }>;

/**
 * Active prices of each product and packaging, in the order they are offered. Reads with the actor's
 * own permissions; the record rule limits them to the parent company of the active branch.
 */
export async function priceLists(tx: Prisma.TransactionClient, actor: ModelActor, requests: readonly PriceRequest[]): Promise<PriceOption[][]> {
  if (!requests.length) return [];
  const { modelService } = await import("@/lib/modules/registry");
  const products = [...new Set(requests.map(request => request.productId))];
  const ids = [...new Set(requests.flatMap(request => request.packagingId ? [request.packagingId] : []))];
  const rows = await modelService("sales.saleprice").environment(tx, actor).search(
    d => d.all(d.in("productId", products), d.eq("active", true)), { fields: ["productId", "name", "packagingId", "price", "isDefault"], limit: 500 },
  ) as unknown as readonly (PriceRow & { productId: string })[];
  const packagings = new Map((ids.length ? await modelService("product.packaging").environment(tx, actor).readMany(ids, ["productId", "quantity"]) : []).map(row => [row.id, row]));
  return requests.map(({ productId, packagingId }) => {
    const packaging = packagingId ? packagings.get(packagingId) : undefined;
    if (packagingId && packaging?.productId !== productId) return [];
    return priceOptions(rows.filter(row => row.productId === productId), packagingId, String(packaging?.quantity ?? "1"));
  });
}

/** Every price captured for a product, with what the actor may do with them. */
export async function productPriceList(tx: Prisma.TransactionClient, actor: ModelActor, productId: string) {
  const { modelService } = await import("@/lib/modules/registry");
  const { authorizeModel } = await import("@/lib/access/engine");
  const allowed = async (operation: "create" | "write") => {
    try { await authorizeModel(tx, actor, "sales.saleprice", operation); return true; }
    catch (error) { if (error instanceof AccessError && error.code === "DENIED") return false; throw error; }
  };
  const rows = await modelService("sales.saleprice").environment(tx, actor).search(
    d => d.eq("productId", productId), { fields: ["name", "packagingId", "price", "isDefault", "active"], limit: 500 },
  ) as unknown as readonly (PriceRow & { id: string; active: boolean })[];
  const ids = [...new Set(rows.flatMap(row => row.packagingId ? [row.packagingId] : []))];
  const packagings = new Map((ids.length ? await modelService("product.packaging").environment(tx, actor).readMany(ids, ["name"]) : []).map(row => [row.id, String(row.name)]));
  return {
    canCreate: await allowed("create"), canWrite: await allowed("write"),
    prices: rows.map(({ id, name, packagingId, price, isDefault, active }) => ({ id, name, price, isDefault, active, packaging: packagingId ? packagings.get(packagingId) ?? "Empaque" : null }))
      .sort((a, b) => (a.packaging ?? "").localeCompare(b.packaging ?? "", "es") || Number(b.isDefault) - Number(a.isDefault) || a.name.localeCompare(b.name, "es")),
  };
}
