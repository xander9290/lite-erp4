import "server-only";
import { ModelValidationError, type ModelContext, type ActionContext } from "@/lib/orm";
import { AccessError } from "@/lib/auth/policy";
import { assignSequences } from "@/lib/orm/sequence.server";
import { inventoryFolioPrefix } from "./folios";
import { recordActivity } from "@/lib/orm/activity.server";
import { nestedWrite } from "@/lib/orm/environment";
import { quantity, decimal, assertStep, divide, MILLION } from "./arithmetic";
import { adjustStock, lockValuations, saveValuations, type LockedCost } from "./ledger";
import { resolutionCounters, transitRemainders } from "./transit-values";
import { receivingLocation, receivingOperationType, receivingRequired } from "./receiving";

export type Line = { id?: string; revision?: string; productId: string; uomId: string; plannedQuantity: string; sendQuantity: string; sentQuantity: string; receivedQuantity: string; cancelledQuantity: string } & Partial<Record<typeof resolutionCounters[number], string>>;
export type Transfer = {
  requestId?: string | null; id?: string; revision?: string; name: string; state: "draft" | "scheduled" | "transit" | "completed" | "cancelled";
  companyId: string; matrixId: string; originName: string | null; operationTypeKey: string;
  warehouseKey: string | null; sourceLocationKey: string; sourceName: string | null;
  destinationWarehouseKey: string; destinationCompanyId: string | null; destinationName: string | null;
  scheduledDate: string | null; arrivalDate: string | null; reference: string | null;
  backorderPolicy: "ask" | "always" | "never"; backorderKey: string | null; lineIds: Line[];
};
const transfer = (input: unknown) => input as Transfer;
function fail(message: string): never { throw new ModelValidationError(message); }
const origin = (record: Transfer, context: Pick<ModelContext, "company">) => {
  if (!context.company || record.companyId !== context.company.id || record.matrixId !== context.company.parentId) fail("Sólo la sucursal de origen puede preparar o enviar este traslado.");
};
const identity = (record: Transfer) => JSON.stringify([record.companyId, record.matrixId, record.operationTypeKey, record.warehouseKey, record.sourceLocationKey, record.destinationWarehouseKey, record.destinationCompanyId, record.backorderPolicy, record.backorderKey, record.lineIds.map(line => [line.id, line.productId, line.uomId, line.plannedQuantity])]);
const facts = (record: Transfer) => JSON.stringify(record.lineIds.map(line => [line.id, line.sentQuantity, line.receivedQuantity, line.cancelledQuantity, ...resolutionCounters.map(field => line[field] ?? "0")]));

async function references(record: Transfer, context: Pick<ModelContext, "tx" | "company" | "env">, active: boolean) {
  const [type, source, target] = await Promise.all([
    context.tx.inventoryOperationtype.findUnique({ where: { id: record.operationTypeKey }, include: { warehouse: true } }),
    context.tx.inventoryLocation.findUnique({ where: { id: record.sourceLocationKey } }),
    context.tx.inventoryWarehouse.findUnique({ where: { id: record.destinationWarehouseKey }, include: { company: true } }),
  ]);
  if (!type || type.companyId !== record.companyId || type.type !== "transfer" || !source || source.companyId !== record.companyId || source.warehouseId !== type.warehouseId || source.type !== "internal") fail("Selecciona un tipo de traslado y una ubicación interna de su almacén en origen.");
  if (!target || target.companyId === record.companyId || target.company.parentId !== record.matrixId) fail("El almacén receptor debe pertenecer a otra sucursal de la misma matriz.");
  if (active && (!type.active || !type.warehouse.active || !source.active || !target.active || !target.company.active)) fail("Las sucursales, almacenes, tipo y ubicaciones deben estar activos.");
  if (active && !await context.tx.inventoryLocation.findFirst({ where: { warehouseId: target.id, companyId: target.companyId, type: "receiving", active: true }, select: { id: true } })) fail(receivingRequired);
  const sourceCompany = await context.tx.companyCompany.findUniqueOrThrow({ where: { id: record.companyId } });
  if (sourceCompany.parentId !== record.matrixId || (active && !sourceCompany.active)) fail("La sucursal de origen cambió o está inactiva.");
  return { type, source, target, sourceCompany };
}

async function validateLines(record: Transfer, context: Pick<ModelContext, "env">) {
  if (!record.lineIds.length || record.lineIds.length > 50 || new Set(record.lineIds.map(line => line.productId)).size !== record.lineIds.length) fail("Incluye entre uno y 50 productos únicos.");
  const products = await context.env.ProductProduct.readMany(record.lineIds.map(line => line.productId), ["type", "active", "uomId"]);
  const units = await context.env.ProductUom.readMany([...new Set(products.map(product => product.uomId))], ["active", "quantityStep"]);
  for (const line of record.lineIds) {
    const product = products.find(product => product.id === line.productId), unit = units.find(unit => unit.id === line.uomId);
    if (!product?.active || product.type !== "goods" || product.uomId !== line.uomId || !unit?.active) fail("Selecciona productos físicos y unidades activos y vigentes.");
    if (quantity(line.plannedQuantity) <= 0n || quantity(line.sendQuantity) > quantity(line.plannedQuantity)) fail("La cantidad prevista debe ser positiva y la cantidad a enviar no puede superarla.");
    assertStep(line.plannedQuantity, unit.quantityStep);
    assertStep(line.sendQuantity, unit.quantityStep);
  }
}

export async function prepareTransfer(input: Record<string, unknown>, context: ModelContext) {
  let next = transfer(input);
  const previous = context.previous ? transfer(context.previous) : null;
  if (!context.company?.parentId) fail("Selecciona una sucursal con matriz.");
  if (!previous) {
    const backorder = context.action === "enviar" && next.backorderKey && next.state === "scheduled";
    if (!backorder && (next.state !== "draft" || next.backorderKey)) fail("Los traslados nuevos comienzan en Borrador.");
    if (next.lineIds.some(line => [line.sentQuantity, line.receivedQuantity, line.cancelledQuantity, ...resolutionCounters.map(field => line[field] ?? "0")].some(value => quantity(value) !== 0n))) fail("No se pueden capturar hechos ejecutados.");
    next = { ...next, companyId: context.company.id, matrixId: context.company.parentId };
  } else {
    if (previous.companyId !== next.companyId || previous.matrixId !== next.matrixId || previous.backorderKey !== next.backorderKey) fail("Conserva la identidad del traslado.");
    const action = context.action;
    if (["recibir", "recibirLlegada", "recibirTodo"].includes(action ?? "")) {
      if (context.company.id !== previous.destinationCompanyId || previous.state !== "transit" || !["transit", "completed"].includes(next.state)) fail("Sólo destino recibe mercancía enviada y pendiente.");
      if (identity(next) !== identity(previous) || next.lineIds.some((line, index) => line.sendQuantity !== previous.lineIds[index]?.sendQuantity || line.sentQuantity !== previous.lineIds[index]?.sentQuantity || line.cancelledQuantity !== previous.lineIds[index]?.cancelledQuantity || resolutionCounters.some(field => line[field] !== previous.lineIds[index]?.[field]))) fail("La recepción no modifica la planificación ni el envío.");
      return input;
    }
    origin(previous, context);
    if (["transit", "completed", "cancelled"].includes(previous.state)) fail("El envío ejecutado o cancelado es inmutable; recibe su remanente desde destino.");
    if (previous.state !== "draft" && identity(next) !== identity(previous)) fail("Vuelve a Borrador para cambiar la planificación.");
    if (facts(next) !== facts(previous) && !["enviar", "cancelar"].includes(action ?? "")) fail("Sólo las acciones autorizadas cambian las cantidades ejecutadas.");
    const allowed = next.state === previous.state ||
      (action === "programar" && previous.state === "draft" && next.state === "scheduled") ||
      (action === "volverABorrador" && previous.state === "scheduled" && next.state === "draft") ||
      (action === "cancelar" && next.state === "cancelled") ||
      (action === "enviar" && previous.state === "scheduled" && next.state === "transit");
    if (!allowed) fail("Usa las acciones autorizadas para cambiar el estado.");
    if (previous.state === "scheduled" && (next.scheduledDate !== previous.scheduledDate || next.arrivalDate !== previous.arrivalDate)) fail("Vuelve a Borrador para reprogramar las fechas.");
  }
  origin(next, context);
  const refs = await references(next, context, ["scheduled", "transit"].includes(next.state));
  const inheritedPolicy = next.backorderPolicy;
  // Re-snapshot only when planning. After publication the destination identity is frozen.
  next = { ...next, warehouseKey: refs.type.warehouseId, destinationCompanyId: refs.target.companyId, backorderPolicy: refs.type.backorderPolicy,
    originName: `${refs.sourceCompany.name} · ${refs.type.warehouse.name}`, sourceName: refs.source.name, destinationName: `${refs.target.company.name} · ${refs.target.name}` };
  if (previous && previous.operationTypeKey === next.operationTypeKey) next.backorderPolicy = previous.backorderPolicy;
  if (!previous && next.backorderKey && context.action === "enviar") next.backorderPolicy = inheritedPolicy;
  if (next.state === "scheduled") {
    if (!next.scheduledDate || !next.arrivalDate || new Date(next.arrivalDate) < new Date(next.scheduledDate)) fail("Indica envío y llegada previstos; la llegada no puede ser anterior al envío.");
    await validateLines(next, context);
  }
  return next as unknown as Record<string, unknown>;
}

export async function planTransfer(input: unknown, context: ActionContext) {
  const record = transfer(input); origin(record, context);
  if (record.state !== "draft") fail("Sólo se programa un Borrador.");
  await references(record, context, true); await validateLines(record, context);
  return { state: "scheduled", lineIds: record.lineIds.map(line => ({ ...line, incomingQuantity: line.plannedQuantity })) };
}
export async function resetTransfer(input: unknown, context: ActionContext) {
  const record = transfer(input); origin(record, context);
  if (record.state !== "scheduled") fail("Sólo vuelve a Borrador una demanda todavía no enviada.");
  return { state: "draft", lineIds: record.lineIds.map(line => ({ ...line, sendQuantity: "0", incomingQuantity: "0" })) };
}
export async function cancelTransfer(input: unknown, context: ActionContext) {
  const record = transfer(input); origin(record, context);
  if (!["draft", "scheduled"].includes(record.state)) fail("No se cancela mercancía enviada: debe recibirse o resolverse por su flujo específico.");
  return { state: "cancelled", lineIds: record.lineIds.map(line => ({ ...line, cancelledQuantity: line.plannedQuantity })) };
}

/** Warehouse-level incoming is a projection of coordinators, not a second physical balance.
 * Only source outgoing is posted to Stock: no destination location exists until reception.
 */
export async function transferForecast(input: Record<string, unknown>, context: ModelContext) {
  const next = transfer(input), previous = context.previous ? transfer(context.previous) : null;
  const key = (row: Transfer) => JSON.stringify([row.state === "scheduled", row.companyId, row.sourceLocationKey, row.lineIds.map(line => [line.productId, line.plannedQuantity])]);
  if (previous && key(previous) === key(next)) return;
  const plans = (row: Transfer, sign: bigint) => row.state === "scheduled" ? row.lineIds.map(line => ({ productId: line.productId, locationId: row.sourceLocationKey, outgoing: quantity(line.plannedQuantity) * sign })) : [];
  if (["recibir", "recibirLlegada", "recibirTodo"].includes(context.action ?? "")) return;
  const changes = [...(previous ? plans(previous, -1n) : []), ...plans(next, 1n)];
  if (changes.length) await adjustStock(context, next.companyId, changes);
}

export async function lockTransfer(record: Transfer, context: ActionContext) {
  if (!record.id) fail("Guarda el traslado antes de ejecutarlo.");
  const snapshot = await context.tx.inventoryBranchtransfer.findUniqueOrThrow({ where: { id: record.id } });
  const current = await context.tx.inventoryBranchtransfer.update({ where: { id: record.id }, data: { updatedAt: snapshot.updatedAt } });
  // The framework checked the revision before this lock; Serializable rejects a concurrent writer.
  if (current.state !== record.state || current.companyId !== record.companyId || current.destinationCompanyId !== record.destinationCompanyId) fail("El traslado cambió; recarga antes de continuar.");
}

export async function localType(context: ActionContext, id: string, warehouseId: string) {
  const row = await context.env.InventoryOperationtype.read(id, ["active", "companyId", "warehouseId", "type"]);
  const warehouse = await context.env.InventoryWarehouse.read(warehouseId, ["active", "companyId"]);
  if (!row?.active || row.type !== "transfer" || row.companyId !== context.company?.id || row.warehouseId !== warehouseId || !warehouse?.active || warehouse.companyId !== context.company.id) fail("Selecciona un tipo de traslado local activo del almacén de esta etapa.");
}

export async function transferOperation(record: Transfer, stage: "send" | "receive" | "return" | "loss" | "recovery", lines: { line: Line; amount: bigint }[], locationId: string, typeId: string, transit: { id: string; name: string }, costs: Map<string, LockedCost>, context: ActionContext, resolution?: { id?: string; scheduledDate?: string | null; unitCost?: bigint; value?: bigint; reason?: string | null; quarantineReason?: string }) {
  const { authorizeModel, readActorElementPolicies } = await import("@/lib/access/engine");
  const company = context.company!;
  await authorizeModel(context.tx, context.actor, "inventory.operation", "create");
  await authorizeModel(context.tx, context.actor, "inventory.operation", "write");
  await authorizeModel(context.tx, context.actor, "inventory.operationline", "create");
  await authorizeModel(context.tx, context.actor, "inventory.operationline", "write");
  const policies = await readActorElementPolicies(context.tx, context.actor);
  if (Object.values(policies.fieldAccess["inventory.operation"] ?? {}).some(field => field.noRead || field.noWrite) || Object.values(policies.fieldAccess["inventory.operationline"] ?? {}).some(field => field.noRead || field.noWrite)) throw new AccessError("DENIED");
  const { getModuleModel } = await import("@/lib/modules/registry");
  const contract = getModuleModel("inventory.operation")!.entry.contract;
  const folioWarehouseId = stage === "receive" ? record.destinationWarehouseKey : record.warehouseKey!;
  const sequence = await assignSequences(context.tx, "InventoryOperation", contract.metadata, { name: "" }, null, new Date(), await inventoryFolioPrefix(folioWarehouseId, context));
  const now = new Date(), sending = stage === "send", towardTransit = sending || stage === "recovery";
  const type = stage === "loss" || stage === "recovery" ? stage : "transfer";
  const scheduledDate = type === "transfer" ? resolution?.scheduledDate ?? (sending ? record.scheduledDate : record.arrivalDate) : null;
  const local = await context.tx.inventoryLocation.findUniqueOrThrow({ where: { id: locationId } });
  const doc = await context.tx.inventoryOperation.create({ data: {
    name: String(sequence.values.name), state: "confirmed", companyId: company.id,
    warehouseId: stage === "receive" ? record.destinationWarehouseKey : record.warehouseKey!,
    operationTypeId: typeId, type, backorderPolicy: sending ? record.backorderPolicy : "never",
    // The remote endpoint is represented by a safe snapshot in local documents.
    sourceLocationId: stage === "receive" ? null : towardTransit ? locationId : transit.id, destinationLocationId: towardTransit ? transit.id : locationId,
    scheduledDate: scheduledDate ? new Date(scheduledDate) : null, confirmedAt: now,
    reference: record.reference, branchTransferKey: record.id, branchTransferName: record.name, transferStage: stage,
    remoteLocationName: transit.name, transitResolutionId: resolution?.id, countReason: resolution?.reason, quarantineReason: resolution?.quarantineReason, createBy: context.actor.id,
  } });
  for (const { line, amount } of lines) {
    const ownLine = await context.tx.inventoryOperationline.create({ data: { operationId: doc.id, branchTransferLineKey: line.id, productId: line.productId, uomId: line.uomId, plannedQuantity: decimal(amount, 6, 24), doneQuantity: decimal(amount, 6, 24), destinationKind: stage === "receive" && local.type === "quarantine" ? "quarantine" : "internal", createBy: context.actor.id } });
    const cost = costs.get(line.productId)!;
    if (++cost.posting > 2147483647) fail("Se agotó el contador de valoración.");
    await context.tx.inventoryMovement.create({ data: {
      operationId: doc.id, lineId: ownLine.id, productId: line.productId, uomId: line.uomId,
      companyId: company.id, sourceLocationId: towardTransit ? locationId : transit.id, destinationLocationId: towardTransit ? transit.id : locationId,
      sourceName: towardTransit ? local.name : transit.name, destinationName: towardTransit ? transit.name : local.name,
      type, quantity: decimal(amount, 6, 24), unitCost: decimal(resolution?.unitCost ?? cost.state.average, 12), value: decimal(resolution?.value ?? divide(amount * cost.state.average, MILLION), 12),
      valuationId: cost.id, posting: cost.posting, confirmedAt: now, branchTransferKey: record.id, createBy: context.actor.id,
    } });
  }
  await recordActivity(context.tx, "InventoryOperation", context.actor.id, contract.metadata, null, { id: doc.id });
  return doc;
}

export async function sendTransfer(input: unknown, decision: "create" | "cancel", context: ActionContext) {
  const record = transfer(input); origin(record, context);
  if (record.state !== "scheduled") fail("Sólo se envía un traslado Programado.");
  const refs = await references(record, context, true); await validateLines(record, context);
  const positive = record.lineIds.filter(line => quantity(line.sendQuantity) > 0n);
  if (!positive.length) fail("Captura alguna cantidad a enviar.");
  const partial = record.lineIds.some(line => quantity(line.sendQuantity) < quantity(line.plannedQuantity));
  const pending = record.backorderPolicy === "always" || (record.backorderPolicy === "ask" && decision === "create");
  if (partial && record.backorderPolicy === "never" && decision !== "cancel") fail("Confirma explícitamente la cancelación de demanda no enviada.");
  const costs = await lockValuations(context, record.matrixId, record.lineIds.map(line => line.productId));
  await lockTransfer(record, context);
  await localType(context, record.operationTypeKey, refs.type.warehouseId);
  let transit = await context.tx.inventoryLocation.findFirst({ where: { companyId: record.companyId, type: "transit" } });
  if (transit && !transit.active) fail("Reactiva la ubicación de tránsito existente; no se creará otra.");
  if (!transit) {
    // env enforces the existing Location create permission; failure rolls back the shipment.
    const created = await context.env.InventoryLocation.create({ name: `Tránsito · ${refs.sourceCompany.code}`, type: "transit", companyId: record.companyId, warehouseId: null, active: true });
    transit = await context.tx.inventoryLocation.findUniqueOrThrow({ where: { id: created.id } });
  }
  const deltas = positive.flatMap(line => [{ productId: line.productId, locationId: record.sourceLocationKey, quantity: -quantity(line.sendQuantity) }, { productId: line.productId, locationId: transit!.id, quantity: quantity(line.sendQuantity) }]);
  await adjustStock(context, record.companyId, deltas);
  await transferOperation(record, "send", positive.map(line => ({ line, amount: quantity(line.sendQuantity) })), record.sourceLocationKey, record.operationTypeKey, transit, costs, context);
  await saveValuations(context, costs); // posting advances; quantity/value/average stay identical.
  if (partial && pending) {
    const { modelService } = await import("@/lib/modules/registry");
    const { id, revision, name, lineIds, ...header } = record; void revision; void name;
    await nestedWrite(context.tx, "InventoryBranchtransfer", () => modelService("inventory.branchtransfer").transaction.persist(context.tx, context.actor, {
      ...header, name: "", state: "scheduled", backorderKey: id,
      lineIds: lineIds.filter(line => quantity(line.plannedQuantity) > quantity(line.sendQuantity)).map(line => ({ productId: line.productId, uomId: line.uomId, plannedQuantity: decimal(quantity(line.plannedQuantity) - quantity(line.sendQuantity), 6, 24), sendQuantity: "0", sentQuantity: "0", receivedQuantity: "0", cancelledQuantity: "0", incomingQuantity: "0", transitQuantity: "0", returnQuantity: "0", ...Object.fromEntries(resolutionCounters.map(field => [field, "0"])) })),
    }, "Pendiente de envío entre sucursales", { system: true, action: "enviar" }));
  }
  return { state: "transit", lineIds: record.lineIds.map(line => ({ ...line, sentQuantity: line.sendQuantity, cancelledQuantity: decimal(quantity(line.plannedQuantity) - quantity(line.sendQuantity), 6, 24) })) };
}

/** Only this action can consume foreign transit. No actor/company impersonation or CRUD bypass.
 * The query is restricted to this recipient, this matrix, this coordinator and this product.
 */
async function consumeTransit(record: Transfer, line: Line, amount: bigint, context: ActionContext) {
  if (record.destinationCompanyId !== context.company?.id || record.matrixId !== context.company.parentId) fail("No eres destinatario de este traslado.");
  const transit = await context.tx.inventoryLocation.findFirst({ where: { companyId: record.companyId, type: "transit", active: true } });
  if (!transit) fail("El tránsito de origen no está disponible.");
  const current = await context.tx.inventoryStock.findUnique({ where: { locationId_productId: { locationId: transit.id, productId: line.productId } } });
  if (!current || current.companyId !== record.companyId || quantity(current.quantity.toFixed()) < amount || current.physicalVersion === 2147483647) fail("El saldo en tránsito cambió o no es suficiente.");
  // A nonempty update obtains the row lock; Serializable rejects races with ordinary postings.
  const next = quantity(current.quantity.toFixed()) - amount;
  await context.tx.inventoryStock.update({ where: { id: current.id, physicalVersion: current.physicalVersion }, data: {
    quantity: decimal(next, 6, 24), forecast: decimal(next + quantity(current.incoming.toFixed()) - quantity(current.outgoing.toFixed()), 6, 24), physicalVersion: { increment: 1 },
  } });
  return transit;
}

export type ReceiptItem = { productId: string; quantity: string };

/** Individual and batch receipts share the same checks, locks and single local document. */
export function receiveTransfer(input: unknown, params: ReceiptItem, context: ActionContext) {
  return receiveTransferLines(input, [params], context);
}

export async function receiveTransferLines(input: unknown, items: readonly ReceiptItem[], context: ActionContext) {
  const record = transfer(input);
  if (!context.company || context.company.id !== record.destinationCompanyId || context.company.parentId !== record.matrixId || record.state !== "transit") fail("Sólo la sucursal receptora recibe un traslado enviado.");
  await references(record, context, true); await validateLines(record, context);
  if (!items.length || items.length > 50 || new Set(items.map(item => item.productId)).size !== items.length) fail("Incluye entre uno y 50 productos únicos en la recepción.");
  const units = await context.env.ProductUom.readMany([...new Set(record.lineIds.map(line => line.uomId))], ["quantityStep"]);
  const positive: { line: Line; amount: bigint }[] = [];
  for (const item of items) {
    const line = record.lineIds.find(line => line.productId === item.productId), amount = quantity(item.quantity);
    if (!line || amount < 0n || amount > transitRemainders(line).receivable) fail("La cantidad supera el remanente enviado y recibible de este producto y traslado.");
    const unit = units.find(unit => unit.id === line.uomId);
    if (!unit) fail("La unidad no está disponible.");
    assertStep(item.quantity, unit.quantityStep);
    if (amount > 0n) positive.push({ line, amount });
  }
  if (!positive.length) fail("Captura al menos una cantidad recibida mayor que cero.");
  const location = await receivingLocation(record.destinationWarehouseKey, context);
  const costs = await lockValuations(context, record.matrixId, positive.map(({ line }) => line.productId));
  await lockTransfer(record, context);
  const operationTypeId = await receivingOperationType(location!, context);
  // Stable product order matches valuation locks; a failed line rolls back the entire arrival.
  positive.sort((a, b) => a.line.productId.localeCompare(b.line.productId));
  let transit: { id: string; name: string } | undefined;
  for (const { line, amount } of positive) transit = await consumeTransit(record, line, amount, context);
  await adjustStock(context, context.company.id, positive.map(({ line, amount }) => ({ productId: line.productId, locationId: location!.id, quantity: amount })));
  await transferOperation(record, "receive", positive, location!.id, operationTypeId, transit!, costs, context);
  await saveValuations(context, costs);
  const amounts = new Map(positive.map(({ line, amount }) => [line.productId, amount]));
  const lineIds = record.lineIds.map(row => amounts.has(row.productId) ? { ...row, receivedQuantity: decimal(quantity(row.receivedQuantity) + amounts.get(row.productId)!, 6, 24) } : row);
  return { state: lineIds.every(row => transitRemainders(row).physical === 0n) ? "completed" : "transit", lineIds };
}
