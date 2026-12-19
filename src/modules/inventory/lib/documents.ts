import "server-only";
import { ModelValidationError, type ModelContext, type ActionContext, type ReactionContext } from "@/lib/orm";
import { quantity, assertStep } from "./arithmetic";
import { receivingLocation } from "./receiving";
import { isQuarantineOperation } from "./quarantine-values";

export type LineData = { id?: string; revision?: string; productId: string; uomId: string; plannedQuantity: string; doneQuantity: string; destinationKind?: "internal" | "quarantine"; recoveryOfMovementId?: string | null; inputUnitCost: string | null; costReason: string | null; baseQuantity?: string | null; baseStockVersion?: number | null; countedQuantity?: string | null };
export type OperationData = {
  id?: string; revision?: string; name: string; state: "draft" | "scheduled" | "counting" | "confirmed" | "cancelled";
  operationTypeId: string; companyId: string; warehouseId: string; type: "receipt" | "delivery" | "transfer" | "opening" | "count" | "quarantine" | "release" | "customer_return" | "supplier_return" | "scrap" | "scrap_recovery";
  backorderPolicy: "ask" | "always" | "never"; backorderOfId: string | null;
  sourceLocationId: string | null; destinationLocationId: string | null;
  scheduledDate: string | null; confirmedAt: string | null; documentDate: string | null; reference: string | null; openingReason?: string | null; countReason?: string | null; countStartedAt?: string | null; quarantineReason?: string | null; physicalPresenceConfirmed?: boolean; lineIds: LineData[];
};
export const document = (values: Readonly<Record<string, unknown>>) => values as unknown as OperationData;
export const confirmationActions = ["confirmar", "confirmarParcial", "confirmarCancelando"];
const planningFields = ["operationTypeId", "companyId", "warehouseId", "type", "backorderPolicy", "sourceLocationId", "destinationLocationId"] as const;
const copiedFields = ["companyId", "warehouseId", "type", "backorderPolicy"] as const;
export function planKey(record: OperationData) {
  return JSON.stringify([planningFields.map(field => record[field]), record.lineIds.map(line => [line.id ?? "", line.productId, line.uomId, line.plannedQuantity]).sort((a, b) => String(a[0]).localeCompare(String(b[0])))]);
}
function content(record: OperationData) {
  return JSON.stringify([planKey(record), record.name, record.state, record.scheduledDate, record.confirmedAt, record.documentDate, record.reference, record.openingReason, record.countReason, record.countStartedAt, record.quarantineReason, record.physicalPresenceConfirmed, record.backorderOfId, record.lineIds.map(line => [line.id ?? "", line.recoveryOfMovementId, line.doneQuantity, line.destinationKind ?? "internal", line.inputUnitCost, line.costReason, line.baseQuantity, line.baseStockVersion, line.countedQuantity]).sort((a, b) => String(a[0]).localeCompare(String(b[0])))]);
}
function countIdentity(record: OperationData) {
  return JSON.stringify([planningFields.map(field => record[field]), record.lineIds.map(line => [line.id, line.productId, line.uomId]).sort((a, b) => String(a[0]).localeCompare(String(b[0])))]);
}
export function requireBranch(record: Pick<OperationData, "companyId">, context: Pick<ModelContext, "company">) {
  if (!context.company || record.companyId !== context.company.id) throw new ModelValidationError("La operación debe pertenecer a la sucursal activa.", { companyId: "Selecciona la sucursal activa." });
  return context.company;
}

/** New plans route external ingress through Receiving; same-warehouse placement keeps its target. */
export async function routeOperation(record: OperationData, context: Pick<ActionContext, "env" | "company">, required = false) {
  if (record.type === "receipt") {
    const location = await receivingLocation(record.warehouseId, context, required);
    return { ...record, destinationLocationId: location?.id ?? record.destinationLocationId, lineIds: record.lineIds.map(line => ({ ...line, destinationKind: "internal" as const })) };
  }
  if (record.type === "transfer" && record.sourceLocationId && record.destinationLocationId) {
    const source = await context.env.InventoryLocation.read(record.sourceLocationId, ["warehouseId"]);
    const destination = await context.env.InventoryLocation.read(record.destinationLocationId, ["warehouseId"]);
    if (source?.warehouseId && destination?.warehouseId && source.warehouseId !== destination.warehouseId) {
      const location = await receivingLocation(destination.warehouseId, context, required);
      return { ...record, destinationLocationId: location?.id ?? record.destinationLocationId };
    }
  }
  return record;
}

export async function typeDefaults(typeId: string, context: Pick<ReactionContext, "env" | "company">) {
  if (!context.company) throw new ModelValidationError("Selecciona una sucursal activa.");
  const type = await context.env.InventoryOperationtype.read(typeId, ["active", "companyId", "warehouseId", "type", "backorderPolicy", "sourceLocationId", "destinationLocationId"]);
  if (!type || !type.active || type.companyId !== context.company.id) throw new ModelValidationError("Selecciona un tipo activo de la sucursal.", { operationTypeId: "Tipo no disponible." });
  const reception = type.type === "receipt" ? await receivingLocation(type.warehouseId, context, false) : null;
  return { companyId: context.company.id, warehouseId: type.warehouseId, type: type.type, backorderPolicy: type.backorderPolicy, sourceLocationId: type.sourceLocationId, destinationLocationId: reception?.id ?? type.destinationLocationId };
}

/** Protect copies and state transitions using the action name supplied by the server pipeline. */
export async function prepareOperation(values: Record<string, unknown>, context: ModelContext) {
  if (context.action === "enviarAUbicacion" && context.previous && content(document(values)) === content(document(context.previous)) && ["putawayOfId", "stockReturnId", "transitResolutionId", "branchTransferKey", "transferStage", "branchTransferName", "remoteLocationName"].every(field => values[field] === context.previous?.[field])) return values;
  if (values.putawayOfId || context.previous?.putawayOfId) throw new ModelValidationError("Los acomodos se generan desde la recepción y son inmutables.");
  if (values.stockReturnId || context.previous?.stockReturnId || values.transitResolutionId || context.previous?.transitResolutionId || values.branchTransferKey || context.previous?.branchTransferKey || values.transferStage || values.branchTransferName || values.remoteLocationName) {
    // These facts are created only by the transfer ledger, never through CRUD/action patches.
    throw new ModelValidationError("Los documentos vinculados se generan desde su traslado, resolución o devolución y son inmutables.");
  }
  let next = document(values);
  const previous = context.previous ? document(context.previous) : null;
  requireBranch(next, context);
  if (previous && ["confirmed", "cancelled"].includes(previous.state)) {
    if (content(previous) !== content(next)) throw new ModelValidationError("Las operaciones cerradas son inmutables. Registra una operación de corrección.");
    return values;
  }
  const action = context.action;
  if (!previous) {
    if (confirmationActions.includes(action ?? "") && next.backorderOfId) {
      if (next.state !== "scheduled" || next.confirmedAt) throw new ModelValidationError("El pendiente debe nacer Programado y sin ejecución.");
      const parent = await context.env.InventoryOperation.read(next.backorderOfId, ["companyId", "warehouseId", "operationTypeId", "type", "backorderPolicy", "sourceLocationId", "destinationLocationId", "scheduledDate", "state"]);
      if (!parent || parent.companyId !== next.companyId || parent.state !== "scheduled") throw new ModelValidationError("La operación de origen del pendiente no está disponible.");
      for (const field of [...planningFields, "scheduledDate"] as const) if (next[field] !== parent[field]) throw new ModelValidationError("El pendiente debe heredar la configuración del documento original.");
    } else {
      if (next.state !== "draft" || next.confirmedAt || next.backorderOfId) throw new ModelValidationError("Las operaciones nuevas comienzan en Borrador, sin ejecución ni origen de backorder.");
      const defaults = await typeDefaults(next.operationTypeId, context);
      next = { ...next, ...defaults, sourceLocationId: next.sourceLocationId ?? defaults.sourceLocationId, destinationLocationId: next.destinationLocationId ?? defaults.destinationLocationId };
    }
  } else {
    if (next.backorderOfId !== previous.backorderOfId) throw new ModelValidationError("El origen del backorder no puede modificarse.");
    if (next.operationTypeId !== previous.operationTypeId) {
      if (previous.state !== "draft" || next.state !== "draft") throw new ModelValidationError("Vuelve a Borrador para cambiar el tipo de operación.");
      const defaults = await typeDefaults(next.operationTypeId, context);
      next = { ...next, ...defaults, sourceLocationId: next.sourceLocationId ?? defaults.sourceLocationId, destinationLocationId: next.destinationLocationId ?? defaults.destinationLocationId };
    } else for (const field of copiedFields) if (next[field] !== previous[field]) throw new ModelValidationError("La empresa, almacén, clase y política se obtienen del tipo de operación y no se editan por separado.", { [field]: "Conserva el valor del documento." });

    if (previous.state === "scheduled" && planKey(previous) !== planKey(next)) throw new ModelValidationError("Vuelve a Borrador antes de cambiar productos, cantidades previstas o ubicaciones.");
    if (previous.state === "counting" && countIdentity(previous) !== countIdentity(next)) throw new ModelValidationError("Vuelve a Borrador para cambiar productos o ubicaciones e iniciar un conteo nuevo.");
    if (next.state !== previous.state || next.confirmedAt !== previous.confirmedAt) {
      const allowed = action === "programar" ? previous.state === "draft" && next.state === "scheduled" && !next.confirmedAt
        : action === "iniciarConteo" ? previous.type === "count" && previous.state === "draft" && next.state === "counting" && !next.confirmedAt
        : action === "volverABorrador" ? ["scheduled", "counting"].includes(previous.state) && next.state === "draft" && !next.confirmedAt
        : action === "cancelar" ? ["draft", "scheduled", "counting"].includes(previous.state) && next.state === "cancelled" && !next.confirmedAt
        : action === "confirmarApertura" ? previous.type === "opening" && previous.state === "draft" && next.state === "confirmed" && Boolean(next.confirmedAt)
        : action === "confirmarConteo" ? previous.type === "count" && previous.state === "counting" && next.state === "confirmed" && Boolean(next.confirmedAt)
        : action === "confirmarCuarentena" || action === "liberarCuarentena" ? previous.type === (action === "confirmarCuarentena" ? "quarantine" : "release") && previous.state === "draft" && next.state === "confirmed" && Boolean(next.confirmedAt)
        : action === "confirmarBaja" || action === "recuperarBaja" ? previous.type === (action === "confirmarBaja" ? "scrap" : "scrap_recovery") && previous.state === "draft" && next.state === "confirmed" && Boolean(next.confirmedAt)
        : confirmationActions.includes(action ?? "") ? !["opening", "count", "quarantine", "release", "scrap", "scrap_recovery"].includes(previous.type) && previous.state === "scheduled" && next.state === "confirmed" && Boolean(next.confirmedAt)
        : false;
      if (!allowed) throw new ModelValidationError("Usa las acciones autorizadas para cambiar el estado de la operación.");
    }
    if (previous.state === "scheduled" && next.scheduledDate !== previous.scheduledDate && action !== "reprogramar") throw new ModelValidationError("Usa Reprogramar para cambiar la fecha prevista.");
  }
  // A new/switched draft keeps products selected in the form; hidden execution
  // quantities come exclusively from the later physical count.
  if (previous?.type !== "count" && next.type === "count" && next.state === "draft") {
    next = { ...next, lineIds: next.lineIds.map(line => ({ ...line, plannedQuantity: "0", doneQuantity: "0" })) };
  }
  if ((next.countStartedAt ?? null) !== (previous?.countStartedAt ?? null)) {
    const starting = next.type === "count" && action === "iniciarConteo" && previous?.state === "draft" && next.state === "counting" && next.countStartedAt;
    const resetting = next.type === "count" && action === "volverABorrador" && previous?.state === "counting" && next.state === "draft" && !next.countStartedAt;
    if (!starting && !resetting) throw new ModelValidationError("El inicio del conteo se obtiene del servidor mediante Iniciar conteo.");
  }
  if (next.type === "count" && (next.state === "scheduled" || next.backorderOfId)) throw new ModelValidationError("Los conteos no se programan ni generan backorders.");
  if (next.type !== "count" && (next.state === "counting" || next.countStartedAt)) throw new ModelValidationError("El estado En conteo y su inicio sólo pertenecen a conteos físicos.");
  if (next.type === "opening" && (next.state === "scheduled" || next.backorderOfId || next.sourceLocationId)) throw new ModelValidationError("Las aperturas no tienen origen, programación ni backorders.");
  if ((isQuarantineOperation(next.type) || ["scrap", "scrap_recovery"].includes(next.type)) && (next.state === "scheduled" || next.backorderOfId || next.countStartedAt)) throw new ModelValidationError("Los ingresos y liberaciones de cuarentena se confirman desde Borrador sin programación ni pendientes.");
  if (next.type !== "receipt" && next.lineIds.some(line => line.destinationKind === "quarantine")) throw new ModelValidationError("La clasificación de recepción por línea sólo se usa en compras.");
  if (next.state === "draft") next = await routeOperation(next, context);
  return next as unknown as Record<string, unknown>;
}

export async function validateOperation(record: OperationData, context: Pick<ActionContext, "env" | "company">, active = false, executing = false, previous?: OperationData | null) {
  requireBranch(record, context);
  if (record.sourceLocationId && record.sourceLocationId === record.destinationLocationId) throw new ModelValidationError("Revisa las ubicaciones.", { destinationLocationId: "El destino debe ser distinto del origen." });
  if (record.id && record.backorderOfId === record.id) throw new ModelValidationError("La operación no puede ser su propio origen.");
  const operationType = await context.env.InventoryOperationtype.read(record.operationTypeId, ["active", "companyId"]);
  const warehouse = await context.env.InventoryWarehouse.read(record.warehouseId, ["active", "companyId"]);
  if (!operationType || operationType.companyId !== record.companyId || ((active || previous?.operationTypeId !== record.operationTypeId) && !operationType.active)) throw new ModelValidationError("El tipo de operación no está disponible en la sucursal.");
  if (!warehouse || warehouse.companyId !== record.companyId || ((active || previous?.warehouseId !== record.warehouseId) && !warehouse.active)) throw new ModelValidationError("El almacén no está disponible en la sucursal.");
  const opening = record.type === "opening";
  const count = record.type === "count";
  const disposal = record.type === "scrap" || record.type === "scrap_recovery";
  const controlled = isQuarantineOperation(record.type) || disposal;
  if (opening && (record.sourceLocationId || record.backorderOfId || record.state === "scheduled")) throw new ModelValidationError("Las aperturas no tienen origen, programación ni backorders.");
  const internalField = record.type === "receipt" || opening ? "destinationLocationId" : "sourceLocationId";
  for (const field of ["sourceLocationId", "destinationLocationId"] as const) {
    if (opening && field === "sourceLocationId") continue;
    const id = record[field];
    if (controlled && !disposal && !id && field === (record.type === "quarantine" ? "destinationLocationId" : "sourceLocationId")) continue; // Resolved only at confirmation, never while planning.
    if (!id) { if (active) throw new ModelValidationError("Completa las ubicaciones.", { [field]: "Obligatoria al programar o ejecutar." }); continue; }
    const location = await context.env.InventoryLocation.read(id, ["type", "companyId", "warehouseId", "active"]);
    const allowed = disposal ? (record.type === "scrap" ? field === "sourceLocationId" ? ["quarantine"] : ["adjustment"] : field === "sourceLocationId" ? ["adjustment"] : ["quarantine"]) : controlled ? (record.type === "quarantine" ? field === "sourceLocationId" ? ["internal", "receiving"] : ["quarantine"] : field === "sourceLocationId" ? ["quarantine"] : ["internal"]) : record.type === "transfer" ? field === "sourceLocationId" ? ["internal", "receiving"] : ["internal", "receiving", "quarantine"] : record.type === "receipt" && field === "destinationLocationId" ? ["internal", "receiving"] : record.type === "count" && field === "sourceLocationId" ? ["internal", "receiving"] : field === internalField ? ["internal"] : count ? ["adjustment"] : ["supplier", "customer"];
    if (!location || location.companyId !== record.companyId || !allowed.includes(location.type) || ((active || previous?.[field] !== id) && !location.active)) throw new ModelValidationError("Revisa las ubicaciones.", { [field]: "Selecciona una ubicación activa y compatible de la sucursal." });
    if ((disposal ? location.type === "quarantine" : field === internalField || controlled) && location.warehouseId !== record.warehouseId) throw new ModelValidationError("Revisa las ubicaciones.", { [field]: "Debe pertenecer al almacén del documento." });
    if (active && ((record.type === "receipt" && field === "sourceLocationId" && location.type !== "supplier") || (record.type === "delivery" && field === "destinationLocationId" && location.type !== "customer"))) throw new ModelValidationError("Las devoluciones requieren su flujo vinculado; esta versión ejecuta recepciones de compra, entregas y traslados internos.");
  }
  if (active && (record.type === "receipt" || record.type === "transfer")) {
    const routed = await routeOperation(record, context, true);
    if (routed.destinationLocationId !== record.destinationLocationId) throw new ModelValidationError("La entrada debe dirigirse a Recepción. Vuelve a Borrador y programa el documento para actualizar su destino.");
    if (record.type === "receipt" && record.lineIds.some(line => line.destinationKind === "quarantine")) throw new ModelValidationError("Toda compra entra en Recepción para revisión; vuelve a Borrador para actualizar sus líneas.");
    if (record.type === "transfer") {
      const source = record.sourceLocationId ? await context.env.InventoryLocation.read(record.sourceLocationId, ["type", "warehouseId"]) : null;
      const target = record.destinationLocationId ? await context.env.InventoryLocation.read(record.destinationLocationId, ["type", "warehouseId"]) : null;
      if (source?.type === "receiving" && (target?.warehouseId !== source.warehouseId || !["internal", "quarantine"].includes(target.type))) throw new ModelValidationError("Revisa lo recibido trasladándolo a una ubicación interna o Cuarentena del mismo almacén.");
      if (target?.type === "quarantine" && (source?.type !== "receiving" || source.warehouseId !== target.warehouseId || (executing && !record.quarantineReason?.trim()))) throw new ModelValidationError("Desde Recepción, indica un motivo para enviar a Cuarentena del mismo almacén.");
    }
  }
  if (record.type !== "scrap_recovery" && record.lineIds.some(line => line.recoveryOfMovementId)) throw new ModelValidationError("Sólo una recuperación vincula una baja original.");
  if (!active) return;
  if ((!opening && !count && !controlled && !record.scheduledDate) || !record.lineIds.length) throw new ModelValidationError("Indica al menos un producto y completa las fechas requeridas.", { scheduledDate: opening || count || controlled || record.scheduledDate ? "" : "Obligatoria al programar.", lineIds: record.lineIds.length ? "" : "Agrega al menos una línea." });
  if (executing && (controlled || (record.type === "receipt" && record.lineIds.some(line => line.destinationKind === "quarantine" && quantity(line.doneQuantity) > 0n))) && !record.quarantineReason?.trim()) throw new ModelValidationError("Indica el motivo del ingreso o liberación de cuarentena.", { quarantineReason: "Motivo obligatorio para la mercancía afectada." });
  if (opening && (!record.documentDate || !record.openingReason?.trim())) throw new ModelValidationError("Indica la fecha de corte y el motivo de apertura.", { documentDate: record.documentDate ? "" : "Indica el día de referencia de las existencias iniciales.", openingReason: record.openingReason?.trim() ? "" : "Explica el origen de los saldos iniciales." });
  if ((opening || count || disposal) && new Set(record.lineIds.map(line => line.productId)).size !== record.lineIds.length) throw new ModelValidationError("Incluye cada producto una sola vez por apertura o conteo y ubicación.", { lineIds: "Hay productos repetidos." });
  if (count && executing && (!record.documentDate || !record.countReason?.trim())) throw new ModelValidationError("Indica la fecha del conteo y el motivo del ajuste.", { documentDate: record.documentDate ? "" : "Indica el día del conteo.", countReason: record.countReason?.trim() ? "" : "Explica el conteo y sus diferencias." });
  const products = await context.env.ProductProduct.readMany([...new Set(record.lineIds.map(line => line.productId))], ["type", "active", "uomId"]);
  const productMap = new Map(products.map(product => [product.id, product]));
  const units = await context.env.ProductUom.readMany([...new Set(products.map(product => product.uomId))], ["active", "quantityStep"]);
  const unitMap = new Map(units.map(unit => [unit.id, unit]));
  let done = 0n;
  for (const [index, line] of record.lineIds.entries()) {
    const product = productMap.get(line.productId), unit = product ? unitMap.get(product.uomId) : undefined;
    if (!product?.active || product.type !== "goods" || !unit?.active || product.uomId !== line.uomId) throw new ModelValidationError("Revisa los productos y sus unidades.", { [`lineIds.${index}.productId`]: "Selecciona un producto físico activo con su UdM vigente." });
    const planned = quantity(line.plannedQuantity), actual = quantity(line.doneQuantity);
    if (count) {
      if (record.state === "counting" && (!record.countStartedAt || line.baseQuantity == null || line.baseStockVersion == null)) throw new ModelValidationError("Inicia un conteo nuevo para capturar su base de existencias.");
      if (line.baseQuantity != null) assertStep(line.baseQuantity, unit.quantityStep, `lineIds.${index}.baseQuantity`);
      if (line.countedQuantity != null) assertStep(line.countedQuantity, unit.quantityStep, `lineIds.${index}.countedQuantity`);
      if (executing && (line.countedQuantity == null || line.baseQuantity == null || line.baseStockVersion == null)) throw new ModelValidationError("Captura la cantidad contada de todos los productos; cero debe indicarse explícitamente.", { [`lineIds.${index}.countedQuantity`]: "Cantidad contada obligatoria." });
      continue;
    }
    if (planned <= 0n || actual < 0n || actual > planned) throw new ModelValidationError("Revisa las cantidades.", { [`lineIds.${index}.plannedQuantity`]: "La prevista debe ser positiva y la ejecutada no puede superarla." });
    assertStep(line.plannedQuantity, unit.quantityStep, `lineIds.${index}.plannedQuantity`);
    assertStep(line.doneQuantity, unit.quantityStep, `lineIds.${index}.doneQuantity`);
    done += actual;
    if (executing && (opening || controlled) && actual !== planned) throw new ModelValidationError("Esta clase se confirma completa con la cantidad prevista; prepara otro documento para cantidades adicionales.");
    if (executing && actual > 0n && (record.type === "receipt" || opening) && (line.inputUnitCost === null || quantity(line.inputUnitCost) < 0n || (quantity(line.inputUnitCost) === 0n && !line.costReason?.trim()))) throw new ModelValidationError("Captura el costo de entrada; si es cero, indica el motivo.", { [`lineIds.${index}.inputUnitCost`]: "Costo explícito obligatorio; cero requiere motivo." });
  }
  if (executing && !count && done === 0n) throw new ModelValidationError("Captura alguna cantidad a ejecutar; no se confirman operaciones vacías.");
}
