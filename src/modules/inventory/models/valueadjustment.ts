import "server-only";
import { action, Fields, Model, ModelValidationError, onchange, type ActionContext, type ActionRecord, type ModelContext, type ReactionContext } from "@/lib/orm";
import { adjustmentDefaults, confirmValueAdjustment, prepareValueAdjustment } from "../lib/value-adjustments";
import { movementFolioScope } from "../lib/folios";

/** A monetary correction is an event of its own; it never invents a physical movement. */
export class ValueAdjustment extends Model {
  sequenceScope = movementFolioScope;
  name = Fields.Text({ label: "Folio", sequence: { prefix: "VAL-", padding: 6, reset: "none" }, tracking: true });
  state = Fields.Selection([{ value: "draft", label: "Borrador" }, { value: "confirmed", label: "Confirmado" }, { value: "cancelled", label: "Cancelado" }], { label: "Estado", required: true, default: "draft", tracking: true });
  originalMovementId = Fields.Many2one("InventoryMovement", { label: "Compra o apertura original", required: true, onDelete: "Restrict", tracking: true, candidateDomain: d => d.in("type", ["receipt", "opening"]) });
  companyId = Fields.Many2one("CompanyCompany", { label: "Sucursal", required: true, onDelete: "Restrict", domain: d => d.eq("id", d.company.id) });
  productId = Fields.Many2one("ProductProduct", { label: "Producto", required: true, onDelete: "Restrict" });
  delta = Fields.Decimal({ label: "Diferencia de valor · MXN", precision: 24, scale: 6, required: true, default: "0", tracking: true });
  reason = Fields.Text({ label: "Motivo y soporte de la corrección", maxLength: 500, tracking: true });
  confirmedAt = Fields.DateTime({ label: "Confirmación", tracking: true });
  inventoryDelta = Fields.Decimal({ label: "Aplicado al inventario · MXN", precision: 38, scale: 12, tracking: true });
  outsideInventoryDelta = Fields.Decimal({ label: "Documentado fuera de inventario · MXN", precision: 38, scale: 12, tracking: true });
  previousAverageCost = Fields.Decimal({ label: "AVCO anterior · MXN", precision: 38, scale: 12, min: "0", tracking: true });
  resultingAverageCost = Fields.Decimal({ label: "AVCO resultante · MXN", precision: 38, scale: 12, min: "0", tracking: true });

  @onchange({ fields: ["originalMovementId"], writes: ["companyId", "productId"] })
  async original(values: Readonly<Record<string, unknown>>, context: ReactionContext) {
    return values.originalMovementId ? adjustmentDefaults(String(values.originalMovementId), context) : {};
  }
  beforeSave(values: Record<string, unknown>, context: ModelContext) { return prepareValueAdjustment(values, context); }
  beforeRemove(): never { throw new ModelValidationError("Conserva la corrección; cancela el borrador."); }
  @action({ label: "Confirmar corrección de valor", groups: ["admin"] })
  confirmar(record: ActionRecord<ValueAdjustment>, context: ActionContext) { return confirmValueAdjustment(record, context); }
  @action({ label: "Cancelar borrador", groups: ["admin", "auxiliar"] })
  cancelar(record: ActionRecord<ValueAdjustment>) {
    if (record.state !== "draft") throw new ModelValidationError("Sólo se cancela un borrador sin ejecución.");
    return { state: "cancelled" };
  }
}
