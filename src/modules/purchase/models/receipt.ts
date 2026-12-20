import "server-only";
import { Fields, Model, ModelValidationError, type DisplayRecord } from "@/lib/orm";

/** What arrived for one order line. Goods point to their inventory document; a service has none. */
export class Receipt extends Model {
  name = Fields.Text({ label: "Documento", required: true, maxLength: 120 });
  orderId = Fields.Many2one("PurchaseOrder", { label: "Orden de compra", required: true, onDelete: "Restrict", domain: d => d.eq("companyId", d.company.id) });
  orderLineId = Fields.Many2one("PurchaseOrderline", { label: "Línea de la orden", required: true, onDelete: "Restrict", list: false });
  companyId = Fields.Many2one("CompanyCompany", { label: "Sucursal", required: true, onDelete: "Restrict", list: false, domain: d => d.eq("id", d.company.id) });
  operationId = Fields.Many2one("InventoryOperation", { label: "Documento de inventario", onDelete: "Restrict", list: false, domain: d => d.eq("companyId", d.company.id) });
  receivedAt = Fields.DateTime({ label: "Recibido el", required: true });
  productId = Fields.Many2one("ProductProduct", { label: "Producto", required: true, onDelete: "Restrict" });
  quantity = Fields.Decimal({ label: "Cantidad", precision: 24, scale: 6, required: true, min: "0.000001" });
  uomId = Fields.Many2one("ProductUom", { label: "UdM", required: true, onDelete: "Restrict" });
  supplierDocument = Fields.Text({ label: "Remisión o factura", maxLength: 60 });

  displayName(record: DisplayRecord<Receipt, "name">): string { return record.name; }
  beforeSave(): never { throw new ModelValidationError("Las recepciones se registran desde la orden de compra."); }
  beforeRemove(): never { throw new ModelValidationError("Conserva el historial de recepciones de la orden."); }
}
