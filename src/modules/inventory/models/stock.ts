import "server-only";
import { depends, Fields, Model, ModelValidationError, type ReactionContext } from "@/lib/orm";
import { stockAvailability } from "../lib/quarantine-values";

/** Materialized balances. Only the authorized posting engine writes these rows. */
export class Stock extends Model {
  readonly uniqueTogether = [["locationId", "productId"]] as const;
  productId = Fields.Many2one("ProductProduct", { label: "Producto", required: true, onDelete: "Restrict" });
  locationId = Fields.Many2one("InventoryLocation", { label: "Ubicación", required: true, onDelete: "Restrict", domain: d => d.eq("companyId", d.company.id) });
  companyId = Fields.Many2one("CompanyCompany", { label: "Empresa", required: true, onDelete: "Restrict", domain: d => d.eq("id", d.company.id) });
  quantity = Fields.Decimal({ label: "Existencia física", precision: 24, scale: 6, required: true, default: "0", min: "0" });
  incoming = Fields.Decimal({ label: "Por llegar", precision: 24, scale: 6, required: true, default: "0", min: "0" });
  outgoing = Fields.Decimal({ label: "Salidas previstas", precision: 24, scale: 6, required: true, default: "0", min: "0" });
  forecast = Fields.Decimal({ label: "Pronóstico físico", precision: 24, scale: 6, required: true, default: "0" });
  physicalVersion = Fields.Integer({ label: "Revisión física", required: true, default: 0, min: 0, list: false, invisible: true });
  availableQuantity = Fields.Text({ label: "Disponible para entregas", required: true, compute: "availability" });
  receivingQuantity = Fields.Text({ label: "Pendiente de revisión", required: true, compute: "availability" });
  quarantineQuantity = Fields.Text({ label: "En cuarentena", required: true, compute: "availability" });
  availableForecast = Fields.Text({ label: "Pronóstico disponible", required: true, compute: "availability" });

  @depends("quantity", "forecast", "locationId")
  async availability(values: Readonly<Record<string, unknown>>, context: ReactionContext) {
    const location = values.locationId ? await context.env.InventoryLocation.read(String(values.locationId), ["type"]) : null;
    if (!location) throw new ModelValidationError("La ubicación no está disponible para calcular disponibilidad.");
    return stockAvailability(location.type, String(values.quantity ?? "0"), String(values.forecast ?? "0"));
  }
  beforeSave(): never { throw new ModelValidationError("Las existencias se actualizan mediante operaciones de inventario."); }
  beforeRemove(): never { throw new ModelValidationError("No se pueden eliminar saldos de inventario."); }
}
