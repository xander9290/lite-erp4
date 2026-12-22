import "server-only";
import { displayName, Fields, Model, ModelValidationError, type ModelContext } from "@/lib/orm";

/** Fixed price per unit of a product in one list, from a minimum quantity. Shared by the branches of one parent company; it only proposes. */
export class SalePrice extends Model {
  matrixId = Fields.Text({ label: "Clave matriz", required: true, default: "pending", invisible: true, list: false });
  productId = Fields.Many2one("ProductProduct", { label: "Producto", required: true, onDelete: "Restrict", tracking: true, candidateDomain: d => d.all(d.eq("active", true), d.eq("canSell", true)) });
  // Optional only for the database: beforeSave requires it.
  pricelistId = Fields.Many2one("SalesPricelist", { label: "Precio de venta", onDelete: "Restrict", tracking: true, candidateDomain: d => d.eq("active", true) });
  minQuantity = Fields.Decimal({ label: "Cantidad mínima", precision: 24, scale: 6, required: true, default: "1", min: "0.000001", tracking: true });
  price = Fields.Decimal({ label: "Precio fijo", precision: 24, scale: 6, required: true, min: "0", tracking: true });
  active = Fields.Boolean({ label: "Activo", default: true, tracking: true });
  // Unused since the price lists (2026-12-21); kept until their columns are retired.
  packagingId = Fields.Many2one("ProductPackaging", { label: "Empaque", onDelete: "Restrict", invisible: true, list: false });
  name = Fields.Text({ label: "Nombre anterior", required: true, maxLength: 60, default: "Público", invisible: true, list: false });
  isDefault = Fields.Boolean({ label: "Predeterminado anterior", default: false, invisible: true, list: false });

  @displayName("pricelist.name")
  priceLabel(record: Readonly<{ pricelist: Readonly<{ name: string }> | null }>): string { return record.pricelist?.name ?? "Precio de venta"; }

  async beforeSave(values: Record<string, unknown>, context: ModelContext) {
    if (!context.company) throw new ModelValidationError("Selecciona la sucursal activa.");
    const matrixId = context.company.parentId;
    if (!values.pricelistId) throw new ModelValidationError("Revisa el precio de venta.", { pricelistId: "Selecciona un precio de venta." });
    if (values.active && values.packagingId) throw new ModelValidationError("Los precios son por unidad.", { active: "Este precio era de un empaque y ya no se usa; captura el precio por unidad." });
    if (context.previous?.productId !== values.productId) {
      const product = await context.env.ProductProduct.read(String(values.productId), ["active", "canSell"]);
      if (!product?.active || !product.canSell) throw new ModelValidationError("Revisa el producto.", { productId: "Selecciona un producto activo que se pueda vender." });
    }
    if (context.previous?.pricelistId !== values.pricelistId) {
      const list = await context.env.SalesPricelist.read(String(values.pricelistId), ["active"]);
      if (!list?.active) throw new ModelValidationError("Revisa el precio de venta.", { pricelistId: "Selecciona un precio de venta activo." });
    }
    // Serializable covers two people saving the same price at once.
    if (!values.packagingId && await context.tx.salesSaleprice.findFirst({
      where: { matrixId, productId: String(values.productId), pricelistId: String(values.pricelistId), minQuantity: String(values.minQuantity), packagingId: null, ...(context.id ? { id: { not: context.id } } : {}) }, select: { id: true },
    })) throw new ModelValidationError("Ese precio ya existe.", { minQuantity: "Este producto ya tiene ese precio de venta desde esa cantidad." });
    return { ...values, matrixId };
  }
}
