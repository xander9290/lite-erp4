import "server-only";
import { action, constraint, depends, onchange, Fields, Model, ModelValidationError, type ActionContext, type ActionParams, type ActionRecord, type DisplayRecord, type ModelContext, type ReactionContext } from "@/lib/orm";
import { document, routeOperation, prepareOperation, typeDefaults, validateOperation } from "../lib/documents";
import { assertUnexecuted, execute, updateForecast } from "../lib/ledger";
import { startCount, executeCount } from "../lib/counts";
import { executeDisposal } from "../lib/disposal";
import { executeQuarantine } from "../lib/quarantine";
import { sendToStorage, storageStatus } from "../lib/putaway";
import { operationFolioScope } from "../lib/folios";

const operatorGroups = ["admin", "auxiliar"];
const partialParams = { decision: Fields.Selection([{ value: "create", label: "Crear pendiente" }, { value: "cancel", label: "Cancelar remanente de inventario" }], { label: "Cantidad no ejecutada", required: true, default: "create" }) };
const dateParams = { fecha: Fields.DateTime({ label: "Nueva fecha prevista", required: true }) };

export class Operation extends Model {
  sequenceScope = operationFolioScope;
  putawayOfId = Fields.Many2one("InventoryOperation", { label: "Recepción de origen", onDelete: "Restrict", list: false });
  putawayIds = Fields.One2many("InventoryOperation", { inverse: "putawayOfId", label: "Acomodos", readonly: true });
  putawayStatus = Fields.Text({ label: "Pendiente de acomodo", compute: "storageStatus", list: false });
  @depends("state", "type", "destinationLocationId", "companyId", "warehouseId", "putawayOfId")
  async storageStatus(values: Readonly<Record<string, unknown>>, context: ReactionContext) {
    if (!context.id || values.state !== "confirmed" || values.putawayOfId || !["receipt", "transfer"].includes(String(values.type))) return "";
    if (!values.destinationLocationId || (await context.env.InventoryLocation.read(String(values.destinationLocationId), ["type"]))?.type !== "receiving") return "";
    return storageStatus({ ...values, id: context.id }, context);
  }
  name = Fields.Text({ label: "Folio", sequence: { prefix: "INV-", padding: 6, reset: "none" }, tracking: true });
  stockReturnId = Fields.Many2one("InventoryStockreturn", { label: "Devolución vinculada", onDelete: "Restrict", list: false });
  state = Fields.Selection([
    { label: "Borrador", value: "draft" }, { label: "Programado", value: "scheduled" },
    { label: "En conteo", value: "counting" },
    { label: "Confirmado", value: "confirmed" }, { label: "Cancelado", value: "cancelled" },
  ], { label: "Estado", required: true, default: "draft", tracking: true });
  operationTypeId = Fields.Many2one("InventoryOperationtype", { label: "Tipo de operación", required: true, onDelete: "Restrict", tracking: true, domain: d => d.eq("companyId", d.company.id), candidateDomain: d => d.eq("active", true) });
  companyId = Fields.Many2one("CompanyCompany", { label: "Empresa", required: true, onDelete: "Restrict", tracking: true, list: false, domain: d => d.eq("id", d.company.id) });
  warehouseId = Fields.Many2one("InventoryWarehouse", { label: "Almacén", required: true, onDelete: "Restrict", tracking: true, domain: d => d.eq("companyId", d.company.id) });
  type = Fields.Selection([{ label: "Recepción", value: "receipt" }, { label: "Entrega", value: "delivery" }, { label: "Traslado", value: "transfer" }, { label: "Apertura", value: "opening" }, { label: "Conteo físico", value: "count" }, { label: "Pérdida en tránsito", value: "loss" }, { label: "Recuperación en tránsito", value: "recovery" }, { label: "Ingreso a cuarentena", value: "quarantine" }, { label: "Liberación de cuarentena", value: "release" }, { value: "customer_return", label: "Devolución de cliente" }, { value: "supplier_return", label: "Devolución a proveedor" }, { value: "scrap", label: "Baja de cuarentena" }, { value: "scrap_recovery", label: "Recuperación de baja" }], { label: "Clase de operación", required: true, tracking: true });
  backorderPolicy = Fields.Selection([{ label: "Preguntar", value: "ask" }, { label: "Siempre", value: "always" }, { label: "Nunca", value: "never" }], { label: "Política de backorder", required: true, tracking: true, list: false });
  sourceLocationId = Fields.Many2one("InventoryLocation", { label: "Origen", onDelete: "Restrict", tracking: true, domain: d => d.eq("companyId", d.company.id), candidateDomain: d => d.all(d.eq("active", true), d.neq("type", "grouping")) });
  destinationLocationId = Fields.Many2one("InventoryLocation", { label: "Destino", onDelete: "Restrict", tracking: true, domain: d => d.eq("companyId", d.company.id), candidateDomain: d => d.all(d.eq("active", true), d.neq("type", "grouping")) });
  scheduledDate = Fields.DateTime({ label: "Fecha prevista", tracking: true });
  confirmedAt = Fields.DateTime({ label: "Fecha de confirmación", tracking: true });
  reference = Fields.Text({ label: "Referencia externa", maxLength: 120, tracking: true });
  branchTransferKey = Fields.Many2one("InventoryBranchtransfer", { label: "Traslado entre sucursales", onDelete: "Restrict", list: false, invisible: true });
  branchTransferName = Fields.Text({ label: "Traslado entre sucursales", tracking: true });
  transferStage = Fields.Selection([{ value: "send", label: "Envío" }, { value: "receive", label: "Recepción" }, { value: "return", label: "Retorno" }, { value: "loss", label: "Pérdida" }, { value: "recovery", label: "Recuperación" }], { label: "Etapa del traslado", list: false });
  transitResolutionId = Fields.Many2one("InventoryTransitresolution", { label: "Resolución de tránsito", onDelete: "Restrict", list: false });
  remoteLocationName = Fields.Text({ label: "Ubicación de contraparte", list: false });
  documentDate = Fields.Date({ label: "Fecha del documento", tracking: true });
  openingReason = Fields.Text({ label: "Motivo de apertura", maxLength: 500, tracking: true, list: false });
  countReason = Fields.Text({ label: "Motivo del conteo/ajuste", maxLength: 500, tracking: true, list: false });
  physicalPresenceConfirmed = Fields.Boolean({ label: "Mercancía físicamente presente comprobada", default: false, tracking: true, list: false });
  quarantineReason = Fields.Text({ label: "Motivo de cuarentena/liberación", maxLength: 500, tracking: true, list: false });
  countStartedAt = Fields.DateTime({ label: "Inicio del conteo", tracking: true, list: false });
  backorderOfId = Fields.Many2one("InventoryOperation", { label: "Operación original", onDelete: "Restrict", tracking: true, domain: d => d.eq("companyId", d.company.id) });
  lineIds = Fields.One2many("InventoryOperationline", { inverse: "operationId", label: "Productos", maxRows: 50 });
  movementIds = Fields.One2many("InventoryMovement", { inverse: "operationId", label: "Movimientos confirmados", readonly: true });
  backorderIds = Fields.One2many("InventoryOperation", { inverse: "backorderOfId", label: "Pendientes", readonly: true });

  displayName(record: DisplayRecord<Operation, "name">): string { return record.name; }

  @onchange({ fields: ["operationTypeId"], writes: ["companyId", "warehouseId", "type", "backorderPolicy", "sourceLocationId", "destinationLocationId"] })
  async selectType(values: Readonly<Record<string, unknown>>, context: ReactionContext) {
    return values.operationTypeId ? typeDefaults(String(values.operationTypeId), context) : {};
  }

  beforeSave(values: Record<string, unknown>, context: ModelContext) { return prepareOperation(values, context); }

  @constraint("state", "lineIds", "operationTypeId", "warehouseId", "companyId", "type", "sourceLocationId", "destinationLocationId", "scheduledDate", "backorderOfId")
  async validateDocument(values: Readonly<Record<string, unknown>>, context: ModelContext) {
    const record = document({ ...values, ...(context.id ? { id: context.id } : {}) });
    await validateOperation(record, context, ["scheduled", "counting"].includes(record.state), false, context.previous ? document(context.previous) : null);
  }

  async afterSave(record: Record<string, unknown>, context: ModelContext) { await updateForecast(record, context); }
  beforeRemove(): never { throw new ModelValidationError("Conserva la trazabilidad: cancela las operaciones que no se ejecutarán."); }

  @action({ label: "Enviar a ubicación", groups: operatorGroups })
  enviarAUbicacion(record: ActionRecord<Operation>, context: ActionContext) { return sendToStorage(record, context); }

  @action({ label: "Programar", groups: operatorGroups })
  async programar(record: ActionRecord<Operation>, context: ActionContext) {
    if (["opening", "count", "quarantine", "release", "scrap", "scrap_recovery"].includes(record.type)) throw new ModelValidationError("Las aperturas, conteos y operaciones de cuarentena usan acciones específicas; no se programan ni generan pendientes.");
    if (record.state !== "draft") throw new ModelValidationError("Sólo se programan operaciones en Borrador.");
    await assertUnexecuted(document(record), context);
    const routed = await routeOperation(document(record), context, true);
    await validateOperation(routed, context, true);
    return { state: "scheduled", destinationLocationId: routed.destinationLocationId, lineIds: routed.lineIds };
  }

  @action({ label: "Volver a Borrador", groups: operatorGroups })
  async volverABorrador(record: ActionRecord<Operation>, context: ActionContext) {
    if (!["scheduled", "counting"].includes(record.state)) throw new ModelValidationError("Sólo las operaciones Programadas o En conteo vuelven a Borrador.");
    await assertUnexecuted(document(record), context);
    return { state: "draft", ...(record.type === "count" ? { countStartedAt: null } : {}), lineIds: record.lineIds.map(line => ({ ...line, doneQuantity: "0", ...(record.type === "count" ? { plannedQuantity: "0", baseQuantity: null, baseStockVersion: null, countedQuantity: null } : {}) })) };
  }

  @action({ label: "Cancelar", groups: operatorGroups })
  async cancelar(record: ActionRecord<Operation>, context: ActionContext) {
    if (!["draft", "scheduled", "counting"].includes(record.state)) throw new ModelValidationError("Sólo se cancelan operaciones sin ejecución.");
    await assertUnexecuted(document(record), context);
    return { state: "cancelled" };
  }

  @action({ label: "Reprogramar", groups: operatorGroups, params: dateParams })
  async reprogramar(record: ActionRecord<Operation>, params: ActionParams<typeof dateParams>, context: ActionContext) {
    if (record.state !== "scheduled") throw new ModelValidationError("Sólo se reprograman operaciones Programadas.");
    await assertUnexecuted(document(record), context);
    return { scheduledDate: params.fecha };
  }

  @action({ label: "Confirmar", groups: operatorGroups })
  confirmar(record: ActionRecord<Operation>, context: ActionContext) { return execute(document(record), context); }

  @action({ label: "Confirmar apertura", groups: ["admin"] })
  confirmarApertura(record: ActionRecord<Operation>, context: ActionContext) {
    if (record.type !== "opening") throw new ModelValidationError("Esta acción sólo confirma aperturas de inventario.");
    return execute(document(record), context);
  }

  @action({ label: "Ingresar a cuarentena", groups: operatorGroups })
  confirmarCuarentena(record: ActionRecord<Operation>, context: ActionContext) { return executeQuarantine(document(record), context); }

  @action({ label: "Liberar cuarentena", groups: ["admin"] })
  liberarCuarentena(record: ActionRecord<Operation>, context: ActionContext) { return executeQuarantine(document(record), context); }

  @action({ label: "Confirmar baja definitiva", groups: ["admin"] })
  confirmarBaja(record: ActionRecord<Operation>, context: ActionContext) { return executeDisposal(document(record), context); }

  @action({ label: "Recuperar baja errónea", groups: ["admin"] })
  recuperarBaja(record: ActionRecord<Operation>, context: ActionContext) { return executeDisposal(document(record), context); }

  @action({ label: "Iniciar conteo", groups: operatorGroups })
  iniciarConteo(record: ActionRecord<Operation>, context: ActionContext) { return startCount(document(record), context); }

  @action({ label: "Confirmar conteo", groups: ["admin"] })
  confirmarConteo(record: ActionRecord<Operation>, context: ActionContext) { return executeCount(document(record), context); }

  @action({ label: "Confirmar parcial", groups: operatorGroups, params: partialParams })
  confirmarParcial(record: ActionRecord<Operation>, params: ActionParams<typeof partialParams>, context: ActionContext) {
    if (record.backorderPolicy !== "ask") throw new ModelValidationError("Esta acción corresponde a la política Preguntar.");
    return execute(document(record), context, params.decision);
  }

  @action({ label: "Confirmar y cancelar remanente", groups: operatorGroups })
  confirmarCancelando(record: ActionRecord<Operation>, context: ActionContext) {
    if (record.backorderPolicy !== "never") throw new ModelValidationError("Esta acción corresponde a la política Nunca.");
    return execute(document(record), context, "cancel");
  }
}
