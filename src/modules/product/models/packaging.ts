import "server-only";
import { constraint, Fields, Model, ModelValidationError, type DisplayRecord, type ModelContext } from "@/lib/orm";
import { compactBarcode } from "../lib/packaging";

/** A presentation of one product. Its quantity is always expressed in the product's own unit. */
export class Packaging extends Model {
  productId = Fields.Many2one("ProductProduct", { label: "Producto", required: true, onDelete: "Restrict" });
  name = Fields.Text({ label: "Empaque", required: true, maxLength: 60, tracking: true });
  quantity = Fields.Decimal({ label: "Contiene (en UdM)", precision: 24, scale: 6, required: true, min: "0.000001", tracking: true });
  barcode = Fields.Text({ label: "Código de barras", unique: true, maxLength: 64, tracking: true });
  active = Fields.Boolean({ label: "Activo", default: true, tracking: true });

  displayName(record: DisplayRecord<Packaging, "name">): string {
    return record.name;
  }

  normalize(values: Readonly<Record<string, unknown>>) {
    return { ...values, barcode: compactBarcode(values.barcode) };
  }

  @constraint("barcode")
  async validarCodigoBarras(values: Readonly<Record<string, unknown>>, context: ModelContext): Promise<void> {
    if (typeof values.barcode !== "string" || !values.barcode) return;
    // One scan must identify one thing: shared namespace with products. Existence only.
    const packaging = await context.tx.productPackaging.findFirst({ where: { barcode: values.barcode, ...(context.id ? { id: { not: context.id } } : {}) }, select: { id: true } });
    const product = packaging ? null : await context.tx.productProduct.findFirst({ where: { barcode: values.barcode }, select: { id: true } });
    if (packaging || product) throw new ModelValidationError("Revisa el código de barras del empaque.", { barcode: "Este código de barras ya está asignado a otro producto o empaque." });
  }
}
