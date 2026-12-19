import "server-only";
import { ModelValidationError, type ActionContext, type ModelContext } from "@/lib/orm";
import { nestedWrite } from "@/lib/orm/environment";
import { decimal, quantity, units, receive, deliver, divide, MILLION, type CostState } from "./arithmetic";
import { document, planKey, requireBranch, validateOperation, type OperationData, type LineData } from "./documents";
import { isQuarantineOperation } from "./quarantine-values";
import { settleReceivingApplications } from "./receiving-applications";

type Context = Pick<ModelContext, "tx" | "actor" | "company">;
type Delta = { productId: string; locationId: string; quantity?: bigint; incoming?: bigint; outgoing?: bigint; expected?: { version: number; quantity: bigint } };
export type LockedCost = { id: string; posting: number; state: CostState };

export async function lockStock(context: Context, companyId: string, productId: string, locationId: string) {
  requireBranch({ companyId }, context);
  // A nonempty upsert locks the existing row and returns its current balance;
  // an empty update followed by update would perform the lookup twice.
  const current = await context.tx.inventoryStock.upsert({ where: { locationId_productId: { locationId, productId } }, create: { locationId, productId, companyId, createBy: context.actor.id }, update: { updatedAt: new Date() } });
  if (current.companyId !== companyId) throw new ModelValidationError("La ubicación no pertenece a la sucursal activa.");
  return current;
}

export async function lockValuations(context: Context, matrixId: string, productIds: readonly string[]) {
  const costs = new Map<string, LockedCost>();
  for (const productId of [...new Set(productIds)].sort()) {
    const current = await context.tx.inventoryValuation.upsert({ where: { matrixId_productId: { matrixId, productId } }, create: { matrixId, productId, createBy: context.actor.id }, update: { updatedAt: new Date() } });
    costs.set(productId, { id: current.id, posting: current.posting, state: { quantity: quantity(current.quantity.toFixed()), value: units(current.value.toFixed(), 12), average: units(current.averageCost.toFixed(), 12) } });
  }
  return costs;
}

export async function saveValuations(context: Context, costs: ReadonlyMap<string, LockedCost>) {
  for (const cost of costs.values()) await context.tx.inventoryValuation.update({ where: { id: cost.id }, data: { quantity: decimal(cost.state.quantity, 6, 24), value: decimal(cost.state.value, 12), averageCost: decimal(cost.state.average, 12), posting: cost.posting } });
}

export async function postMovement(record: OperationData, line: LineData, context: Context, cost: LockedCost, amount: bigint, unitCost: bigint, value: bigint, confirmedAt: Date, sourceLocationId = record.sourceLocationId, destinationLocationId = record.destinationLocationId, receiptMovementId?: string) {
  if (!record.id || !line.id || !destinationLocationId) throw new ModelValidationError("Guarda las líneas y completa las ubicaciones antes de ejecutar.");
  if (++cost.posting > 2147483647) throw new ModelValidationError("Se agotó el contador de valoración; requiere ampliar su rango.");
  const locations = await context.tx.inventoryLocation.findMany({ where: { id: { in: [sourceLocationId, destinationLocationId].filter((id): id is string => Boolean(id)) } }, select: { id: true, name: true } });
  const movement = await context.tx.inventoryMovement.create({ data: {
    operationId: record.id, lineId: line.id, productId: line.productId, uomId: line.uomId,
    companyId: record.companyId, sourceLocationId, destinationLocationId, type: record.type,
    quantity: decimal(amount, 6, 24), unitCost: decimal(unitCost, 12), value: decimal(value, 12),
    confirmedAt, valuationId: cost.id, posting: cost.posting, createBy: context.actor.id,
    sourceName: locations.find(location => location.id === sourceLocationId)?.name ?? null,
    destinationName: locations.find(location => location.id === destinationLocationId)?.name ?? null,
  } });
  if (sourceLocationId && (await context.tx.inventoryLocation.findUniqueOrThrow({ where: { id: sourceLocationId }, select: { type: true } })).type === "receiving") {
    if (!receiptMovementId && record.type === "supplier_return") {
      const owner = await context.tx.inventoryOperation.findUniqueOrThrow({ where: { id: record.id }, select: { stockReturnId: true } });
      if (owner.stockReturnId) receiptMovementId = (await context.tx.inventoryStockreturn.findUniqueOrThrow({ where: { id: owner.stockReturnId }, select: { originalMovementId: true } })).originalMovementId;
    }
    await settleReceivingApplications(context, sourceLocationId, line.productId, receiptMovementId ? { outgoingId: movement.id, receiptId: receiptMovementId } : undefined);
  }
  return movement;
}

/** Mutating upserts obtain row locks, with schema/name mapping handled by Prisma. */
export async function adjustStock(context: Context, companyId: string, changes: readonly Delta[]) {
  requireBranch({ companyId }, context);
  const combined = new Map<string, Delta & { quantity: bigint; incoming: bigint; outgoing: bigint }>();
  for (const change of changes) {
    const key = `${change.productId}:${change.locationId}`;
    const row = combined.get(key) ?? { productId: change.productId, locationId: change.locationId, quantity: 0n, incoming: 0n, outgoing: 0n };
    for (const field of ["quantity", "incoming", "outgoing"] as const) row[field] += change[field] ?? 0n;
    if (change.expected) row.expected = change.expected;
    combined.set(key, row);
  }
  for (const [, change] of [...combined].sort(([a], [b]) => a.localeCompare(b))) {
    if (!change.quantity && !change.incoming && !change.outgoing && !change.expected) continue;
    const current = await lockStock(context, companyId, change.productId, change.locationId);
    if (change.expected && (current.physicalVersion !== change.expected.version || quantity(current.quantity.toFixed()) !== change.expected.quantity)) throw new ModelValidationError("Las existencias cambiaron desde el inicio del conteo. Vuelve a Borrador, inicia un conteo nuevo y vuelve a contar físicamente; no se aplicó el ajuste.");
    if (!change.quantity && !change.incoming && !change.outgoing) continue;
    if (change.quantity && current.physicalVersion === 2147483647) throw new ModelValidationError("Se agotó la revisión física de existencias; requiere ampliar su rango.");
    const next = { quantity: quantity(current.quantity.toFixed()) + change.quantity, incoming: quantity(current.incoming.toFixed()) + change.incoming, outgoing: quantity(current.outgoing.toFixed()) + change.outgoing };
    if (next.quantity < 0n) throw new ModelValidationError("No hay existencias suficientes en la ubicación de origen. Ajusta la cantidad a ejecutar o espera una entrada.");
    if (next.incoming < 0n || next.outgoing < 0n) throw new ModelValidationError("El pronóstico cambió. Recarga la operación antes de continuar.");
    await context.tx.inventoryStock.update({ where: { id: current.id }, data: { quantity: decimal(next.quantity, 6, 24), incoming: decimal(next.incoming, 6, 24), outgoing: decimal(next.outgoing, 6, 24), forecast: decimal(next.quantity + next.incoming - next.outgoing, 6, 24), physicalVersion: current.physicalVersion + (change.quantity ? 1 : 0) } });
  }
}

function planChanges(record: OperationData, sign: bigint): Delta[] {
  if (record.state !== "scheduled") return [];
  return record.lineIds.flatMap(line => {
    const amount = quantity(line.plannedQuantity) * sign;
    return [
      ...(record.type !== "receipt" && record.sourceLocationId ? [{ productId: line.productId, locationId: record.sourceLocationId, outgoing: amount }] : []),
      ...(record.type !== "delivery" && record.destinationLocationId && !(record.type === "receipt" && line.destinationKind === "quarantine") ? [{ productId: line.productId, locationId: record.destinationLocationId, incoming: amount }] : []),
    ];
  });
}

/** A scheduled document contributes once; replace old/new plans atomically. */
export async function updateForecast(record: Record<string, unknown>, context: ModelContext) {
  const next = document(record), previous = context.previous ? document(context.previous) : null;
  if (previous && previous.state === next.state && planKey(previous) === planKey(next) && JSON.stringify(previous.lineIds.map(line => line.destinationKind ?? "internal")) === JSON.stringify(next.lineIds.map(line => line.destinationKind ?? "internal"))) return;
  const changes = [...(previous ? planChanges(previous, -1n) : []), ...planChanges(next, 1n)];
  if (changes.length) await adjustStock(context, next.companyId, changes);
}

async function pendingDocument(record: OperationData, context: ActionContext) {
  // Dynamic import avoids a model/registry initialization cycle; the caller's tx is retained.
  const { modelService, getModuleModel } = await import("@/lib/modules/registry");
  // Model defaults keep new line fields valid; only the remaining plan is carried over.
  const defaults: Record<string, unknown> = { ...getModuleModel("inventory.operationline")!.entry.contract.createDefaults() };
  delete defaults.operationId;
  const lines = record.lineIds.flatMap(line => {
    const remaining = quantity(line.plannedQuantity) - quantity(line.doneQuantity);
    return remaining > 0n ? [{ ...defaults, productId: line.productId, uomId: line.uomId, plannedQuantity: decimal(remaining, 6, 24), destinationKind: line.destinationKind ?? "internal", inputUnitCost: line.inputUnitCost, costReason: line.costReason }] : [];
  });
  if (!lines.length) return;
  // Reuse the complete authorized document pipeline, including children, audit and sequence.
  const { id, revision, name, confirmedAt, lineIds, ...header } = record;
  void revision; void name; void confirmedAt; void lineIds;
  await nestedWrite(context.tx, "InventoryOperation", () => modelService("inventory.operation").transaction.persist(context.tx, context.actor, {
    ...header, name: "", state: "scheduled", confirmedAt: null, backorderOfId: id,
    lineIds: lines,
  }, "Pendiente de recepción o entrega", { system: true, action: context.action }));
}

export async function assertUnexecuted(record: OperationData, context: ActionContext) {
  if (!record.id || record.confirmedAt || await context.tx.inventoryMovement.count({ where: { operationId: record.id } })) throw new ModelValidationError("La operación ya tiene ejecución y no puede cancelarse ni volver a Borrador.");
}

/** All writes run inside the Serializable action transaction, after actor/record authorization. */
export async function execute(record: OperationData, context: ActionContext, decision?: "create" | "cancel") {
  if (isQuarantineOperation(record.type) || ["scrap", "scrap_recovery"].includes(record.type)) throw new ModelValidationError("Usa las acciones específicas de ingreso o liberación de cuarentena.");
  if (record.type === "count") throw new ModelValidationError("Usa Iniciar conteo y Confirmar conteo para un conteo físico.");
  const branch = requireBranch(record, context);
  const opening = record.type === "opening";
  if (opening) {
    if (record.state !== "draft" || context.action !== "confirmarApertura") throw new ModelValidationError("Usa Confirmar apertura desde Borrador.");
    record = { ...record, lineIds: record.lineIds.map(line => ({ ...line, doneQuantity: line.plannedQuantity })) };
  } else if (record.state !== "scheduled") throw new ModelValidationError("Sólo se ejecutan operaciones Programadas.");
  await assertUnexecuted(record, context);
  await validateOperation(record, context, true, true);
  const partial = record.lineIds.some(line => quantity(line.doneQuantity) < quantity(line.plannedQuantity));
  let createPending = false;
  if (partial) {
    if (record.backorderPolicy === "always") createPending = true;
    else if (record.backorderPolicy === "ask") {
      if (!decision) throw new ModelValidationError("Elige si deseas crear un pendiente o cancelar el remanente.");
      createPending = decision === "create";
    } else if (decision !== "cancel") throw new ModelValidationError("Confirma explícitamente la cancelación del remanente de inventario.");
  }
  const positive = record.lineIds.filter(line => quantity(line.doneQuantity) > 0n);
  const costs = await lockValuations(context, branch.parentId, positive.map(line => line.productId));
  // Cost rows serialize every posting of a product across branches of this matrix.
  for (const cost of costs.values()) {
    // Use the same matrix/product lock as ordinary postings. This integrity query
    // deliberately includes other branches without exposing their records or amounts.
    if (opening && await context.tx.inventoryMovement.count({ where: { valuationId: cost.id, OR: [{ type: { not: "opening" } }, { type: "opening", destinationLocationId: record.destinationLocationId! }] } })) {
      throw new ModelValidationError("No se puede confirmar la apertura: el producto ya tiene una apertura en esta ubicación o movimientos ordinarios en su matriz.");
    }
  }
  // Aggregate duplicate product lines before availability checks; the check cannot reuse stock.
  const changes = positive.flatMap(line => {
    const amount = quantity(line.doneQuantity);
    return [
      ...(record.type !== "receipt" && !opening ? [{ productId: line.productId, locationId: record.sourceLocationId!, quantity: -amount }] : []),
      ...(record.type !== "delivery" ? [{ productId: line.productId, locationId: record.destinationLocationId!, quantity: amount }] : []),
    ];
  });
  await adjustStock(context, record.companyId, changes);
  const confirmedAt = new Date();
  for (const line of positive) {
    if (!line.id) throw new ModelValidationError("Guarda las líneas antes de ejecutar.");
    const cost = costs.get(line.productId)!, amount = quantity(line.doneQuantity);
    let unitCost = cost.state.average, value: bigint;
    if (record.type === "receipt" || opening) {
      const input = quantity(line.inputUnitCost!);
      unitCost = input * MILLION;
      value = amount * input;
      cost.state = receive(cost.state, amount, input);
    } else if (record.type === "delivery") {
      const result = deliver(cost.state, amount);
      value = result.value; cost.state = result.next;
    } else value = divide(amount * unitCost, MILLION);
    await postMovement(record, line, context, cost, amount, unitCost, value, confirmedAt, record.sourceLocationId, record.destinationLocationId);
  }
  await saveValuations(context, costs);
  if (createPending) await pendingDocument(record, context);
  return { state: "confirmed", confirmedAt: confirmedAt.toISOString(), ...(opening ? { lineIds: record.lineIds } : {}) };
}
