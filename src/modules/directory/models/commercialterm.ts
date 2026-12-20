import "server-only";
import { Fields, Model } from "@/lib/orm";

/** Sin uso: las condiciones están en el propio contacto. Se conserva hasta retirar su tabla. */
export class CommercialTerm extends Model {
  readonly uniqueTogether = [["matrixId", "partnerId", "profile"]] as const;

  matrixId = Fields.Text({ label: "Clave matriz", required: true, default: "pending", invisible: true, list: false });
  partnerId = Fields.Many2one("DirectoryPartner", { label: "Contacto", required: true, onDelete: "Restrict", tracking: true });
  profile = Fields.Selection([{ label: "Cliente", value: "customer" }, { label: "Proveedor", value: "supplier" }], { label: "Trato como", required: true, tracking: true });
  mode = Fields.Selection([{ label: "Contado", value: "cash" }, { label: "Crédito", value: "credit" }], { label: "Forma de trato", required: true, default: "cash", tracking: true });
  creditDays = Fields.Integer({ label: "Días de crédito", required: true, default: 0, min: 0, max: 365, tracking: true });
  creditLimit = Fields.Decimal({ label: "Límite de crédito · MXN", precision: 18, scale: 2, min: "0", tracking: true });
  discount = Fields.Decimal({ label: "Descuento habitual %", precision: 5, scale: 2, required: true, default: "0", min: "0", max: "100", tracking: true });
  earlyDiscount = Fields.Decimal({ label: "Pronto pago % (sin uso)", precision: 5, scale: 2, required: true, default: "0", min: "0", max: "100", invisible: true, list: false });
  earlyDays = Fields.Integer({ label: "Días de pronto pago (sin uso)", required: true, default: 0, min: 0, max: 365, invisible: true, list: false });
  paymentIds = Fields.One2many("DirectoryCommercialtermline", { inverse: "termId", label: "Condiciones de pago", maxRows: 20 });
  creditSuspended = Fields.Boolean({ label: "Crédito suspendido", default: false, tracking: true });
  suspendReason = Fields.Text({ label: "Motivo de suspensión", maxLength: 300, tracking: true });
  minimumOrder = Fields.Decimal({ label: "Pedido mínimo · MXN", precision: 18, scale: 2, required: true, default: "0", min: "0", tracking: true });
  leadDays = Fields.Integer({ label: "Días de entrega", min: 0, max: 365, tracking: true });
  notes = Fields.Text({ label: "Notas", maxLength: 1000, tracking: true });
}
