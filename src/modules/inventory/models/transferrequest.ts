import "server-only";
import { action, Fields, Model, ModelValidationError, type ActionContext, type ActionParams, type ActionRecord, type ModelContext } from "@/lib/orm";
import { inventoryFolioPrefix } from "../lib/folios";
import { prepareRequest, requestAction, syncRequest } from "../lib/transfer-requests";
const operators = ["admin", "auxiliar"];
const reasonParams = { reason: Fields.Text({ label: "Motivo", required: true, maxLength: 500 }) };
export class TransferRequest extends Model {
  sequenceScope(values: Readonly<Record<string, unknown>>, context: Parameters<typeof inventoryFolioPrefix>[1]) { return inventoryFolioPrefix(String(values.warehouseKey ?? ""), context); }
  name = Fields.Text({ label: "Folio", sequence: { prefix: "SOL-", padding: 6, reset: "none" }, tracking: true });
  state = Fields.Selection([{ value: "draft", label: "Borrador" }, { value: "requested", label: "Solicitada" }, { value: "approved", label: "Autorizada" }, { value: "attending", label: "En atención" }, { value: "completed", label: "Completada" }, { value: "rejected", label: "Rechazada" }, { value: "cancelled", label: "Cancelada" }], { label: "Estado", required: true, default: "draft", tracking: true });
  companyId = Fields.Text({ label: "Clave solicitante", required: true, default: "pending", invisible: true, list: false });
  supplierCompanyId = Fields.Text({ label: "Sucursal abastecedora", required: true, list: false });
  matrixId = Fields.Text({ label: "Clave matriz", required: true, default: "pending", invisible: true, list: false });
  warehouseKey = Fields.Text({ label: "Almacén receptor", required: true, list: false });
  requesterName = Fields.Text({ label: "Solicitante y almacén", tracking: true });
  supplierName = Fields.Text({ label: "Abastecedora", tracking: true });
  submittedAt = Fields.DateTime({ label: "Solicitada el", tracking: true, list: false });
  requiredDate = Fields.DateTime({ label: "Fecha requerida", tracking: true });
  reference = Fields.Text({ label: "Referencia", maxLength: 120, tracking: true });
  decisionReason = Fields.Text({ label: "Motivo de cierre o decisión", maxLength: 500, tracking: true });
  operationTypeKey = Fields.Text({ label: "Tipo de traslado de origen", list: false });
  sourceLocationKey = Fields.Text({ label: "Ubicación de origen", list: false });
  scheduledDate = Fields.DateTime({ label: "Envío previsto", tracking: true });
  arrivalDate = Fields.DateTime({ label: "Llegada prevista", tracking: true });
  lineIds = Fields.One2many("InventoryTransferrequestline", { inverse: "requestId", label: "Productos", maxRows: 50 });
  transferIds = Fields.One2many("InventoryBranchtransfer", { inverse: "requestId", label: "Traslados vinculados", readonly: true });
  beforeSave(values: Record<string, unknown>, context: ModelContext) { return prepareRequest(values, context); }
  async afterSave(values: Record<string, unknown>, context: ModelContext) { await syncRequest(String(values.id), context); }
  beforeRemove(): never { throw new ModelValidationError("Conserva la solicitud; cancélala por su acción."); }
  @action({ label: "Solicitar", groups: operators })
  solicitar(record: ActionRecord<TransferRequest>, context: ActionContext) { return requestAction(record, "submit", context); }
  @action({ label: "Autorizar", groups: ["admin"] })
  autorizar(record: ActionRecord<TransferRequest>, context: ActionContext) { return requestAction(record, "approve", context); }
  @action({ label: "Rechazar", groups: ["admin"], params: reasonParams })
  rechazar(record: ActionRecord<TransferRequest>, params: ActionParams<typeof reasonParams>, context: ActionContext) { return requestAction(record, "reject", context, params.reason); }
  @action({ label: "Cancelar", groups: operators, params: reasonParams })
  cancelar(record: ActionRecord<TransferRequest>, params: ActionParams<typeof reasonParams>, context: ActionContext) { return requestAction(record, "cancel", context, params.reason); }
  @action({ label: "Generar traslado", groups: operators })
  generarTraslado(record: ActionRecord<TransferRequest>, context: ActionContext) { return requestAction(record, "transfer", context); }
  @action({ label: "Cerrar cantidades pendientes", groups: ["admin"], params: reasonParams })
  cerrarPendientes(record: ActionRecord<TransferRequest>, params: ActionParams<typeof reasonParams>, context: ActionContext) { return requestAction(record, "close", context, params.reason); }
}
