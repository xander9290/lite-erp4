import "server-only";
import { displayName, Fields, Model, ModelValidationError } from "@/lib/orm";

export class Movement extends Model {
  @displayName("operation.name", "quantity", "sourceName", "destinationName")
  movementLabel(record: Readonly<{ operation: { name: string } | null; quantity: string; sourceName: string | null; destinationName: string | null }>): string {
    return [record.operation?.name, record.quantity, record.sourceName, record.destinationName].filter(Boolean).join(" · ");
  }
  readonly uniqueTogether = [["valuationId", "posting"]] as const;
  operationId = Fields.Many2one("InventoryOperation", { label: "Operación", required: true, onDelete: "Restrict", domain: d => d.eq("companyId", d.company.id) });
  valueAdjustmentIds = Fields.One2many("InventoryValueadjustment", { inverse: "originalMovementId", label: "Correcciones de valor", readonly: true });
  recoveryIds = Fields.One2many("InventoryOperationline", { inverse: "recoveryOfMovementId", label: "Recuperaciones de baja", readonly: true });
  returnIds = Fields.One2many("InventoryStockreturn", { inverse: "originalMovementId", label: "Devoluciones vinculadas", readonly: true });
  lineId = Fields.Many2one("InventoryOperationline", { label: "Línea", required: true, unique: true, onDelete: "Restrict", list: false });
  productId = Fields.Many2one("ProductProduct", { label: "Producto", required: true, onDelete: "Restrict" });
  uomId = Fields.Many2one("ProductUom", { label: "UdM", required: true, onDelete: "Restrict" });
  companyId = Fields.Many2one("CompanyCompany", { label: "Empresa", required: true, onDelete: "Restrict", domain: d => d.eq("id", d.company.id) });
  sourceLocationId = Fields.Many2one("InventoryLocation", { label: "Origen", onDelete: "Restrict", list: false });
  destinationLocationId = Fields.Many2one("InventoryLocation", { label: "Destino", required: true, onDelete: "Restrict", list: false });
  sourceName = Fields.Text({ label: "Origen" });
  destinationName = Fields.Text({ label: "Destino" });
  branchTransferKey = Fields.Many2one("InventoryBranchtransfer", { label: "Traslado entre sucursales", onDelete: "Restrict", list: false, invisible: true });
  type = Fields.Selection([{ value: "receipt", label: "Recepción" }, { value: "delivery", label: "Entrega" }, { value: "transfer", label: "Traslado" }, { value: "opening", label: "Apertura" }, { value: "count", label: "Ajuste por conteo" }, { value: "loss", label: "Pérdida en tránsito" }, { value: "recovery", label: "Recuperación en tránsito" }, { value: "quarantine", label: "Ingreso a cuarentena" }, { value: "release", label: "Liberación de cuarentena" }, { value: "customer_return", label: "Devolución de cliente" }, { value: "supplier_return", label: "Devolución a proveedor" }, { value: "scrap", label: "Baja de cuarentena" }, { value: "scrap_recovery", label: "Recuperación de baja" }], { label: "Clase", required: true });
  quantity = Fields.Decimal({ label: "Cantidad", precision: 24, scale: 6, required: true, min: "0.000001" });
  unitCost = Fields.Decimal({ label: "Costo unitario · MXN", precision: 38, scale: 12, required: true, min: "0" });
  value = Fields.Decimal({ label: "Valor · MXN", precision: 38, scale: 12, required: true, min: "0" });
  confirmedAt = Fields.DateTime({ label: "Fecha de ejecución", required: true });
  valuationId = Fields.Many2one("InventoryValuation", { label: "Valoración", required: true, onDelete: "Restrict", list: false });
  posting = Fields.Integer({ label: "Orden de valoración", required: true, min: 1, list: false });
  beforeSave(): never { throw new ModelValidationError("Los movimientos se generan al confirmar y son inmutables."); }
  beforeRemove(): never { throw new ModelValidationError("No se pueden eliminar movimientos confirmados."); }
}
