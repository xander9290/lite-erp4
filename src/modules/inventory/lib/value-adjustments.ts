import "server-only";
import { ModelValidationError, type ActionContext, type ModelContext, type ReactionContext } from "@/lib/orm";
import { decimal, divide, MILLION, units, type CostState } from "./arithmetic";
import { lockValuations, saveValuations } from "./ledger";

export function adjustedValue(state: CostState, delta: bigint) {
  if (!delta) throw new ModelValidationError("Captura una diferencia de valor distinta de cero.");
  if (!state.quantity) return { next: state, inventoryDelta: 0n, outsideInventoryDelta: delta };
  const value = state.value + delta;
  if (value < 0n) throw new ModelValidationError("La corrección no puede dejar negativo el valor del inventario de la matriz.");
  return { next: { ...state, value, average: divide(value * MILLION, state.quantity) }, inventoryDelta: delta, outsideInventoryDelta: 0n };
}

export async function adjustmentDefaults(id: string, context: Pick<ReactionContext, "company" | "env">) {
  const movement = await context.env.InventoryMovement.read(id, ["type", "companyId", "productId", "operationId"]);
  if (!movement || movement.companyId !== context.company?.id || !["receipt", "opening"].includes(movement.type)) throw new ModelValidationError("Vincula una recepción de compra o apertura confirmada de la sucursal activa.");
  const operation = await context.env.InventoryOperation.read(movement.operationId, ["state", "warehouseId", "companyId", "stockReturnId", "branchTransferKey"]);
  if (!operation || operation.state !== "confirmed" || operation.companyId !== movement.companyId || operation.stockReturnId || operation.branchTransferKey) throw new ModelValidationError("El origen no es una compra o apertura ordinaria autorizada.");
  return { companyId: movement.companyId, productId: movement.productId };
}

const outputs = ["inventoryDelta", "outsideInventoryDelta", "previousAverageCost", "resultingAverageCost"] as const;
export async function prepareValueAdjustment(values: Record<string, unknown>, context: ModelContext) {
  const previous = context.previous;
  if (previous && previous.state !== "draft") throw new ModelValidationError("La corrección cerrada es inmutable; registra otra corrección vinculada si procede.");
  const copied = await adjustmentDefaults(String(values.originalMovementId), context);
  const confirming = previous?.state === "draft" && context.action === "confirmar" && values.state === "confirmed" && values.confirmedAt;
  const cancelling = previous?.state === "draft" && context.action === "cancelar" && values.state === "cancelled" && !values.confirmedAt;
  if (!confirming && !cancelling && (values.state !== "draft" || values.confirmedAt)) throw new ModelValidationError("Las correcciones empiezan en Borrador sin ejecución.");
  if (!confirming && outputs.some(field => values[field] != null)) throw new ModelValidationError("Los resultados de valoración los calcula el servidor al confirmar.");
  if (confirming && (!String(values.reason ?? "").trim() || !units(String(values.delta), 6))) throw new ModelValidationError("Captura diferencia de valor distinta de cero y motivo.");
  return { ...values, ...copied };
}

export async function confirmValueAdjustment(record: Readonly<Record<string, unknown>>, context: ActionContext) {
  if (record.state !== "draft" || !record.id || !String(record.reason ?? "").trim()) throw new ModelValidationError("Confirma el borrador con importe y motivo.");
  const copied = await adjustmentDefaults(String(record.originalMovementId), context);
  if (record.companyId !== copied.companyId || record.productId !== copied.productId || !context.company?.parentId) throw new ModelValidationError("Conserva la identidad del origen de la corrección.");
  const costs = await lockValuations(context, context.company.parentId, [copied.productId]);
  const cost = costs.get(copied.productId)!, before = cost.state.average;
  const result = adjustedValue(cost.state, units(String(record.delta), 6) * MILLION);
  cost.state = result.next;
  if (++cost.posting > 2147483647) throw new ModelValidationError("Se agotó el contador de valoración.");
  await saveValuations(context, costs);
  return { state: "confirmed", confirmedAt: new Date().toISOString(), inventoryDelta: decimal(result.inventoryDelta, 12), outsideInventoryDelta: decimal(result.outsideInventoryDelta, 12), previousAverageCost: decimal(before, 12), resultingAverageCost: decimal(result.next.average, 12) };
}
