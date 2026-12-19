import "server-only";
import { receivingLocation, receivingOperationType } from "./receiving";
import { ModelValidationError, type ActionContext, type ModelContext } from "@/lib/orm";
import type { Prisma } from "@/generated/prisma/client";
import type { FieldMetadata } from "@/lib/orm/fields";
import { AccessError } from "@/lib/auth/policy";
import { recordActivity } from "@/lib/orm/activity.server";
import { assertStep, decimal, deliver, quantity, units } from "./arithmetic";
import { adjustStock, lockValuations, saveValuations } from "./ledger";
import { localType, lockTransfer, transferOperation, type Transfer, type Line } from "./branch-transfers";
import { recoveredCost, resolutionCounters, transitProjection, transitRemainders } from "./transit-values";

type Context = Pick<ModelContext, "tx" | "actor" | "company" | "env">;
type Kind = "loss" | "recovery" | "rejection";
type Resolution = {
  id?: string; name: string; type: Kind; state: "draft" | "scheduled" | "confirmed" | "cancelled";
  transferId: string; productId: string; uomId: string; quantity: string; bucket: "receive" | "return";
  lossId: string | null; returnId: string | null; reason: string | null; scheduledDate: string | null; confirmedAt: string | null;
  returnedQuantity: string; recoveredQuantity: string; pendingQuantity: string;
  companyId: string; destinationCompanyId: string; matrixId: string; ownerCompanyId: string;
};
const resolution = (value: unknown) => value as Resolution;
function fail(message: string): never { throw new ModelValidationError(message); }
function source(record: Resolution, context: Context) {
  if (record.companyId !== context.company?.id || record.matrixId !== context.company.parentId) fail("Sólo origen administra el tránsito y recibe sus retornos.");
}

async function loadTransfer(id: string, context: Context): Promise<Transfer> {
  const visible = await context.env.InventoryBranchtransfer.read(id, ["state", "companyId", "matrixId", "destinationCompanyId"]);
  if (!visible || !["transit", "completed"].includes(visible.state) || !context.company?.parentId || visible.matrixId !== context.company.parentId || ![visible.companyId, visible.destinationCompanyId].includes(context.company.id)) fail("Selecciona un traslado enviado de esta sucursal participante.");
  const row = await context.tx.inventoryBranchtransfer.findUniqueOrThrow({ where: { id }, include: { inventoryBranchtransferlineTransferIdRecords: true } });
  // Only the authorized coordinator is loaded; no foreign catalogue or balance is projected.
  return { ...row, revision: row.updatedAt.toISOString(), scheduledDate: row.scheduledDate?.toISOString() ?? null, arrivalDate: row.arrivalDate?.toISOString() ?? null,
    lineIds: row.inventoryBranchtransferlineTransferIdRecords.map(line => ({ ...line, revision: line.updatedAt.toISOString(), plannedQuantity: line.plannedQuantity.toFixed(6), sendQuantity: line.sendQuantity.toFixed(6), sentQuantity: line.sentQuantity.toFixed(6), receivedQuantity: line.receivedQuantity.toFixed(6), cancelledQuantity: line.cancelledQuantity.toFixed(6), ...Object.fromEntries(resolutionCounters.map(field => [field, line[field].toFixed(6)])) as Record<typeof resolutionCounters[number], string> })),
  };
}

async function linked(id: string, context: Context) {
  const row = await context.env.InventoryTransitresolution.read(id, ["type", "state", "transferId", "productId", "uomId", "bucket", "lossId", "returnId", "quantity", "returnedQuantity", "recoveredQuantity", "pendingQuantity", "companyId"]);
  if (!row) fail("El documento vinculado no está disponible.");
  return row;
}

export async function prepareResolution(values: Record<string, unknown>, context: ModelContext) {
  let next = resolution(values);
  const previous = context.previous ? resolution(context.previous) : null;
  const transfer = await loadTransfer(next.transferId, context);
  const owner = next.type === "rejection" ? transfer.destinationCompanyId! : transfer.companyId;
  const copied = { companyId: transfer.companyId, destinationCompanyId: transfer.destinationCompanyId!, matrixId: transfer.matrixId, ownerCompanyId: owner };
  if (previous && Object.entries(copied).some(([key, value]) => previous[key as keyof Resolution] !== value)) fail("Conserva la identidad y los participantes del documento.");
  next = { ...next, ...copied };
  const identity = ["type", "transferId", "productId", "uomId", "quantity", "bucket", "lossId", "returnId", "reason"] as const;
  if (previous && previous.state !== "draft") {
    if (identity.some(field => next[field] !== previous[field]) || next.confirmedAt !== previous.confirmedAt || next.recoveredQuantity !== previous.recoveredQuantity) fail("Los hechos confirmados son inmutables; registra una nueva resolución.");
    source(next, context);
    if (next.type !== "rejection" || previous.state !== "scheduled") fail("El documento está cerrado.");
    if (context.action === "reprogramar") {
      if (next.state !== previous.state || next.returnedQuantity !== previous.returnedQuantity || next.pendingQuantity !== previous.pendingQuantity || !next.scheduledDate) fail("Reprogramar sólo cambia la fecha prevista.");
    } else if (context.action === "recibirRetorno") {
      if (!["scheduled", "confirmed"].includes(next.state) || next.scheduledDate !== previous.scheduledDate) fail("La recepción sólo aplica al retorno pendiente.");
    } else fail("Usa las acciones autorizadas del retorno.");
    return next as unknown as Record<string, unknown>;
  }
  if (owner !== context.company?.id) fail("Origen prepara bajas y recuperaciones; destino prepara el rechazo.");
  const line = transfer.lineIds.find(line => line.productId === next.productId);
  if (!line || line.uomId !== next.uomId) fail("El producto y su unidad deben pertenecer al traslado.");
  const unit = await context.env.ProductUom.read(next.uomId, ["quantityStep"]);
  if (!unit) fail("La unidad no está disponible.");
  assertStep(next.quantity, unit.quantityStep, "quantity");
  if (next.type === "recovery") {
    if (!next.lossId || next.lossId === context.id) fail("Selecciona la baja original.");
    const loss = await linked(next.lossId, context);
    if (loss.type !== "loss" || loss.state !== "confirmed" || loss.transferId !== next.transferId || loss.productId !== next.productId || loss.uomId !== next.uomId || loss.bucket !== next.bucket || loss.returnId !== next.returnId) fail("La recuperación debe conservar producto, traslado y destino de la baja confirmada.");
  } else if (next.lossId) fail("Sólo una recuperación vincula una baja original.");
  if (next.bucket === "return") {
    if (next.type === "rejection" || !next.returnId || next.returnId === context.id) fail("Selecciona el rechazo cuyo retorno se afecta.");
    const returning = await linked(next.returnId, context);
    if (returning.type !== "rejection" || !["scheduled", "confirmed"].includes(returning.state) || returning.transferId !== next.transferId || returning.productId !== next.productId || returning.uomId !== next.uomId) fail("El retorno debe corresponder al mismo traslado y producto.");
  } else if (next.returnId) fail("La mercancía recibible no pertenece a un retorno.");
  const action = context.action;
  const confirming = previous?.state === "draft" && ((action === "confirmarBaja" && next.type === "loss") || (action === "confirmarRecuperacion" && next.type === "recovery") || (action === "rechazar" && next.type === "rejection"));
  const cancelling = previous?.state === "draft" && action === "cancelar" && next.state === "cancelled";
  if (confirming) {
    if (next.state !== (next.type === "rejection" ? "scheduled" : "confirmed") || !next.confirmedAt || quantity(next.quantity) <= 0n || !next.reason?.trim()) fail("Confirma una cantidad positiva con motivo.");
  } else if ((!cancelling && next.state !== "draft") || next.confirmedAt || quantity(next.returnedQuantity) || quantity(next.recoveredQuantity) || quantity(next.pendingQuantity)) fail("Los nuevos documentos comienzan en Borrador, sin ejecución.");
  if (next.type === "rejection" && confirming && !next.scheduledDate) fail("Indica la fecha estimada propia de regreso.");
  if (next.type !== "rejection" && next.scheduledDate) fail("La fecha de regreso sólo corresponde a rechazos.");
  return next as unknown as Record<string, unknown>;
}

async function authorizeCoordinator(record: Transfer, line: Line, context: Context) {
  const { authorizeModel, readActorElementPolicies } = await import("@/lib/access/engine");
  const scope = await authorizeModel(context.tx, context.actor, "inventory.branchtransfer", "write");
  const lineScope = await authorizeModel(context.tx, context.actor, "inventory.branchtransferline", "write");
  if (!await context.tx.inventoryBranchtransfer.findFirst({ where: { AND: [{ id: record.id }, (scope ?? {}) as Prisma.InventoryBranchtransferWhereInput] }, select: { id: true } }) ||
      !await context.tx.inventoryBranchtransferline.findFirst({ where: { AND: [{ id: line.id }, (lineScope ?? {}) as Prisma.InventoryBranchtransferlineWhereInput] }, select: { id: true } })) throw new AccessError("DENIED");
  const policies = await readActorElementPolicies(context.tx, context.actor);
  for (const model of ["inventory.branchtransfer", "inventory.branchtransferline", "inventory.transitresolution"]) {
    if (Object.values(policies.fieldAccess[model] ?? {}).some(field => field.noRead || field.noWrite)) throw new AccessError("DENIED");
  }
}

async function history(model: "branchtransfer" | "branchtransferline" | "transitresolution", before: Record<string, unknown>, after: Record<string, unknown>, context: Context, label: string) {
  const { getModuleModel } = await import("@/lib/modules/registry");
  const entry = getModuleModel(`inventory.${model}`)!.entry;
  const canonical = (record: Record<string, unknown>) => Object.fromEntries(Object.entries(record).map(([key, value]) => {
    const field = (entry.contract.metadata as Readonly<Record<string, FieldMetadata>>)[key];
    if (value instanceof Date) return [key, value.toISOString()];
    if (field?.kind === "decimal" && value && typeof value === "object" && "toFixed" in value) return [key, (value as { toFixed(scale: number): string }).toFixed(field.scale)];
    return [key, value];
  }));
  await recordActivity(context.tx, entry.contract.name, context.actor.id, entry.contract.metadata, canonical(before), canonical(after) as { id: string }, label);
}

async function applyTransfer(record: Transfer, line: Line, context: Context, label: string) {
  const projection = transitProjection(line, "transit");
  const updated = { ...line, ...projection };
  const lines = record.lineIds.map(current => current.id === line.id ? updated : current);
  const state = lines.every(row => transitRemainders(row).physical === 0n) ? "completed" : "transit";
  const before = await context.tx.inventoryBranchtransferline.findUniqueOrThrow({ where: { id: line.id } });
  await context.tx.inventoryBranchtransferline.update({ where: { id: line.id }, data: { ...projection, ...Object.fromEntries(resolutionCounters.map(field => [field, line[field] ?? "0"])), updatedAt: new Date(Math.max(Date.now(), before.updatedAt.getTime() + 1)) } });
  const original = { ...before, ...Object.fromEntries(([...resolutionCounters, "incomingQuantity", "transitQuantity", "returnQuantity"] as const).map(field => [field, before[field].toFixed(6)])) };
  await history("branchtransferline", original, { ...original, ...projection, ...Object.fromEntries(resolutionCounters.map(field => [field, line[field] ?? "0"])) }, context, label);
  await context.tx.inventoryBranchtransfer.update({ where: { id: record.id }, data: { state, updatedAt: new Date(Math.max(Date.now(), new Date(record.revision!).getTime() + 1)) } });
  await history("branchtransfer", record as unknown as Record<string, unknown>, { ...record, state, lineIds: lines }, context, label);
  if (record.requestId) { const { syncRequest } = await import("./transfer-requests"); await syncRequest(record.requestId, context); }
}

async function transitLocation(record: Transfer, context: Context) {
  const transit = await context.env.InventoryLocation.search(d => d.all(d.eq("companyId", record.companyId), d.eq("type", "transit")), { fields: ["name", "active"], limit: 2 });
  if (transit.length !== 1 || !transit[0].active) fail("Reactiva el tránsito único de origen antes de ejecutar.");
  return transit[0];
}

/** A rejection is the return document: its own date, outstanding balance and partial arrivals. */
async function updateReturn(id: string, delta: bigint, context: Context) {
  const before = await context.tx.inventoryTransitresolution.findUniqueOrThrow({ where: { id } });
  const pending = quantity(before.pendingQuantity.toFixed()) + delta;
  if (before.type !== "rejection" || !["scheduled", "confirmed"].includes(before.state) || pending < 0n || pending + quantity(before.returnedQuantity.toFixed()) > quantity(before.quantity.toFixed())) fail("El remanente de retorno cambió.");
  const after = await context.tx.inventoryTransitresolution.update({ where: { id }, data: { pendingQuantity: decimal(pending, 6, 24), state: pending ? "scheduled" : "confirmed", updatedAt: new Date(Math.max(Date.now(), before.updatedAt.getTime() + 1)) } });
  await history("transitresolution", { ...before, pendingQuantity: before.pendingQuantity.toFixed(6) }, { ...after, pendingQuantity: after.pendingQuantity.toFixed(6) }, context, "Resolución de mercancía en retorno");
}

export async function confirmResolution(input: unknown, kind: Kind, context: ActionContext, adjustmentId?: string) {
  const record = resolution(input);
  if (!record.id || record.type !== kind || record.state !== "draft" || quantity(record.quantity) <= 0n || !record.reason?.trim()) fail("Confirma el borrador de la clase indicada con cantidad positiva y motivo.");
  const transfer = await loadTransfer(record.transferId, context);
  const line = transfer.lineIds.find(line => line.productId === record.productId);
  if (!line || line.uomId !== record.uomId) fail("El producto no corresponde al traslado.");
  if (kind === "rejection") {
    if (context.company?.id !== transfer.destinationCompanyId || !record.scheduledDate || record.bucket !== "receive") fail("Sólo destino rechaza y debe indicar fecha estimada de regreso.");
  } else source(record, context);
  const unit = await context.env.ProductUom.read(record.uomId, ["quantityStep"]);
  if (!unit) fail("La unidad no está disponible.");
  assertStep(record.quantity, unit.quantityStep, "quantity");
  const amount = quantity(record.quantity);
  await authorizeCoordinator(transfer, line, context);
  // Same order as sends/receipts: matrix/product, coordinator, linked remainders, stock.
  const costs = await lockValuations(context, transfer.matrixId, [line.productId]);
  await lockTransfer(transfer, context);
  if (kind === "rejection") {
    if (amount > transitRemainders(line).receivable) fail("El rechazo supera el remanente aún no recibido ni resuelto.");
    line.rejectedQuantity = decimal(quantity(line.rejectedQuantity ?? "0") + amount, 6, 24);
    await applyTransfer(transfer, line, context, "Rechazo y retorno programado");
    return { state: "scheduled", confirmedAt: new Date().toISOString(), pendingQuantity: record.quantity };
  }
  const transit = await transitLocation(transfer, context), cost = costs.get(line.productId)!;
  let unitCost = cost.state.average, value: bigint, adjustmentLocationId: string;
  if (kind === "loss") {
    const available = record.bucket === "return" ? record.returnId ? quantity((await linked(record.returnId, context)).pendingQuantity) : 0n : transitRemainders(line).receivable;
    if (amount > available) fail("La baja supera el remanente del traslado o del retorno seleccionado.");
    const location = adjustmentId ? await context.env.InventoryLocation.read(adjustmentId, ["active", "companyId", "type"]) : null;
    if (!location?.active || location.type !== "adjustment" || location.companyId !== context.company!.id) fail("Selecciona una contraparte de tipo Ajuste activa de origen.");
    adjustmentLocationId = location.id;
    const result = deliver(cost.state, amount); value = result.value; cost.state = result.next;
    const counter = record.bucket === "return" ? "returnLostQuantity" : "lostQuantity";
    line[counter] = decimal(quantity(line[counter] ?? "0") + amount, 6, 24);
  } else {
    if (!record.lossId) fail("Selecciona la baja confirmada original.");
    const original = await linked(record.lossId, context);
    if (original.type !== "loss" || original.state !== "confirmed" || original.transferId !== record.transferId || original.productId !== record.productId || original.bucket !== record.bucket || original.returnId !== record.returnId) fail("La recuperación no corresponde a la baja seleccionada.");
    // Private valuation evidence is read only for the source's confirmed original loss.
    const loss = await context.tx.inventoryMovement.findFirst({ where: { companyId: record.companyId, type: "loss", operation: { transitResolutionId: record.lossId } } });
    if (!loss) fail("No se encontró el movimiento confirmado de la baja.");
    const restored = await context.tx.inventoryMovement.aggregate({ where: { companyId: record.companyId, type: "recovery", operation: { transitResolution: { lossId: record.lossId } } }, _sum: { quantity: true, value: true } });
    const remainingQuantity = quantity(loss.quantity.toFixed()) - quantity(restored._sum.quantity?.toFixed() ?? "0");
    const remainingValue = units(loss.value.toFixed(), 12) - units(restored._sum.value?.toFixed() ?? "0", 12);
    const result = recoveredCost(cost.state, amount, remainingQuantity, remainingValue, units(loss.unitCost.toFixed(), 12));
    value = result.value; unitCost = result.unitCost; cost.state = result.next;
    adjustmentLocationId = loss.destinationLocationId;
    const location = await context.env.InventoryLocation.read(adjustmentLocationId, ["active", "type", "companyId"]);
    if (!location?.active || location.type !== "adjustment" || location.companyId !== context.company!.id) fail("Reactiva la contraparte de ajuste de la baja original.");
    const counter = record.bucket === "return" ? "returnRecoveredQuantity" : "recoveredQuantity";
    line[counter] = decimal(quantity(line[counter] ?? "0") + amount, 6, 24);
    const before = await context.tx.inventoryTransitresolution.findUniqueOrThrow({ where: { id: record.lossId } });
    const after = await context.tx.inventoryTransitresolution.update({ where: { id: record.lossId }, data: { recoveredQuantity: decimal(quantity(before.recoveredQuantity.toFixed()) + amount, 6, 24), pendingQuantity: decimal(remainingQuantity - amount, 6, 24), updatedAt: new Date(Math.max(Date.now(), before.updatedAt.getTime() + 1)) } });
    await history("transitresolution", { ...before, recoveredQuantity: before.recoveredQuantity.toFixed(6), pendingQuantity: before.pendingQuantity.toFixed(6) }, { ...after, recoveredQuantity: after.recoveredQuantity.toFixed(6), pendingQuantity: after.pendingQuantity.toFixed(6) }, context, "Recuperación vinculada");
  }
  await localType(context, transfer.operationTypeKey, transfer.warehouseKey!);
  await adjustStock(context, record.companyId, [{ productId: line.productId, locationId: transit.id, quantity: kind === "loss" ? -amount : amount }]);
  await transferOperation(transfer, kind, [{ line, amount }], adjustmentLocationId, transfer.operationTypeKey, transit, costs, context, { id: record.id, unitCost, value, reason: record.reason });
  await saveValuations(context, costs);
  if (record.bucket === "return") {
    if (!record.returnId) fail("Selecciona el retorno afectado.");
    await updateReturn(record.returnId, kind === "loss" ? -amount : amount, context);
  }
  await applyTransfer(transfer, line, context, kind === "loss" ? "Baja de tránsito" : "Recuperación de tránsito");
  return { state: "confirmed", confirmedAt: new Date().toISOString(), pendingQuantity: kind === "loss" ? record.quantity : "0" };
}

export async function receiveReturn(input: unknown, params: { quantity: string }, context: ActionContext) {
  const record = resolution(input); source(record, context);
  if (!record.id || record.type !== "rejection" || record.state !== "scheduled") fail("Recibe un retorno Programado.");
  const transfer = await loadTransfer(record.transferId, context), amount = quantity(params.quantity);
  const line = transfer.lineIds.find(line => line.productId === record.productId);
  if (!line || amount <= 0n || amount > quantity(record.pendingQuantity)) fail("La cantidad supera el retorno pendiente de este rechazo.");
  const unit = await context.env.ProductUom.read(line.uomId, ["quantityStep"]);
  if (!unit) fail("La unidad no está disponible.");
  assertStep(params.quantity, unit.quantityStep);
  const location = await receivingLocation(transfer.warehouseKey!, context);
  await authorizeCoordinator(transfer, line, context);
  const costs = await lockValuations(context, transfer.matrixId, [line.productId]);
  await lockTransfer(transfer, context);
  const operationTypeId = await receivingOperationType(location!, context);
  const transit = await transitLocation(transfer, context);
  await adjustStock(context, record.companyId, [{ productId: line.productId, locationId: transit.id, quantity: -amount }, { productId: line.productId, locationId: location!.id, quantity: amount }]);
  await transferOperation(transfer, "return", [{ line, amount }], location!.id, operationTypeId, transit, costs, context, { id: record.id, scheduledDate: record.scheduledDate, reason: record.reason });
  await saveValuations(context, costs);
  line.returnedQuantity = decimal(quantity(line.returnedQuantity ?? "0") + amount, 6, 24);
  await applyTransfer(transfer, line, context, "Recepción física de retorno");
  const pending = quantity(record.pendingQuantity) - amount;
  return { state: pending ? "scheduled" : "confirmed", returnedQuantity: decimal(quantity(record.returnedQuantity) + amount, 6, 24), pendingQuantity: decimal(pending, 6, 24) };
}

export async function reprogramReturn(input: unknown, date: string, context: ActionContext) {
  const record = resolution(input); source(record, context);
  if (record.type !== "rejection" || record.state !== "scheduled") fail("Sólo se reprograma un retorno pendiente.");
  return { scheduledDate: date };
}
