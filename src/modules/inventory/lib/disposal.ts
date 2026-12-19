import "server-only";
import { ModelValidationError, type ActionContext } from "@/lib/orm";
import { decimal, deliver, quantity, units } from "./arithmetic";
import { requireBranch, validateOperation, type OperationData } from "./documents";
import { adjustStock, assertUnexecuted, lockValuations, postMovement, saveValuations } from "./ledger";
import { recoveredCost } from "./transit-values";

/** Disposal and correction are new immutable postings; never rewrite the original loss. */
export async function executeDisposal(input: OperationData, context: ActionContext) {
  const recovery = input.type === "scrap_recovery", branch = requireBranch(input, context);
  if (!["scrap", "scrap_recovery"].includes(input.type) || input.state !== "draft" || context.action !== (recovery ? "recuperarBaja" : "confirmarBaja")) throw new ModelValidationError("Confirma desde Borrador con la acción específica de baja o recuperación.");
  if (recovery && !input.physicalPresenceConfirmed) throw new ModelValidationError("Comprueba y confirma la presencia física de la mercancía antes de recuperar una baja errónea.");
  await assertUnexecuted(input, context);
  const record = { ...input, lineIds: input.lineIds.map(line => ({ ...line, doneQuantity: line.plannedQuantity })) };
  await validateOperation(record, context, true, true);
  const costs = await lockValuations(context, branch.parentId, record.lineIds.map(line => line.productId));
  const confirmedAt = new Date();
  for (const line of record.lineIds) {
    const amount = quantity(line.doneQuantity), cost = costs.get(line.productId)!;
    let value: bigint, unitCost = cost.state.average;
    if (recovery) {
      const original = line.recoveryOfMovementId ? await context.env.InventoryMovement.read(line.recoveryOfMovementId, ["type", "companyId", "productId", "uomId", "sourceLocationId", "destinationLocationId", "operationId", "quantity"]) : null;
      if (!original || original.type !== "scrap" || original.companyId !== record.companyId || original.productId !== line.productId || original.uomId !== line.uomId || original.sourceLocationId !== record.destinationLocationId || original.destinationLocationId !== record.sourceLocationId) throw new ModelValidationError("Vincula una baja original del mismo producto, unidad, cuarentena y contraparte de esta sucursal.");
      const parent = await context.env.InventoryOperation.read(original.operationId, ["state", "warehouseId"]);
      if (!parent || parent.state !== "confirmed" || parent.warehouseId !== record.warehouseId) throw new ModelValidationError("La baja original debe estar confirmada en el mismo almacén.");
      const history = await context.tx.inventoryMovement.findUniqueOrThrow({ where: { id: original.id } });
      const recovered = await context.tx.inventoryMovement.aggregate({ where: { type: "scrap_recovery", line: { recoveryOfMovementId: original.id } }, _sum: { quantity: true, value: true } });
      const result = recoveredCost(cost.state, amount, quantity(original.quantity) - quantity(recovered._sum.quantity?.toFixed() ?? "0"), units(history.value.toFixed(), 12) - units(recovered._sum.value?.toFixed() ?? "0", 12), units(history.unitCost.toFixed(), 12));
      cost.state = result.next; value = result.value; unitCost = result.unitCost;
    } else {
      const result = deliver(cost.state, amount); cost.state = result.next; value = result.value;
    }
    await adjustStock(context, record.companyId, [{ productId: line.productId, locationId: recovery ? record.destinationLocationId! : record.sourceLocationId!, quantity: recovery ? amount : -amount }]);
    await postMovement(record, line, context, cost, amount, unitCost, value, confirmedAt);
  }
  await saveValuations(context, costs);
  return { state: "confirmed", confirmedAt: confirmedAt.toISOString(), lineIds: record.lineIds.map(line => ({ ...line, doneQuantity: decimal(quantity(line.doneQuantity), 6, 24) })) };
}
