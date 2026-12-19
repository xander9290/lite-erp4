import "server-only";
import { Fields, Model, ModelValidationError, type ModelContext } from "@/lib/orm";

/** Price agreed with a supplier, shared by the branches of one parent company. It only proposes. */
export class SupplierPrice extends Model {
  matrixId = Fields.Text({ label: "Clave matriz", required: true, default: "pending", invisible: true, list: false });
  supplierId = Fields.Many2one("DirectoryPartner", { label: "Proveedor", required: true, onDelete: "Restrict", tracking: true, candidateDomain: d => d.all(d.eq("isSupplier", true), d.eq("active", true)) });
  productId = Fields.Many2one("ProductProduct", { label: "Producto", required: true, onDelete: "Restrict", tracking: true, candidateDomain: d => d.all(d.eq("active", true), d.eq("canPurchase", true)) });
  packagingId = Fields.Many2one("ProductPackaging", { label: "Empaque", onDelete: "Restrict", tracking: true, domain: d => d.eq("productId", d.draft("productId")), candidateDomain: d => d.eq("active", true) });
  supplierCode = Fields.Text({ label: "Código del proveedor", maxLength: 80, tracking: true });
  price = Fields.Decimal({ label: "Precio sin impuestos · MXN", precision: 24, scale: 6, required: true, min: "0", tracking: true });
  active = Fields.Boolean({ label: "Activo", default: true, tracking: true });

  displayName(record: Readonly<Record<string, unknown>>) { return record.id ? "Precio de proveedor" : "Nuevo precio de proveedor"; }

  async beforeSave(values: Record<string, unknown>, context: ModelContext) {
    if (!context.company) throw new ModelValidationError("Selecciona la sucursal activa.");
    const previous = context.previous, matrixId = context.company.parentId;
    if (previous?.supplierId !== values.supplierId) {
      const supplier = await context.env.DirectoryPartner.read(String(values.supplierId), ["active", "isSupplier"]);
      if (!supplier?.active || !supplier.isSupplier) throw new ModelValidationError("Revisa el proveedor.", { supplierId: "Selecciona un contacto activo marcado como proveedor." });
    }
    if (previous?.productId !== values.productId) {
      const product = await context.env.ProductProduct.read(String(values.productId), ["active", "canPurchase"]);
      if (!product?.active || !product.canPurchase) throw new ModelValidationError("Revisa el producto.", { productId: "Selecciona un producto activo que se pueda comprar." });
    }
    // A UNIQUE index would not compare the missing packaging; Serializable covers concurrent saves.
    const repeated = await context.tx.purchaseSupplierprice.findFirst({ where: { matrixId, supplierId: String(values.supplierId), productId: String(values.productId), packagingId: values.packagingId ? String(values.packagingId) : null, ...(context.id ? { id: { not: context.id } } : {}) }, select: { id: true } });
    if (repeated) throw new ModelValidationError("Ya existe un precio para este proveedor, producto y empaque.", { productId: "Edita el precio existente." });
    return { ...values, matrixId };
  }
}
