import "server-only";
import { Fields, Model, ModelValidationError } from "@/lib/orm";

/** Physical attribution only; no separate stock or cost balance. */
export class ReceivingAllocation extends Model {
  readonly uniqueTogether = [["receiptMovementId", "outgoingMovementId"]] as const;
  companyId = Fields.Many2one("CompanyCompany", { label: "Empresa", required: true, onDelete: "Restrict" });
  receiptMovementId = Fields.Many2one("InventoryMovement", { label: "Entrada a Recepción", required: true, onDelete: "Restrict" });
  outgoingMovementId = Fields.Many2one("InventoryMovement", { label: "Salida de Recepción", required: true, onDelete: "Restrict" });
  quantity = Fields.Decimal({ label: "Cantidad", required: true, precision: 24, scale: 6, min: "0.000001" });
  beforeSave(): never { throw new ModelValidationError("Las aplicaciones de Recepción las genera el ERP al mover mercancía."); }
  beforeRemove(): never { throw new ModelValidationError("Conserva el historial de aplicaciones de Recepción."); }
}
