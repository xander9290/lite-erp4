import "server-only";
import { action, Fields, Model, ModelValidationError, type ActionContext, type ActionParams, type ActionRecord, type DisplayRecord, type ModelContext, onchange, type ReactionContext } from "@/lib/orm";
import { today } from "@/modules/sales/lib/dates";
import { customerPayments } from "../lib/payments";

const operators = ["admin", "auxiliar"];
const reasonParams = { reason: Fields.Text({ label: "Motivo", required: true, maxLength: 500 }) };

/** Money collected from one customer, applied to its confirmed invoices of the active branch. MXN only. */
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
  ], { label: "Forma de pago", required: true, default: "transfer", tracking: true });
  reference = Fields.Text({ label: "Referencia", maxLength: 60, tracking: true });
  amount = Fields.Decimal({ label: "Importe · MXN", precision: 18, scale: 2, required: true, default: "0", min: "0", tracking: true });
  allocatedTotal = Fields.Decimal({ label: "Aplicado a facturas", precision: 18, scale: 2, required: true, default: "0", min: "0" });
  notes = Fields.Text({ label: "Notas", maxLength: 1000, tracking: true, list: false });
  confirmedAt = Fields.DateTime({ label: "Confirmado el", tracking: true });
  cancelReason = Fields.Text({ label: "Motivo de cancelación", maxLength: 500, tracking: true, list: false });
  lineIds = Fields.One2many("InvoicingCustomerpaymentline", { inverse: "paymentId", label: "Facturas", maxRows: 50 });

  displayName(record: DisplayRecord<CustomerPayment, "name">): string { return record.name; }

  /** Collections belong to the active branch; the server checks it again on save. */
  @onchange({ fields: ["customerId"], reads: ["customerId", "paymentDate"], writes: ["companyId", "paymentDate"] })
  selectCustomer(values: Readonly<Record<string, unknown>>, context: ReactionContext) {
    return { ...(context.company ? { companyId: context.company.id } : {}), ...(values.paymentDate ? {} : { paymentDate: today() }) };
  }

  /** The bank's reference is compared as typed, without outer spaces. */
  normalize(values: Readonly<Record<string, unknown>>) {
    return { ...values, reference: typeof values.reference === "string" ? values.reference.trim() || null : values.reference };
  }

  beforeSave(values: Record<string, unknown>, context: ModelContext) { return customerPayments.prepare(values, context); }
  beforeRemove(): never { throw new ModelValidationError("Conserva la trazabilidad: cancela el cobro."); }

  @action({ label: "Traer facturas pendientes", groups: operators })
  traerPendientes(record: ActionRecord<CustomerPayment>, context: ActionContext) { return customerPayments.pending(record, context); }

  @action({ label: "Confirmar", groups: operators })
  confirmar(record: ActionRecord<CustomerPayment>, context: ActionContext) { return customerPayments.confirm(record, context); }

  @action({ label: "Cancelar", groups: operators, params: reasonParams })
  cancelar(record: ActionRecord<CustomerPayment>, params: ActionParams<typeof reasonParams>) {
    if (record.state !== "draft") throw new ModelValidationError("Un cobro confirmado sólo lo cancela un Administrador.");
    return { state: "cancelled", cancelReason: params.reason };
  }

  @action({ label: "Cancelar cobro confirmado", groups: ["admin"], params: reasonParams })
  cancelarConfirmado(record: ActionRecord<CustomerPayment>, params: ActionParams<typeof reasonParams>, context: ActionContext) {
    return customerPayments.cancelConfirmed(record, context, params.reason);
  }
}
