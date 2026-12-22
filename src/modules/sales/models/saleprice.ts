import "server-only";
import { Fields, Model, ModelValidationError, type ModelContext } from "@/lib/orm";

/** Named price of a product (Público, Mayoreo…), shared by the branches of one parent company. It only proposes. */
export class SalePrice extends Model {
  matrixId = Fields.Text({ label: "Clave matriz", required: true, default: "pending", invisible: true, list: false });
  productId = Fields.Many2one("ProductProduct", { label: "Producto", required: true, onDelete: "Restrict", tracking: true, candidateDomain: d => d.all(d.eq("active", true), d.eq("canSell", true)) });
  packagingId = Fields.Many2one("ProductPackaging", { label: "Empaque", onDelete: "Restrict", tracking: true, domain: d => d.eq("productId", d.draft("productId")), candidateDomain: d => d.eq("active", true) });
  name = Fields.Text({ label: "Nombre del precio", required: true, maxLength: 60, default: "Público", tracking: true });
  price = Fields.Decimal({ label: "Precio sin impuestos · MXN", precision: 24, scale: 6, required: true, min: "0", tracking: true });
  isDefault = Fields.Boolean({ label: "Predeterminado", default: false, tracking: true });
  active = Fields.Boolean({ label: "Activo", default: true, tracking: true });

  normalize(values: Readonly<Record<string, unknown>>) {
    return { ...values, name: typeof values.name === "string" ? values.name.trim().replace(/\s+/g, " ") : values.name };
  }

  async beforeSave(values: Record<string, unknown>, context: ModelContext) {
    if (!context.company) throw new ModelValidationError("Selecciona la sucursal activa.");
    const matrixId = context.company.parentId;
    if (context.previous?.productId !== values.productId) {
      const product = await context.env.ProductProduct.read(String(values.productId), ["active", "canSell"]);
      if (!product?.active || !product.canSell) throw new ModelValidationError("Revisa el producto.", { productId: "Selecciona un producto activo que se pueda vender." });
    }
    // A UNIQUE index would not compare the missing packaging; Serializable covers concurrent saves.
    const siblings = { matrixId, productId: String(values.productId), packagingId: values.packagingId ? String(values.packagingId) : null, ...(context.id ? { id: { not: context.id } } : {}) };
    if (await context.tx.salesSaleprice.findFirst({ where: { ...siblings, name: { equals: String(values.name), mode: "insensitive" } }, select: { id: true } })) {
      throw new ModelValidationError("Ya existe un precio con ese nombre para este producto y empaque.", { name: "Usa otro nombre o edita el precio existente." });
    }
    // One active default per product and packaging: the first price takes it and a new one replaces it.
    const others = { ...siblings, isDefault: true };
    const isDefault = values.active === true && (values.isDefault === true || !await context.tx.salesSaleprice.findFirst({ where: { ...others, active: true }, select: { id: true } }));
    if (isDefault) await context.tx.salesSaleprice.updateMany({ where: others, data: { isDefault: false } });
    return { ...values, matrixId, isDefault };
  }
}
