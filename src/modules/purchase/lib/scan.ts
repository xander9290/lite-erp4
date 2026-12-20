import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { ModelValidationError, type ModelActor } from "@/lib/orm";
import { compactBarcode } from "@/modules/product/lib/packaging";
import { quoteLine } from "./quote";

type Found = { id: string; productId?: string };

/**
 * A scanned or typed code: packaging barcode first (it says how many come), then the product's
 * barcode or SKU. Reads with the actor's own permissions and proposes the line like choosing it.
 */
export async function scanCode(tx: Prisma.TransactionClient, actor: ModelActor, supplierId: string | null, raw: string) {
  const { modelService } = await import("@/lib/modules/registry");
  const env = (model: string) => modelService(model).environment(tx, actor);
  const code = String(compactBarcode(raw));
  if (!code || code.length > 64) throw new ModelValidationError("Escribe o escanea un código de hasta 64 caracteres.");
  const packaging = (await env("product.packaging").search(d => d.all(d.eq("barcode", code), d.eq("active", true)), { fields: ["productId"], limit: 1 }) as unknown as Found[])[0];
  let productId = packaging?.productId ?? null;
  if (!productId) {
    const products = await env("product.product").search(d => d.any(d.eq("barcode", code), d.eq("sku", code)), { fields: ["name"], limit: 2 }) as unknown as Found[];
    if (products.length > 1) throw new ModelValidationError("El código corresponde a más de un producto. Elígelo en la línea.");
    productId = products[0]?.id ?? null;
  }
  if (!productId) throw new ModelValidationError("No hay un producto ni un empaque activo con ese código.");
  const product = await env("product.product").read(productId, ["name", "active", "canPurchase"]);
  if (!product?.active || !product.canPurchase) throw new ModelValidationError("Ese producto no está activo o no se puede comprar.");
  const quote = await quoteLine(tx, actor, { supplierId, productId, packagingId: packaging?.id ?? null });
  return { productId, packagingId: packaging?.id ?? null, name: String(product.name), ...quote };
}
