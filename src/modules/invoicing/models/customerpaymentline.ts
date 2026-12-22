import "server-only";
import { Fields, Model, ModelValidationError, type ModelContext } from "@/lib/orm";
import type { RemoveContext } from "@/lib/orm/context";
import { customerPayments } from "../lib/payments";

/** What one collection applies to one invoice. Due date and balance are copies for reference. */
export class CustomerPaymentLine extends Model {
  paymentId = Fields.Many2one("InvoicingCustomerpayment", { label: "Cobro", required: true, onDelete: "Restrict", domain: d => d.eq("companyId", d.company.id) });
  invoiceId = Fields.Many2one("InvoicingCustomerinvoice", { label: "Factura", required: true, onDelete: "Restrict", candidateDomain: d => d.all(d.eq("state", "confirmed"), d.neq("paymentState", "paid")) });
  dueDate = Fields.Date({ label: "Vence" });
  invoiceBalance = Fields.Decimal({ label: "Saldo de la factura", precision: 18, scale: 2, required: true, default: "0", min: "0" });
  amount = Fields.Decimal({ label: "Importe aplicado", precision: 18, scale: 2, required: true, default: "0", min: "0", tracking: true });

  beforeSave(values: Record<string, unknown>, context: ModelContext) { return customerPayments.prepareLine(values, context); }

  async beforeRemove(record: Readonly<Record<string, unknown>>, context: RemoveContext) {
    const owner = await context.env.InvoicingCustomerpayment.read(String(record.paymentId), ["state"]);
    if (owner?.state !== "draft") throw new ModelValidationError("Sólo se quitan facturas de un cobro en Borrador.");
  }
}
