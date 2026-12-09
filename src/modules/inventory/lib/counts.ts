import "server-only";
import { ModelValidationError, type ActionContext } from "@/lib/orm";
import { decimal, quantity, deliver, surplus } from "./arithmetic";
import { countDifference } from "./count-values";
import { requireBranch, validateOperation, type OperationData } from "./documents";
import { adjustStock, assertUnexecuted, lockStock, lockValuations, postMovement, saveValuations } from "./ledger";

/** Starting/restarting is explicit: no physical quantity or valuation changes here. */
export async function startCount(record: OperationData, context: ActionContext) {
  requireBranch(record, context);
  if (record.type !== "count" || record.state !== "draft") throw new ModelValidationError("Sólo se inicia un conteo físico desde Borrador.");
  await assertUnexecuted(record, context);
  await validateOperation(record, context, true);
  const snapshots = new Map<string, { baseQuantity: string; baseStockVersion: number }>();
  for (const productId of record.lineIds.map(line => line.productId).sort()) {
    const stock = await lockStock(context, record.companyId, productId, record.sourceLocationId!);
    snapshots.set(productId, { baseQuantity: stock.quantity.toFixed(6), baseStockVersion: stock.physicalVersion });
  }
  return { state: "counting", countStartedAt: new Date().toISOString(), lineIds: record.lineIds.map(line => ({ ...line, ...snapshots.get(line.productId)!, countedQuantity: null, plannedQuantity: "0", doneQuantity: "0" })) };
}

/** Same valuation and physical-row locks as ordinary execution; every difference is revalidated. */
export async function executeCount(record: OperationData, context: ActionContext) {
  const branch = requireBranch(record, context);
  if (record.type !== "count" || record.state !== "counting" || context.action !== "confirmarConteo") throw new ModelValidationError("Usa Confirmar conteo después de iniciar y capturar el conteo físico.");
  await assertUnexecuted(record, context);
  await validateOperation(record, context, true, true);
  const lines = record.lineIds.map(line => ({ line, delta: quantity(countDifference(line.baseQuantity, line.countedQuantity)!) }));
  const costs = await lockValuations(context, branch.parentId, lines.filter(({ delta }) => delta !== 0n).map(({ line }) => line.productId));
  await adjustStock(context, record.companyId, lines.map(({ line, delta }) => ({
    productId: line.productId, locationId: record.sourceLocationId!, quantity: delta,
    expected: { version: line.baseStockVersion!, quantity: quantity(line.baseQuantity!) },
  })));
  const confirmedAt = new Date();
  for (const [index, { line, delta }] of lines.entries()) {
    if (delta === 0n) continue; // A counted zero/equal balance is evidence, not a fictitious movement.
    const cost = costs.get(line.productId)!, amount = delta < 0n ? -delta : delta;
    let unitCost = cost.state.average, value: bigint;
    if (delta < 0n) {
      const result = deliver(cost.state, amount);
      value = result.value; cost.state = result.next;
    } else {
      if (cost.state.quantity === 0n && (line.inputUnitCost == null || (quantity(line.inputUnitCost) === 0n && !line.costReason?.trim()))) throw new ModelValidationError("Captura un costo explícito para este sobrante; si es cero, indica el motivo.", { [`lineIds.${index}.inputUnitCost`]: "No hay promedio disponible: costo obligatorio, cero con motivo." });
      const result = surplus(cost.state, amount, line.inputUnitCost == null ? undefined : quantity(line.inputUnitCost));
      value = result.value; unitCost = result.unitCost; cost.state = result.next;
    }
    await postMovement(record, line, context, cost, amount, unitCost, value, confirmedAt,
      delta < 0n ? record.sourceLocationId : record.destinationLocationId,
      delta < 0n ? record.destinationLocationId : record.sourceLocationId);
  }
  await saveValuations(context, costs);
  return { state: "confirmed", confirmedAt: confirmedAt.toISOString(), lineIds: lines.map(({ line, delta }) => ({ ...line, plannedQuantity: decimal(delta < 0n ? -delta : delta, 6, 24), doneQuantity: decimal(delta < 0n ? -delta : delta, 6, 24) })) };
}
