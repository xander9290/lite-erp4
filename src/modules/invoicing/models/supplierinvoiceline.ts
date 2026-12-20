import "server-only";
import { Fields, Model, ModelValidationError, type ModelContext } from "@/lib/orm";
import type { RemoveContext } from "@/lib/orm/context";
import { prepareInvoiceLine } from "../lib/invoices";

/** One received order line, in the product's unit. Product, unit and taxes come from the order. */
export class SupplierInvoiceLine extends Model {
  invoiceId = Fields.Many2one("InvoicingSupplierinvoice", { label: "Factura", required: true, onDelete: "Restrict", domain: d => d.eq("companyId", d.company.id) });
  orderLineId = Fields.Many2one("PurchaseOrderline", { label: "Línea de la orden", required: true, onDelete: "Restrict" });
  productId = Fields.Many2one("ProductProduct", { label: "Producto", required: true, onDelete: "Restrict" });
  uomId = Fields.Many2one("ProductUom", { label: "UdM", required: true, onDelete: "Restrict" });
  quantity = Fields.Decimal({ label: "Cantidad facturada", precision: 24, scale: 6, required: true, min: "0.000001", tracking: true });
  unitPrice = Fields.Decimal({ label: "Precio por UdM", precision: 24, scale: 6, required: true, min: "0", tracking: true });
  discount = Fields.Decimal({ label: "Desc. %", precision: 5, scale: 2, required: true, default: "0", min: "0", max: "100", tracking: true });
  taxDetail = Fields.Text({ label: "Impuestos", maxLength: 2000, list: false });
  subtotal = Fields.Decimal({ label: "Importe", precision: 18, scale: 2, required: true, default: "0", min: "0" });
  taxAmount = Fields.Decimal({ label: "Impuestos de la línea", precision: 18, scale: 2, required: true, default: "0", min: "0", list: false });
  withheldAmount = Fields.Decimal({ label: "Retenciones de la línea", precision: 18, scale: 2, required: true, default: "0", min: "0", list: false });
  total = Fields.Decimal({ label: "Total de la línea", precision: 18, scale: 2, required: true, default: "0", list: false });

  beforeSave(values: Record<string, unknown>, context: ModelContext) { return prepareInvoiceLine(values, context); }

  async beforeRemove(record: Readonly<Record<string, unknown>>, context: RemoveContext) {
    const owner = await context.env.InvoicingSupplierinvoice.read(String(record.invoiceId), ["state"]);
    if (owner?.state !== "draft") throw new ModelValidationError("Sólo se quitan productos de una factura en Borrador.");
  }
}
