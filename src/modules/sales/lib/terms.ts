import "server-only";
import { ModelValidationError, type ModelContext } from "@/lib/orm";
import { computeLine, type TaxSnapshot } from "@/modules/product/lib/amounts";

type Reader = Pick<ModelContext, "env" | "tx">;
export type LineData = Readonly<Record<string, unknown>> & { id?: string };

/** What the catalogue says today about a product (and one packaging). Lines copy it while in draft. */
export async function productTerms(productId: string, packagingId: string | null, { env, tx }: Reader) {
  const product = await env.ProductProduct.read(productId, ["active", "canSell", "uomId"]);
  if (!product) throw new ModelValidationError("Revisa el producto.", { productId: "El producto no está disponible." });
  const unit = await env.ProductUom.read(product.uomId, ["quantityStep"]);
  if (!unit) throw new ModelValidationError("Revisa el producto.", { productId: "La unidad del producto no está disponible." });
  const packaging = packagingId ? await env.ProductPackaging.read(packagingId, ["productId", "name", "quantity", "active"]) : null;
  if (packagingId && packaging?.productId !== productId) throw new ModelValidationError("Revisa el empaque.", { packagingId: "El empaque no pertenece a este producto." });
  const links = await tx.productProductSaleTaxIdsLink.findMany({ where: { sourceId: productId }, select: { targetId: true } });
  const taxes = links.length ? await env.ProductTax.readMany(links.map(link => link.targetId), ["name", "kind", "nature", "factor", "amount", "recoverable"]) : [];
  if (taxes.length !== links.length) throw new ModelValidationError("Los impuestos del producto no están disponibles con tus permisos.");
  const snapshot: TaxSnapshot[] = taxes
    .map(({ name, kind, nature, factor, amount, recoverable }) => ({ name, kind, nature, factor, amount, recoverable }))
    .sort((a, b) => a.name.localeCompare(b.name, "es"));
  return { product, step: unit.quantityStep, packaging, packagingQuantity: packaging?.quantity ?? "1.000000", taxes: snapshot };
}

/** The server owns every derived value of a draft line; the browser's are only a preview. */
export async function prepareLine(values: LineData, applyTaxes: boolean, previous: LineData | null | undefined, context: Reader): Promise<Record<string, unknown>> {
  const packagingId = values.packagingId ? String(values.packagingId) : null;
  const terms = await productTerms(String(values.productId), packagingId, context);
  if ((!previous || previous.productId !== values.productId) && (!terms.product.active || !terms.product.canSell)) {
    throw new ModelValidationError("Revisa el producto.", { productId: "Selecciona un producto activo que se pueda vender." });
  }
  if (packagingId && previous?.packagingId !== packagingId && !terms.packaging?.active) throw new ModelValidationError("Revisa el empaque.", { packagingId: "Selecciona un empaque activo." });
  if (values.uomId !== terms.product.uomId) throw new ModelValidationError("La unidad del producto cambió.", { productId: "Selecciona de nuevo el producto y revisa su cantidad." });
  const quantity = String(values.quantity), amountOf = (value: string) => BigInt(value.replace(".", ""));
  if (packagingId && !/^\d+(?:\.0*)?$/.test(quantity)) throw new ModelValidationError("Revisa la cantidad.", { quantity: "Vende empaques completos." });
  let computed;
  try {
    computed = computeLine({ quantity, packagingQuantity: terms.packagingQuantity, unitPrice: String(values.unitPrice), discount: String(values.discount), taxes: terms.taxes, applyTaxes });
  } catch { throw new ModelValidationError("Revisa la cantidad, el precio y el descuento.", { quantity: "No se puede calcular el importe con estos datos." }); }
  const { baseQuantity, subtotal, taxAmount, withheldAmount, total } = computed;
  if (amountOf(baseQuantity) % amountOf(terms.step) !== 0n) throw new ModelValidationError("Revisa la cantidad.", { quantity: "La cantidad debe respetar la fracción mínima de la unidad." });
  return { ...values, packagingName: terms.packaging?.name ?? null, packagingQuantity: terms.packagingQuantity, taxDetail: JSON.stringify(terms.taxes), baseQuantity, subtotal, taxAmount, withheldAmount, total };
}
