import "server-only";
import { Fields, Model, type DisplayRecord } from "@/lib/orm";

/** One way to pay agreed with the contact. Lines are alternatives: each one covers the whole document. */
export class PartnerPayment extends Model {
  partnerId = Fields.Many2one("DirectoryPartner", { label: "Contacto", required: true, onDelete: "Restrict" });
  profile = Fields.Selection([{ label: "Proveedor", value: "supplier" }, { label: "Cliente", value: "customer" }], { label: "Trato como", required: true, default: "supplier", tracking: true });
  name = Fields.Text({ label: "Concepto", required: true, maxLength: 120, tracking: true });
  days = Fields.Integer({ label: "Días de plazo", required: true, default: 0, min: 0, max: 365, tracking: true });
  discount = Fields.Decimal({ label: "Descuento %", precision: 5, scale: 2, required: true, default: "0", min: "0", max: "100", tracking: true });
  notes = Fields.Text({ label: "Observaciones", maxLength: 200, tracking: true });

  displayName(record: DisplayRecord<PartnerPayment, "name">): string { return record.name; }
}
