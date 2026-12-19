import "server-only";
import { action, Fields, Model, ModelValidationError, type ActionContext, type ActionParams, type ActionRecord, type ModelContext } from "@/lib/orm";
import { prepareTransfer, planTransfer, sendTransfer, receiveTransfer, receiveTransferLines, cancelTransfer, resetTransfer, transferForecast, type Transfer } from "../lib/branch-transfers";
import { parseReceiptItems } from "../lib/receipt-items";
import { decimal } from "../lib/arithmetic";
import { transitRemainders } from "../lib/transit-values";
import { prepareRequestTransfer, syncRequest } from "../lib/transfer-requests";
import { transferFolioScope } from "../lib/folios";

const operators = ["admin", "auxiliar"];
const sendParams = { decision: Fields.Selection([{ value: "create", label: "Crear pendiente de envío" }, { value: "cancel", label: "Cancelar demanda no enviada" }], { label: "Envío parcial", required: true, default: "create" }) };
const receiveParams = {
  productId: Fields.Many2one("ProductProduct", { label: "Producto del traslado", required: true }),
  quantity: Fields.Decimal({ label: "Cantidad recibida", precision: 24, scale: 6, required: true, min: "0.000001" }),
 };
const arrivalParams = { items: Fields.Text({ label: "Líneas recibidas", required: true, maxLength: 12000 }) };

/** Shared transfer projection: participant identities, plans and per-transfer remainders.
 * Opaque routing keys are Text intentionally: general foreign catalog lookups stay scoped.
 * Server validation/deletion guards protect routing keys; labels are server snapshots.
 */
export class BranchTransfer extends Model {
  sequenceScope = transferFolioScope;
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
  requestId = Fields.Many2one("InventoryTransferrequest", { label: "Solicitud de traspaso", onDelete: "Restrict", tracking: true, list: false });
  lineIds = Fields.One2many("InventoryBranchtransferline", { inverse: "transferId", label: "Productos", maxRows: 50 });
  operationIds = Fields.One2many("InventoryOperation", { inverse: "branchTransferKey", label: "Documentos de esta sucursal", readonly: true });
  resolutionIds = Fields.One2many("InventoryTransitresolution", { inverse: "transferId", label: "Resoluciones de tránsito", readonly: true });

  async beforeSave(values: Record<string, unknown>, context: ModelContext) { const result = await prepareTransfer(values, context); await prepareRequestTransfer(result, context); return result; }
  async afterSave(values: Record<string, unknown>, context: ModelContext) {
    await transferForecast(values, context);
    if (values.requestId && context.action !== "generarTraslado" && !(context.operation === "create" && values.backorderKey && context.action === "enviar")) await syncRequest(String(values.requestId), context);
  }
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
  @action({ label: "Registrar diferencias", groups: operators, params: arrivalParams })
  recibirLlegada(record: ActionRecord<BranchTransfer>, params: ActionParams<typeof arrivalParams>, context: ActionContext) {
    return receiveTransferLines(record, parseReceiptItems(params.items), context);
  }
  @action({ label: "Recibir", groups: operators })
  recibirTodo(record: ActionRecord<BranchTransfer>, context: ActionContext) {
    const items = (record as unknown as Transfer).lineIds.flatMap(line => {
      const pending = transitRemainders(line).receivable;
      return pending > 0n ? [{ productId: line.productId, quantity: decimal(pending, 6, 24) }] : [];
    });
    return receiveTransferLines(record, items, context);
  }
}
