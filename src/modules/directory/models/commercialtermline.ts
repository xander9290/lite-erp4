import "server-only";
import { Fields, Model, type DisplayRecord } from "@/lib/orm";

/** Sin uso: sustituido por PartnerPayment. Se conserva hasta retirar su tabla. */
export class CommercialTermLine extends Model {
  termId = Fields.Many2one("DirectoryCommercialterm", { label: "Condiciones comerciales", required: true, onDelete: "Restrict" });
  name = Fields.Text({ label: "Concepto", required: true, maxLength: 120, tracking: true });
  days = Fields.Integer({ label: "Días de plazo", required: true, default: 0, min: 0, max: 365, tracking: true });
  discount = Fields.Decimal({ label: "Descuento %", precision: 5, scale: 2, required: true, default: "0", min: "0", max: "100", tracking: true });
  notes = Fields.Text({ label: "Observaciones", maxLength: 200, tracking: true });

  displayName(record: DisplayRecord<CommercialTermLine, "name">): string { return record.name; }
}
