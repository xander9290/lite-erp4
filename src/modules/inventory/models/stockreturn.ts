import "server-only";
import { action, Fields, Model, ModelValidationError, onchange, type ActionContext, type ActionRecord, type ModelContext, type ReactionContext } from "@/lib/orm";
import { prepareStockReturn, confirmStockReturn, returnDefaults } from "../lib/stock-returns";
import { movementFolioScope } from "../lib/folios";

/** One original posting per document; partial quantities create independent immutable facts. */
export class StockReturn extends Model {
  sequenceScope = movementFolioScope;
  name = Fields.Text({ label: "Folio", sequence: { prefix: "DEV-", padding: 6, reset: "none" }, tracking: true });
  state = Fields.Selection([{ value: "draft", label: "Borrador" }, { value: "confirmed", label: "Confirmado" }, { value: "cancelled", label: "Cancelado" }], { label: "Estado", required: true, default: "draft", tracking: true });
  originalMovementId = Fields.Many2one("InventoryMovement", { label: "Movimiento original", required: true, onDelete: "Restrict", tracking: true, candidateDomain: d => d.in("type", ["receipt", "delivery"]) });
  companyId = Fields.Many2one("CompanyCompany", { label: "Sucursal", required: true, onDelete: "Restrict", domain: d => d.eq("id", d.company.id) });
  warehouseId = Fields.Many2one("InventoryWarehouse", { label: "Almacén original", required: true, onDelete: "Restrict", domain: d => d.eq("companyId", d.company.id) });
  productId = Fields.Many2one("ProductProduct", { label: "Producto", required: true, onDelete: "Restrict" });
  uomId = Fields.Many2one("ProductUom", { label: "UdM", required: true, onDelete: "Restrict" });
  type = Fields.Selection([{ value: "customer", label: "De cliente" }, { value: "supplier", label: "A proveedor" }], { label: "Devolución", required: true });
  quantity = Fields.Decimal({ label: "Cantidad a devolver", precision: 24, scale: 6, required: true, default: "0", min: "0", tracking: true });
  locationId = Fields.Many2one("InventoryLocation", { label: "Origen para devolución a proveedor", onDelete: "Restrict", tracking: true, domain: d => d.eq("companyId", d.company.id), candidateDomain: d => d.all(d.in("type", ["internal", "quarantine", "receiving"]), d.eq("active", true)) });
  reason = Fields.Text({ label: "Motivo", maxLength: 500, tracking: true });
  confirmedAt = Fields.DateTime({ label: "Confirmación", tracking: true });
  operationIds = Fields.One2many("InventoryOperation", { inverse: "stockReturnId", label: "Documento de inventario", readonly: true });

  @onchange({ fields: ["originalMovementId"], writes: ["companyId", "warehouseId", "productId", "uomId", "type", "locationId"] })
  async original(values: Readonly<Record<string, unknown>>, context: ReactionContext) {
    return values.originalMovementId ? returnDefaults(String(values.originalMovementId), context) : {};
  }
  beforeSave(values: Record<string, unknown>, context: ModelContext) { return prepareStockReturn(values, context); }
  beforeRemove(): never { throw new ModelValidationError("Conserva la trazabilidad; cancela el borrador."); }
  @action({ label: "Confirmar devolución", groups: ["admin"] })
  confirmar(record: ActionRecord<StockReturn>, context: ActionContext) { return confirmStockReturn(record, context); }
  @action({ label: "Cancelar borrador", groups: ["admin", "auxiliar"] })
  cancelar(record: ActionRecord<StockReturn>) {
    if (record.state !== "draft") throw new ModelValidationError("Sólo se cancela un borrador sin ejecución.");
    return { state: "cancelled" };
  }
}
