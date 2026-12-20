import "server-only";
import { action, Fields, Model, ModelValidationError, type ActionContext, type ActionParams, type ActionRecord, type DisplayRecord, type ModelContext, onchange, type ReactionContext } from "@/lib/orm";
import { confirmInvoice, prepareInvoice, receivedLines } from "../lib/invoices";
import { isPositive } from "../lib/quantities";

const operators = ["admin", "auxiliar"];
const reasonParams = { reason: Fields.Text({ label: "Motivo", required: true, maxLength: 500 }) };
const uuidPattern = /^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/;

/** The supplier's invoice of one purchase order: what is owed for what was received. Not a CFDI. */
export class SupplierInvoice extends Model {
  name = Fields.Text({ label: "Folio", sequence: { prefix: "FP-", padding: 6, reset: "none" }, tracking: true });
  state = Fields.Selection([
    { label: "Borrador", value: "draft" }, { label: "Confirmada", value: "confirmed" }, { label: "Cancelada", value: "cancelled" },
  ], { label: "Estado", required: true, default: "draft", tracking: true });
  companyId = Fields.Many2one("CompanyCompany", { label: "Sucursal", required: true, onDelete: "Restrict", tracking: true, list: false, domain: d => d.eq("id", d.company.id) });
  orderId = Fields.Many2one("PurchaseOrder", { label: "Orden de compra", required: true, onDelete: "Restrict", tracking: true, domain: d => d.eq("companyId", d.company.id), candidateDomain: d => d.any(d.eq("state", "partial"), d.eq("state", "received")) });
  // Copies of the order, written by the server.
  supplierId = Fields.Many2one("DirectoryPartner", { label: "Proveedor", required: true, onDelete: "Restrict", tracking: true });
  applyTaxes = Fields.Boolean({ label: "Aplicar impuestos del producto", default: true, list: false });
  paymentTerms = Fields.Text({ label: "Términos de pago", maxLength: 120, list: false });
  paymentDays = Fields.Integer({ label: "Días de crédito", min: 0, max: 365, list: false });
  supplierFolio = Fields.Text({ label: "Folio del proveedor", required: true, maxLength: 40, tracking: true });
  uuid = Fields.Text({ label: "Folio fiscal (UUID)", maxLength: 36, tracking: true });
  invoiceDate = Fields.Date({ label: "Fecha de la factura", required: true, tracking: true });
  dueDate = Fields.Date({ label: "Vence", tracking: true });
  supplierTotal = Fields.Decimal({ label: "Total según factura · MXN", precision: 18, scale: 2, required: true, default: "0", min: "0", tracking: true });
  subtotal = Fields.Decimal({ label: "Subtotal", precision: 18, scale: 2, required: true, default: "0", min: "0" });
  taxTotal = Fields.Decimal({ label: "Impuestos", precision: 18, scale: 2, required: true, default: "0", min: "0" });
  withheldTotal = Fields.Decimal({ label: "Retenciones", precision: 18, scale: 2, required: true, default: "0", min: "0" });
  total = Fields.Decimal({ label: "Total calculado · MXN", precision: 18, scale: 2, required: true, default: "0" });
  difference = Fields.Decimal({ label: "Diferencia", precision: 18, scale: 2, required: true, default: "0" });
  differenceReason = Fields.Text({ label: "Motivo de la diferencia", maxLength: 500, tracking: true, list: false });
  notes = Fields.Text({ label: "Notas", maxLength: 1000, tracking: true, list: false });
  confirmedAt = Fields.DateTime({ label: "Confirmada el", tracking: true });
  cancelReason = Fields.Text({ label: "Motivo de cancelación", maxLength: 500, tracking: true, list: false });
  // What is owed is the supplier's total; only confirmations of the invoice and of payments change these.
  paidAmount = Fields.Decimal({ label: "Pagado", precision: 18, scale: 2, required: true, default: "0", min: "0", tracking: true });
  balance = Fields.Decimal({ label: "Saldo", precision: 18, scale: 2, required: true, default: "0", min: "0", tracking: true });
  paymentState = Fields.Selection([
    { label: "Por pagar", value: "pending" }, { label: "Pago parcial", value: "partial" }, { label: "Pagada", value: "paid" },
  ], { label: "Pago", required: true, default: "pending", tracking: true });
  lineIds = Fields.One2many("InvoicingSupplierinvoiceline", { inverse: "invoiceId", label: "Productos", maxRows: 50 });

  displayName(record: DisplayRecord<SupplierInvoice, "name">): string { return record.name; }

  /** The order brings its branch, supplier and payment terms; the server copies them again on save. */
  @onchange({ fields: ["orderId"], writes: ["companyId", "supplierId", "applyTaxes", "paymentTerms", "paymentDays"] })
  async selectOrder(values: Readonly<Record<string, unknown>>, context: ReactionContext) {
    const order = values.orderId ? await context.env.PurchaseOrder.read(String(values.orderId), ["companyId", "supplierId", "applyTaxes", "paymentTerms", "paymentDays"]) : null;
    return order ? { companyId: order.companyId, supplierId: order.supplierId, applyTaxes: order.applyTaxes, paymentTerms: order.paymentTerms, paymentDays: order.paymentDays } : {};
  }

  /** Folios compare as printed by the supplier: no outer spaces, upper case. */
  normalize(values: Readonly<Record<string, unknown>>) {
    const clean = (value: unknown) => typeof value === "string" ? value.trim().toUpperCase() || null : value;
    return { ...values, supplierFolio: clean(values.supplierFolio) ?? "", uuid: clean(values.uuid) };
  }

  beforeSave(values: Record<string, unknown>, context: ModelContext) {
    if (values.uuid && !uuidPattern.test(String(values.uuid))) throw new ModelValidationError("Revisa el folio fiscal.", { uuid: "Usa el formato del SAT: 8-4-4-4-12 caracteres hexadecimales." });
    return prepareInvoice(values, context);
  }
  beforeRemove(): never { throw new ModelValidationError("Conserva la trazabilidad: cancela la factura."); }

  @action({ label: "Traer lo recibido", groups: operators })
  traerRecibido(record: ActionRecord<SupplierInvoice>, context: ActionContext) { return receivedLines(record, context); }

  @action({ label: "Confirmar", groups: ["admin"] })
  confirmar(record: ActionRecord<SupplierInvoice>, context: ActionContext) { return confirmInvoice(record, context); }

  @action({ label: "Cancelar", groups: operators, params: reasonParams })
  cancelar(record: ActionRecord<SupplierInvoice>, params: ActionParams<typeof reasonParams>) {
    if (record.state !== "draft") throw new ModelValidationError("Una factura confirmada sólo la cancela un Administrador.");
    return { state: "cancelled", cancelReason: params.reason };
  }

  @action({ label: "Cancelar factura confirmada", groups: ["admin"], params: reasonParams })
  cancelarConfirmada(record: ActionRecord<SupplierInvoice>, params: ActionParams<typeof reasonParams>) {
    if (record.state !== "confirmed") throw new ModelValidationError("Sólo se cancela una factura confirmada.");
    if (isPositive(record.paidAmount)) throw new ModelValidationError("La factura tiene pagos confirmados; cancélalos primero.");
    return { state: "cancelled", cancelReason: params.reason };
  }
}
