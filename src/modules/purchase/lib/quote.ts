import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { ModelActor, ModelContext } from "@/lib/orm";
import { supplierConditions } from "@/modules/directory/lib/commercial-terms";
import { packagedPrice } from "./amounts";
import { productTerms } from "./terms";

export type QuoteRequest = { supplierId: string | null; productId: string; packagingId: string | null };
export type LineQuote = { uomId: string; packagingQuantity: string; taxDetail: string; unitPrice: string | null; discount: string };

/** Values proposed when a product or packaging is chosen. Reads with the actor's own permissions; saving recalculates. */
export async function quoteLine(tx: Prisma.TransactionClient, actor: ModelActor, { supplierId, productId, packagingId }: QuoteRequest): Promise<LineQuote> {
  // Dynamic import avoids a model/registry initialization cycle.
  const { modelService } = await import("@/lib/modules/registry");
  const reader = (id: string) => modelService(id).environment(tx, actor);
  const env = {
    ProductProduct: reader("product.product"), ProductUom: reader("product.uom"),
    ProductPackaging: reader("product.packaging"), ProductTax: reader("product.tax"),
  } as unknown as ModelContext["env"];
  const terms = await productTerms(productId, packagingId, { env, tx });
  let unitPrice: string | null = null, discount = "0.00";
  if (supplierId) {
    // The record rule limits these prices to the parent company of the active branch.
    const prices = await reader("purchase.supplierprice").search(
      d => d.all(d.eq("supplierId", supplierId), d.eq("productId", productId), d.eq("active", true)),
      { fields: ["packagingId", "price"] },
    ) as unknown as readonly { packagingId: string | null; price: string }[];
    const exact = prices.find(price => price.packagingId === packagingId), single = prices.find(price => price.packagingId === null);
    unitPrice = exact?.price ?? (single ? packagedPrice(single.price, terms.packagingQuantity) : null);
    // The read above already required access to purchase prices.
    discount = (await supplierConditions(tx, supplierId)).discount;
  }
  return { uomId: terms.product.uomId, packagingQuantity: terms.packagingQuantity, taxDetail: JSON.stringify(terms.taxes), unitPrice, discount };
}
