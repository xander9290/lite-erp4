import "server-only";
import { action, Fields, Model, ModelValidationError, onchange, type ActionContext, type ActionParams, type ActionRecord, type ModelContext, type ReactionContext } from "@/lib/orm";
import { prepareResolution, confirmResolution, receiveReturn, reprogramReturn } from "../lib/transit-resolutions";
import { resolutionFolioScope } from "../lib/folios";

const operators = ["admin", "auxiliar"];
const returnParams = {
  quantity: Fields.Decimal({ label: "Cantidad que regresó", precision: 24, scale: 6, required: true, min: "0.000001" }),
};
const dateParams = { date: Fields.DateTime({ label: "Regreso previsto", required: true }) };
const lossParams = { adjustmentLocationId: Fields.Many2one("InventoryLocation", { label: "Contraparte de ajuste de origen", required: true }) };

/** Shared operational facts only. Costs live in each branch's immutable local movements. */
export class TransitResolution extends Model {
  sequenceScope = resolutionFolioScope;
  name = Fields.Text({ label: "Folio", sequence: { prefix: "RES-", padding: 6, reset: "none" }, tracking: true });
  type = Fields.Selection([{ value: "loss", label: "Pérdida" }, { value: "recovery", label: "Recuperación" }, { value: "rejection", label: "Rechazo y retorno" }], { label: "Clase", required: true, default: "loss", tracking: true });
  state = Fields.Selection([{ value: "draft", label: "Borrador" }, { value: "scheduled", label: "Retorno programado" }, { value: "confirmed", label: "Confirmado" }, { value: "cancelled", label: "Cancelado" }], { label: "Estado", required: true, default: "draft", tracking: true });
  transferId = Fields.Many2one("InventoryBranchtransfer", { label: "Traslado", required: true, onDelete: "Restrict", tracking: true });
  productId = Fields.Many2one("ProductProduct", { label: "Producto", required: true, onDelete: "Restrict", tracking: true });
  uomId = Fields.Many2one("ProductUom", { label: "UdM", required: true, onDelete: "Restrict" });
  quantity = Fields.Decimal({ label: "Cantidad", precision: 24, scale: 6, required: true, default: "0", min: "0", tracking: true });
  bucket = Fields.Selection([{ value: "receive", label: "Pendiente de recibir en destino" }, { value: "return", label: "Rechazado pendiente de regresar" }], { label: "Mercancía afectada", required: true, default: "receive", tracking: true });
  lossId = Fields.Many2one("InventoryTransitresolution", { label: "Baja original", onDelete: "Restrict", candidateDomain: d => d.all(d.eq("type", "loss"), d.eq("state", "confirmed")), tracking: true, list: false });
  returnId = Fields.Many2one("InventoryTransitresolution", { label: "Retorno afectado", onDelete: "Restrict", candidateDomain: d => d.eq("type", "rejection"), tracking: true, list: false });
  reason = Fields.Text({ label: "Motivo", maxLength: 500, tracking: true });
  scheduledDate = Fields.DateTime({ label: "Regreso previsto", tracking: true });
  confirmedAt = Fields.DateTime({ label: "Confirmación del hecho", tracking: true, list: false });
  returnedQuantity = Fields.Decimal({ label: "Regresado a origen", precision: 24, scale: 6, required: true, default: "0", min: "0", tracking: true });
  recoveredQuantity = Fields.Decimal({ label: "Recuperado de esta baja", precision: 24, scale: 6, required: true, default: "0", min: "0", tracking: true, list: false });
  pendingQuantity = Fields.Decimal({ label: "Pendiente", precision: 24, scale: 6, required: true, default: "0", min: "0", tracking: true });
  companyId = Fields.Text({ label: "Clave de origen", required: true, default: "pending", invisible: true, list: false });
  destinationCompanyId = Fields.Text({ label: "Clave de destino", required: true, default: "pending", invisible: true, list: false });
  matrixId = Fields.Text({ label: "Clave de matriz", required: true, default: "pending", invisible: true, list: false });
  ownerCompanyId = Fields.Text({ label: "Sucursal que prepara", required: true, default: "pending", invisible: true, list: false });
  operationIds = Fields.One2many("InventoryOperation", { inverse: "transitResolutionId", label: "Documentos de esta sucursal", readonly: true });
  recoveryIds = Fields.One2many("InventoryTransitresolution", { inverse: "lossId", label: "Recuperaciones", readonly: true });
  lossIds = Fields.One2many("InventoryTransitresolution", { inverse: "returnId", label: "Pérdidas y recuperaciones del retorno", readonly: true });

  beforeSave(values: Record<string, unknown>, context: ModelContext) { return prepareResolution(values, context); }
  beforeRemove(): never { throw new ModelValidationError("Conserva la trazabilidad; cancela el borrador sin ejecución."); }

  @onchange({ fields: ["productId", "lossId"], writes: ["transferId", "productId", "uomId", "bucket", "returnId"], reads: ["type", "productId", "lossId"] })
  async selectProduct(values: Readonly<Record<string, unknown>>, context: ReactionContext) {
    if (values.type === "recovery" && values.lossId) {
      const loss = await context.env.InventoryTransitresolution.read(String(values.lossId), ["type", "state", "transferId", "productId", "uomId", "bucket", "returnId"]);
      if (!loss || loss.type !== "loss" || loss.state !== "confirmed") throw new ModelValidationError("Selecciona una baja confirmada.");
      return { transferId: loss.transferId, productId: loss.productId, uomId: loss.uomId, bucket: loss.bucket, returnId: loss.returnId };
    }
    if (!values.productId) return {};
    const product = values.productId ? await context.env.ProductProduct.read(String(values.productId), ["uomId", "type"]) : null;
    if (!product || product.type !== "goods") throw new ModelValidationError("Selecciona un producto físico del traslado.");
    return { uomId: product.uomId };
  }
  @action({ label: "Confirmar pérdida", groups: ["admin"], params: lossParams })
  confirmarBaja(record: ActionRecord<TransitResolution>, params: ActionParams<typeof lossParams>, context: ActionContext) { return confirmResolution(record, "loss", context, params.adjustmentLocationId); }
  @action({ label: "Confirmar recuperación", groups: ["admin"] })
  confirmarRecuperacion(record: ActionRecord<TransitResolution>, context: ActionContext) { return confirmResolution(record, "recovery", context); }
  @action({ label: "Rechazar y programar retorno", groups: operators })
  rechazar(record: ActionRecord<TransitResolution>, context: ActionContext) { return confirmResolution(record, "rejection", context); }
  @action({ label: "Recibir retorno", groups: operators, params: returnParams })
  recibirRetorno(record: ActionRecord<TransitResolution>, params: ActionParams<typeof returnParams>, context: ActionContext) { return receiveReturn(record, params, context); }
  @action({ label: "Reprogramar retorno", groups: operators, params: dateParams })
  reprogramar(record: ActionRecord<TransitResolution>, params: ActionParams<typeof dateParams>, context: ActionContext) { return reprogramReturn(record, params.date, context); }
  @action({ label: "Cancelar borrador", groups: operators })
  cancelar(record: ActionRecord<TransitResolution>) {
    if (record.state !== "draft") throw new ModelValidationError("Sólo se cancela una resolución en Borrador.");
    return { state: "cancelled" };
  }
}
