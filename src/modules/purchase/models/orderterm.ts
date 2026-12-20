import "server-only";
import { Fields, Model, ModelValidationError, type DisplayRecord, type ModelContext } from "@/lib/orm";
import type { RemoveContext } from "@/lib/orm/context";
import { supplierConditions } from "@/modules/directory/lib/commercial-terms";
import { paymentAmounts } from "../lib/payments";

const copied = ["name", "days", "discount", "notes"] as const;
const same = (a: Readonly<Record<string, unknown>>, b: Readonly<Record<string, unknown>>) => copied.every(field => String(a[field] ?? "") === String(b[field] ?? ""));

/** Copy of one supplier payment option, with its date and amount. Only the order writes it. */
export class OrderTerm extends Model {
  orderId = Fields.Many2one("PurchaseOrder", { label: "Orden", required: true, onDelete: "Restrict", domain: d => d.eq("companyId", d.company.id) });
  name = Fields.Text({ label: "Concepto", required: true, maxLength: 120 });
  days = Fields.Integer({ label: "Días de plazo", required: true, default: 0, min: 0, max: 365 });
  discount = Fields.Decimal({ label: "Descuento %", precision: 5, scale: 2, required: true, default: "0", min: "0", max: "100" });
  dueDate = Fields.Date({ label: "Pagar a más tardar" });
  saving = Fields.Decimal({ label: "Ahorro", precision: 18, scale: 2, required: true, default: "0" });
  amount = Fields.Decimal({ label: "Importe a pagar", precision: 18, scale: 2, required: true, default: "0" });
  notes = Fields.Text({ label: "Observaciones", maxLength: 200 });

  displayName(record: DisplayRecord<OrderTerm, "name">): string { return record.name; }

  async beforeSave(values: Record<string, unknown>, context: ModelContext) {
    const { previous } = context;
    const owner = await context.env.PurchaseOrder.read(String(values.orderId), ["state", "supplierId", "total"]);
    if (!owner) throw new ModelValidationError("La orden no está disponible en la sucursal activa.");
    const confirming = context.action === "confirmar" && previous !== null;
    if (owner.state !== "draft" && !confirming) throw new ModelValidationError("La orden ya no está en Borrador; sus condiciones de pago no se modifican.");
    // Also covers a direct write of this model, outside the order.
    const agreed = previous ? [previous] : (await supplierConditions(context.tx, String(owner.supplierId))).payments;
    if (!agreed.some(option => same(option, values))) throw new ModelValidationError("Las condiciones de pago se copian del proveedor; no se capturan en la orden.");
    return { ...values, ...paymentAmounts(String(owner.total), String(values.discount)), dueDate: confirming ? values.dueDate : null };
  }

  async beforeRemove(record: Readonly<Record<string, unknown>>, context: RemoveContext) {
    const owner = await context.env.PurchaseOrder.read(String(record.orderId), ["state"]);
    if (owner?.state !== "draft") throw new ModelValidationError("La orden ya no está en Borrador; sus condiciones de pago no se modifican.");
  }
}
