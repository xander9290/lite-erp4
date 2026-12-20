import "server-only";
import { Fields, Model, type DisplayRecord } from "@/lib/orm";

/** Days run from the invoice date. Shared catalogue. Documents copy name and days when they use it, so editing it never rewrites them. */
export class PaymentTerm extends Model {
  name = Fields.Text({ label: "Nombre", required: true, maxLength: 60, unique: true, tracking: true });
  days = Fields.Integer({ label: "Días", required: true, default: 0, min: 0, max: 365, tracking: true });
  active = Fields.Boolean({ label: "Activo", default: true, tracking: true });

  displayName(record: DisplayRecord<PaymentTerm, "name">): string { return record.name; }

  normalize(values: Record<string, unknown>) {
    return { ...values, name: typeof values.name === "string" ? values.name.trim().replace(/\s+/g, " ") : values.name };
  }
}
