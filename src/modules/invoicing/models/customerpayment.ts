import "server-only";
import { action, Fields, Model, ModelValidationError, type ActionContext, type ActionParams, type ActionRecord, type DisplayRecord, type ModelContext, onchange, type ReactionContext } from "@/lib/orm";
import { today } from "@/modules/sales/lib/dates";
import { customerPayments } from "../lib/payments";
import { methodOfForm, paymentCancelReasons, paymentForms } from "../lib/sat-catalogs";
import { discardPaymentStamp, requestPaymentCancellation } from "../lib/stamping";
import { complementState } from "../lib/stamping-kinds";

const operators = ["admin", "auxiliar"];
const reasonParams = { reason: Fields.Text({ label: "Motivo", required: true, maxLength: 500 }) };
const satReasonParams = {
  satReason: Fields.Selection(paymentCancelReasons, { label: "Motivo ante el SAT", required: true, default: "s02" }),
  reason: Fields.Text({ label: "Qué pasó", required: true, maxLength: 500 }),
};
const uuidPattern = /^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/;

/** Money collected from one customer, applied to its confirmed invoices of the active branch. MXN only. Stamping it makes the payment complement of its credit invoices. */
export class CustomerPayment extends Model {
  name = Fields.Text({ label: "Folio", sequence: { prefix: "CB-", padding: 6, reset: "none" }, tracking: true });
  state = Fields.Selection([
    { label: "Borrador", value: "draft" }, { label: "Confirmado", value: "confirmed" }, { label: "Cancelado", value: "cancelled" },
  ], { label: "Estado", required: true, default: "draft", tracking: true });
  companyId = Fields.Many2one("CompanyCompany", { label: "Sucursal", required: true, onDelete: "Restrict", tracking: true, list: false, domain: d => d.eq("id", d.company.id) });
  customerId = Fields.Many2one("DirectoryPartner", { label: "Cliente", required: true, onDelete: "Restrict", tracking: true, candidateDomain: d => d.all(d.eq("isCustomer", true), d.eq("active", true)) });
  paymentDate = Fields.Date({ label: "Fecha de cobro", required: true, tracking: true });
  method = Fields.Selection([
    { label: "Transferencia", value: "transfer" }, { label: "Efectivo", value: "cash" }, { label: "Cheque", value: "check" },
    { label: "Tarjeta", value: "card" }, { label: "Otro", value: "other" },
  ], { label: "Forma de cobro", required: true, default: "transfer" });
  /** The SAT's key; the one above follows it. */
  paymentForm = Fields.Selection(paymentForms, { label: "Forma de pago", tracking: true, list: false });
  reference = Fields.Text({ label: "Referencia", maxLength: 60, tracking: true });
  amount = Fields.Decimal({ label: "Importe · MXN", precision: 18, scale: 2, required: true, default: "0", min: "0", tracking: true });
  allocatedTotal = Fields.Decimal({ label: "Aplicado a facturas", precision: 18, scale: 2, required: true, default: "0", min: "0" });
  uuid = Fields.Text({ label: "Folio fiscal (UUID)", maxLength: 36, tracking: true, list: false });
  // Written by the stamping, never typed.
  stampState = Fields.Selection([
    { label: "Sin timbrar", value: "none" }, { label: "No requiere", value: "unneeded" }, { label: "Timbrado sin confirmar", value: "pending" }, { label: "Timbrado", value: "stamped" },
    { label: "Cancelación en proceso", value: "cancelling" }, { label: "Cancelado ante el SAT", value: "cancelled" },
  ], { label: "Complemento de pago", required: true, default: "none", tracking: true });
  stampedAt = Fields.DateTime({ label: "Timbrado el", list: false });
  satStatus = Fields.Text({ label: "Respuesta del SAT", maxLength: 1000, list: false });
  notes = Fields.Text({ label: "Notas", maxLength: 1000, tracking: true, list: false });
  confirmedAt = Fields.DateTime({ label: "Confirmado el", tracking: true });
  cancelReason = Fields.Text({ label: "Motivo de cancelación", maxLength: 500, tracking: true, list: false });
  lineIds = Fields.One2many("InvoicingCustomerpaymentline", { inverse: "paymentId", label: "Facturas", maxRows: 50 });

  displayName(record: DisplayRecord<CustomerPayment, "name">): string { return record.name; }

  /** Collections belong to the active branch; the server checks it again on save. */
  @onchange({ fields: ["customerId"], reads: ["customerId", "paymentDate", "paymentForm"], writes: ["companyId", "paymentDate", "paymentForm"] })
  selectCustomer(values: Readonly<Record<string, unknown>>, context: ReactionContext) {
    return { ...(context.company ? { companyId: context.company.id } : {}), ...(values.paymentDate ? {} : { paymentDate: today() }), ...(values.paymentForm ? {} : { paymentForm: "p03" }) };
  }

  /** The bank's reference is compared as typed, without outer spaces. */
  normalize(values: Readonly<Record<string, unknown>>) {
    return {
      ...values, reference: typeof values.reference === "string" ? values.reference.trim() || null : values.reference,
      uuid: typeof values.uuid === "string" ? values.uuid.trim().toUpperCase() || null : values.uuid,
      ...(values.paymentForm ? { method: methodOfForm(String(values.paymentForm)) } : {}),
    };
  }

  async beforeSave(values: Record<string, unknown>, context: ModelContext) {
    if (values.uuid && !context.action) {
      if (!uuidPattern.test(String(values.uuid))) throw new ModelValidationError("Revisa el folio fiscal.", { uuid: "Usa el formato del SAT: 8-4-4-4-12 caracteres hexadecimales." });
      const repeated = await context.tx.invoicingCustomerpayment.count({ where: { uuid: String(values.uuid), state: { not: "cancelled" }, ...(context.id ? { id: { not: context.id } } : {}) } });
      if (repeated) throw new ModelValidationError("Revisa el folio fiscal.", { uuid: "Otro cobro ya tiene este folio fiscal." });
    }
    return customerPayments.prepare(values, context);
  }
  beforeRemove(): never { throw new ModelValidationError("Conserva la trazabilidad: cancela el cobro."); }

  @action({ label: "Traer facturas pendientes", groups: operators })
  traerPendientes(record: ActionRecord<CustomerPayment>, context: ActionContext) { return customerPayments.pending(record, context); }

  @action({ label: "Confirmar", groups: operators })
  async confirmar(record: ActionRecord<CustomerPayment>, context: ActionContext) {
    const patch = await customerPayments.confirm(record, context);
    return { ...patch, stampState: await complementState(context.tx, record.lineIds as unknown as Readonly<Record<string, unknown>>[]) };
  }

  @action({ label: "Cancelar", groups: operators, params: reasonParams })
  cancelar(record: ActionRecord<CustomerPayment>, params: ActionParams<typeof reasonParams>) {
    if (record.state !== "draft") throw new ModelValidationError("Un cobro confirmado sólo lo cancela un Administrador.");
    return { state: "cancelled", cancelReason: params.reason };
  }

  @action({ label: "Cancelar cobro confirmado", groups: ["admin"], params: reasonParams })
  cancelarConfirmado(record: ActionRecord<CustomerPayment>, params: ActionParams<typeof reasonParams>, context: ActionContext) {
    if (record.stampState === "stamped" || record.stampState === "cancelling") throw new ModelValidationError("El cobro tiene complemento timbrado: usa «Cancelar ante el SAT». Se cancela aquí cuando el SAT lo confirme.");
    if (record.stampState === "pending") throw new ModelValidationError("Falta confirmar el timbrado de su complemento. Pulsa «Timbrar complemento» para consultar el resultado.");
    return customerPayments.cancelConfirmed(record, context, params.reason);
  }

  /** Only records the request; the form sends it next, outside the transaction. */
  @action({ label: "Cancelar ante el SAT", groups: ["admin"], params: satReasonParams })
  cancelarAnteSat(record: ActionRecord<CustomerPayment>, params: ActionParams<typeof satReasonParams>, context: ActionContext) { return requestPaymentCancellation(record, context, params); }

  @action({ label: "Descartar intento de timbrado", groups: ["admin"], params: reasonParams })
  descartarTimbrado(record: ActionRecord<CustomerPayment>, params: ActionParams<typeof reasonParams>, context: ActionContext) { return discardPaymentStamp(record, context, params.reason); }
}
