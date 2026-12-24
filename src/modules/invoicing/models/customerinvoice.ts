import "server-only";
import { action, Fields, Model, ModelValidationError, onchange, type ActionContext, type ActionParams, type ActionRecord, type DisplayRecord, type ModelContext, type ReactionContext } from "@/lib/orm";
import { today } from "@/modules/sales/lib/dates";
import { confirmCustomerInvoice, deliveredLines, prepareCustomerInvoice } from "../lib/customer-invoices";
import { updateOrderBalance } from "../lib/order-balance";
import { isPositive } from "../lib/quantities";
import { cancelReasons, paymentForms } from "../lib/sat-catalogs";
import { discardStamp, requestCancellation } from "../lib/stamping";

const operators = ["admin", "auxiliar"];
const reasonParams = { reason: Fields.Text({ label: "Motivo", required: true, maxLength: 500 }) };
const satReasonParams = {
  satReason: Fields.Selection(cancelReasons, { label: "Motivo ante el SAT", required: true, default: "s02" }),
  reason: Fields.Text({ label: "Qué pasó", required: true, maxLength: 500 }),
};
const uuidPattern = /^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/;

/** What a customer owes for what was delivered of one order. Stamping it makes its CFDI. */
export class CustomerInvoice extends Model {
  name = Fields.Text({ label: "Folio", sequence: { prefix: "FC-", padding: 6, reset: "none" }, tracking: true });
  state = Fields.Selection([
    { label: "Borrador", value: "draft" }, { label: "Confirmada", value: "confirmed" }, { label: "Cancelada", value: "cancelled" },
  ], { label: "Estado", required: true, default: "draft", tracking: true });
  companyId = Fields.Many2one("CompanyCompany", { label: "Sucursal", required: true, onDelete: "Restrict", tracking: true, list: false, domain: d => d.eq("id", d.company.id) });
  orderId = Fields.Many2one("SalesOrder", { label: "Pedido de venta", required: true, onDelete: "Restrict", tracking: true, domain: d => d.eq("companyId", d.company.id), candidateDomain: d => d.any(d.eq("state", "partial"), d.eq("state", "delivered")) });
  /** Same order, already stamped: this invoice corrects it, then the other is cancelled with reason 01. */
  replacesId = Fields.Many2one("InvoicingCustomerinvoice", { label: "Sustituye a", onDelete: "Restrict", tracking: true, list: false, domain: d => d.eq("orderId", d.draft("orderId")), candidateDomain: d => d.eq("stampState", "stamped") });
  // Copies of the order, written by the server.
  customerId = Fields.Many2one("DirectoryPartner", { label: "Cliente", required: true, onDelete: "Restrict", tracking: true });
  applyTaxes = Fields.Boolean({ label: "Aplicar impuestos del producto", default: true, list: false });
  paymentMode = Fields.Selection([{ label: "Contado", value: "cash" }, { label: "Crédito", value: "credit" }], { label: "Forma de venta", required: true, default: "cash" });
  paymentTerms = Fields.Text({ label: "Términos de pago", maxLength: 120, list: false });
  paymentDays = Fields.Integer({ label: "Días de crédito", min: 0, max: 365, list: false });
  invoiceDate = Fields.Date({ label: "Fecha de la factura", required: true, tracking: true });
  dueDate = Fields.Date({ label: "Vence", tracking: true });
  uuid = Fields.Text({ label: "Folio fiscal (UUID)", maxLength: 36, tracking: true });
  /** Only for cash sales; the SAT asks for it when stamping. */
  paymentForm = Fields.Selection(paymentForms, { label: "Forma de pago", tracking: true, list: false });
  // Written by the stamping, never typed.
  stampState = Fields.Selection([
    { label: "Sin timbrar", value: "none" }, { label: "Timbrado sin confirmar", value: "pending" }, { label: "Timbrada", value: "stamped" },
    { label: "Cancelación en proceso", value: "cancelling" }, { label: "Cancelada ante el SAT", value: "cancelled" },
  ], { label: "Timbrado", required: true, default: "none", tracking: true });
  stampedAt = Fields.DateTime({ label: "Timbrada el", list: false });
  satStatus = Fields.Text({ label: "Respuesta del SAT", maxLength: 1000, list: false });
  subtotal = Fields.Decimal({ label: "Subtotal", precision: 18, scale: 2, required: true, default: "0", min: "0" });
  taxTotal = Fields.Decimal({ label: "Impuestos", precision: 18, scale: 2, required: true, default: "0", min: "0" });
  withheldTotal = Fields.Decimal({ label: "Retenciones", precision: 18, scale: 2, required: true, default: "0", min: "0" });
  total = Fields.Decimal({ label: "Total · MXN", precision: 18, scale: 2, required: true, default: "0", tracking: true });
  // Only the confirmation of the invoice and of its collections change these.
  paidAmount = Fields.Decimal({ label: "Cobrado", precision: 18, scale: 2, required: true, default: "0", min: "0", tracking: true });
  balance = Fields.Decimal({ label: "Saldo", precision: 18, scale: 2, required: true, default: "0", min: "0", tracking: true });
  paymentState = Fields.Selection([
    { label: "Por cobrar", value: "pending" }, { label: "Cobro parcial", value: "partial" }, { label: "Cobrada", value: "paid" },
  ], { label: "Cobro", required: true, default: "pending", tracking: true });
  notes = Fields.Text({ label: "Notas", maxLength: 1000, tracking: true, list: false });
  confirmedAt = Fields.DateTime({ label: "Confirmada el", tracking: true });
  cancelReason = Fields.Text({ label: "Motivo de cancelación", maxLength: 500, tracking: true, list: false });
  lineIds = Fields.One2many("InvoicingCustomerinvoiceline", { inverse: "invoiceId", label: "Productos", maxRows: 50 });

  displayName(record: DisplayRecord<CustomerInvoice, "name">): string { return record.name; }

  /** The order brings its branch, customer and terms; the server copies them again on save. */
  @onchange({ fields: ["orderId"], reads: ["orderId", "invoiceDate"], writes: ["companyId", "customerId", "applyTaxes", "paymentMode", "paymentTerms", "paymentDays", "invoiceDate"] })
  async selectOrder(values: Readonly<Record<string, unknown>>, context: ReactionContext) {
    const order = values.orderId ? await context.env.SalesOrder.read(String(values.orderId), ["companyId", "customerId", "applyTaxes", "paymentMode", "paymentTerms", "paymentDays"]) : null;
    return order ? {
      companyId: order.companyId, customerId: order.customerId, applyTaxes: order.applyTaxes, paymentMode: order.paymentMode, paymentTerms: order.paymentTerms, paymentDays: order.paymentDays,
      ...(values.invoiceDate ? {} : { invoiceDate: today() }),
    } : {};
  }

  normalize(values: Readonly<Record<string, unknown>>) {
    return { ...values, uuid: typeof values.uuid === "string" ? values.uuid.trim().toUpperCase() || null : values.uuid };
  }

  beforeSave(values: Record<string, unknown>, context: ModelContext) {
    if (values.uuid && !uuidPattern.test(String(values.uuid))) throw new ModelValidationError("Revisa el folio fiscal.", { uuid: "Usa el formato del SAT: 8-4-4-4-12 caracteres hexadecimales." });
    return prepareCustomerInvoice(values, context);
  }
  /** Confirming, cancelling and each collection change what the order still owes. */
  async afterSave(record: Record<string, unknown>, context: ModelContext) {
    if (record.state !== "draft") await updateOrderBalance(context.tx, String(record.orderId));
  }
  beforeRemove(): never { throw new ModelValidationError("Conserva la trazabilidad: cancela la factura."); }

  @action({ label: "Traer lo entregado", groups: operators })
  traerEntregado(record: ActionRecord<CustomerInvoice>, context: ActionContext) { return deliveredLines(record, context); }

  @action({ label: "Confirmar", groups: operators })
  confirmar(record: ActionRecord<CustomerInvoice>, context: ActionContext) { return confirmCustomerInvoice(record, context); }

  @action({ label: "Cancelar", groups: operators, params: reasonParams })
  cancelar(record: ActionRecord<CustomerInvoice>, params: ActionParams<typeof reasonParams>) {
    if (record.state !== "draft") throw new ModelValidationError("Una factura confirmada sólo la cancela un Administrador.");
    return { state: "cancelled", cancelReason: params.reason };
  }

  @action({ label: "Cancelar factura confirmada", groups: ["admin"], params: reasonParams })
  cancelarConfirmada(record: ActionRecord<CustomerInvoice>, params: ActionParams<typeof reasonParams>) {
    if (record.state !== "confirmed") throw new ModelValidationError("Sólo se cancela una factura confirmada.");
    if (record.stampState === "stamped" || record.stampState === "cancelling") throw new ModelValidationError("La factura está timbrada: usa «Cancelar ante el SAT». Se cancela aquí cuando el SAT lo confirme.");
    if (record.stampState === "pending") throw new ModelValidationError("Falta confirmar su timbrado. Pulsa «Timbrar» para consultar el resultado.");
    if (isPositive(record.paidAmount)) throw new ModelValidationError("La factura tiene cobros confirmados; cancélalos primero.");
    // Nothing is owed any more; its quantities can be invoiced again.
    return { state: "cancelled", cancelReason: params.reason, balance: "0" };
  }

  /** Only records the request; the form sends it next, outside the transaction. */
  @action({ label: "Cancelar ante el SAT", groups: ["admin"], params: satReasonParams })
  cancelarAnteSat(record: ActionRecord<CustomerInvoice>, params: ActionParams<typeof satReasonParams>, context: ActionContext) { return requestCancellation(record, context, params); }

  @action({ label: "Descartar intento de timbrado", groups: ["admin"], params: reasonParams })
  descartarTimbrado(record: ActionRecord<CustomerInvoice>, params: ActionParams<typeof reasonParams>, context: ActionContext) { return discardStamp(record, context, params.reason); }
}
