import "server-only";
import { ModelValidationError, type ActionContext } from "@/lib/orm";
import { decimal, divide, MILLION, quantity } from "./arithmetic";
import { requireBranch, validateOperation, type OperationData } from "./documents";
import { adjustStock, assertUnexecuted, lockValuations, postMovement, saveValuations } from "./ledger";
import { quarantineLocation } from "./quarantine-locations";
import { isQuarantineOperation } from "./quarantine-values";

/** Direct draft confirmation. Partial release is an explicit quantity in a new document. */
export async function executeQuarantine(record: OperationData, context: ActionContext) {
  const branch = requireBranch(record, context);
  const entering = record.type === "quarantine";
  if (!isQuarantineOperation(record.type) || record.state !== "draft" || context.action !== (entering ? "confirmarCuarentena" : "liberarCuarentena")) throw new ModelValidationError("Confirma el ingreso o la liberación de cuarentena desde Borrador con su acción específica.");
  await assertUnexecuted(record, context);
  const prepared = { ...record, lineIds: record.lineIds.map(line => ({ ...line, doneQuantity: line.plannedQuantity })) };
  await validateOperation(prepared, context, true, true);
  const costs = await lockValuations(context, branch.parentId, prepared.lineIds.map(line => line.productId));
  const quarantine = await quarantineLocation(context, record.warehouseId, entering);
  const executed = { ...prepared, ...(entering ? { destinationLocationId: quarantine.id } : { sourceLocationId: quarantine.id }) };
  await validateOperation(executed, context, true, true);
  await adjustStock(context, record.companyId, executed.lineIds.flatMap(line => [
    { productId: line.productId, locationId: executed.sourceLocationId!, quantity: -quantity(line.doneQuantity) },
    { productId: line.productId, locationId: executed.destinationLocationId!, quantity: quantity(line.doneQuantity) },
  ]));
  const confirmedAt = new Date();
  for (const line of executed.lineIds) {
    const cost = costs.get(line.productId)!, amount = quantity(line.doneQuantity);
    await postMovement(executed, line, context, cost, amount, cost.state.average, divide(amount * cost.state.average, MILLION), confirmedAt);
  }
  await saveValuations(context, costs);
  return { state: "confirmed", confirmedAt: confirmedAt.toISOString(), sourceLocationId: executed.sourceLocationId, destinationLocationId: executed.destinationLocationId,
    lineIds: executed.lineIds.map(line => ({ ...line, doneQuantity: decimal(quantity(line.doneQuantity), 6, 24) })) };
}
