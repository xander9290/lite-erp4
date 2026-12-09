import "server-only";
import { action, Fields, Model, ModelValidationError, type ActionContext, type ActionParams, type ActionRecord, type ModelContext } from "@/lib/orm";
import { prepareTransfer, planTransfer, sendTransfer, receiveTransfer, cancelTransfer, resetTransfer, transferForecast } from "../lib/branch-transfers";

const operators = ["admin", "auxiliar"];
const sendParams = { decision: Fields.Selection([{ value: "create", label: "Crear pendiente de envío" }, { value: "cancel", label: "Cancelar demanda no enviada" }], { label: "Envío parcial", required: true, default: "create" }) };
const receiveParams = {
  productId: Fields.Many2one("ProductProduct", { label: "Producto del traslado", required: true }),
  quantity: Fields.Decimal({ label: "Cantidad recibida", precision: 24, scale: 6, required: true, min: "0.000001" }),
  locationId: Fields.Many2one("InventoryLocation", { label: "Ubicación de recepción", required: true }),
  operationTypeId: Fields.Many2one("InventoryOperationtype", { label: "Tipo de traslado local", required: true }),
};

/** The only shared projection: participant identities, plans and per-transfer remainders.
 * Opaque routing keys are Text intentionally: general foreign catalog lookups stay scoped.
 * Server validation/deletion guards protect routing keys; labels are server snapshots.
 */
export class BranchTransfer extends Model {
  name = Fields.Text({ label: "Folio", sequence: { prefix: "TRF-", padding: 6, reset: "none" }, tracking: true });
  state = Fields.Selection([{ value: "draft", label: "Borrador" }, { value: "scheduled", label: "Programado" }, { value: "transit", label: "En tránsito" }, { value: "completed", label: "Completado" }, { value: "cancelled", label: "Cancelado" }], { label: "Estado", required: true, default: "draft", tracking: true });
  companyId = Fields.Text({ label: "Clave de origen", required: true, default: "pending", list: false, invisible: true });
  matrixId = Fields.Text({ label: "Clave de matriz", required: true, default: "pending", list: false, invisible: true });
  originName = Fields.Text({ label: "Origen", tracking: true });
  operationTypeKey = Fields.Text({ label: "Tipo de traslado de origen", required: true, list: false });
  warehouseKey = Fields.Text({ label: "Clave de almacén de origen", list: false, invisible: true });
  sourceLocationKey = Fields.Text({ label: "Ubicación de origen", required: true, list: false });
  sourceName = Fields.Text({ label: "Ubicación de origen", tracking: true });
  destinationWarehouseKey = Fields.Text({ label: "Almacén receptor", required: true, list: false });
  destinationCompanyId = Fields.Text({ label: "Clave de destino", list: false, invisible: true });
  destinationName = Fields.Text({ label: "Destino", tracking: true });
  scheduledDate = Fields.DateTime({ label: "Envío previsto", tracking: true });
  arrivalDate = Fields.DateTime({ label: "Llegada prevista", tracking: true });
  reference = Fields.Text({ label: "Referencia", maxLength: 120, tracking: true });
  backorderPolicy = Fields.Selection([{ value: "ask", label: "Preguntar" }, { value: "always", label: "Siempre" }, { value: "never", label: "Nunca" }], { label: "Política de pendientes", required: true, default: "ask", tracking: true });
  backorderKey = Fields.Text({ label: "Traslado original", list: false, invisible: true });
  lineIds = Fields.One2many("InventoryBranchtransferline", { inverse: "transferId", label: "Productos", maxRows: 50 });
  operationIds = Fields.One2many("InventoryOperation", { inverse: "branchTransferKey", label: "Documentos de esta sucursal", readonly: true });

  beforeSave(values: Record<string, unknown>, context: ModelContext) { return prepareTransfer(values, context); }
  afterSave(values: Record<string, unknown>, context: ModelContext) { return transferForecast(values, context); }
  beforeRemove(): never { throw new ModelValidationError("Conserva el historial: cancela el traslado sin ejecución."); }

  @action({ label: "Programar", groups: operators })
  programar(record: ActionRecord<BranchTransfer>, context: ActionContext) { return planTransfer(record, context); }
  @action({ label: "Volver a Borrador", groups: operators })
  volverABorrador(record: ActionRecord<BranchTransfer>, context: ActionContext) { return resetTransfer(record, context); }
  @action({ label: "Cancelar demanda pendiente", groups: operators })
  cancelar(record: ActionRecord<BranchTransfer>, context: ActionContext) { return cancelTransfer(record, context); }
  @action({ label: "Enviar", groups: operators, params: sendParams })
  enviar(record: ActionRecord<BranchTransfer>, params: ActionParams<typeof sendParams>, context: ActionContext) { return sendTransfer(record, params.decision, context); }
  @action({ label: "Recibir producto", groups: operators, params: receiveParams })
  recibir(record: ActionRecord<BranchTransfer>, params: ActionParams<typeof receiveParams>, context: ActionContext) { return receiveTransfer(record, params, context); }
}
