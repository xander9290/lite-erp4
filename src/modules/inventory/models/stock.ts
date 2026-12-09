import "server-only";
import { Fields, Model, ModelValidationError } from "@/lib/orm";

/** Materialized balances. Only the authorized posting engine writes these rows. */
export class Stock extends Model {
  readonly uniqueTogether = [["locationId", "productId"]] as const;
  productId = Fields.Many2one("ProductProduct", { label: "Producto", required: true, onDelete: "Restrict" });
  locationId = Fields.Many2one("InventoryLocation", { label: "Ubicación", required: true, onDelete: "Restrict", domain: d => d.eq("companyId", d.company.id) });
  companyId = Fields.Many2one("CompanyCompany", { label: "Empresa", required: true, onDelete: "Restrict", domain: d => d.eq("id", d.company.id) });
  quantity = Fields.Decimal({ label: "Existencias disponibles", precision: 24, scale: 6, required: true, default: "0", min: "0" });
  incoming = Fields.Decimal({ label: "Por llegar", precision: 24, scale: 6, required: true, default: "0", min: "0" });
  outgoing = Fields.Decimal({ label: "Salidas previstas", precision: 24, scale: 6, required: true, default: "0", min: "0" });
  forecast = Fields.Decimal({ label: "Existencias futuras", precision: 24, scale: 6, required: true, default: "0" });
  physicalVersion = Fields.Integer({ label: "Revisión física", required: true, default: 0, min: 0, list: false, invisible: true });
  beforeSave(): never { throw new ModelValidationError("Las existencias se actualizan mediante operaciones de inventario."); }
  beforeRemove(): never { throw new ModelValidationError("No se pueden eliminar saldos de inventario."); }
}
