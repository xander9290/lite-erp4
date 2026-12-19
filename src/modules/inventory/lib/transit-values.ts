import { ModelValidationError } from "@/lib/orm/context";
import { decimal, divide, MILLION, quantity, type CostState } from "./arithmetic";

export const resolutionCounters = ["rejectedQuantity", "returnedQuantity", "lostQuantity", "recoveredQuantity", "returnLostQuantity", "returnRecoveredQuantity"] as const;
type Amounts = { plannedQuantity: string; cancelledQuantity: string; sentQuantity: string; receivedQuantity: string } & Partial<Record<typeof resolutionCounters[number], string>>;

/** Two disjoint remainders share physical transit: receivable and rejected for return. */
export function transitRemainders(line: Amounts) {
  const amount = (field: keyof Amounts) => quantity(line[field] ?? "0");
  const receivable = amount("sentQuantity") - amount("receivedQuantity") - amount("rejectedQuantity") - amount("lostQuantity") + amount("recoveredQuantity");
  const returning = amount("rejectedQuantity") - amount("returnedQuantity") - amount("returnLostQuantity") + amount("returnRecoveredQuantity");
  if (receivable < 0n || returning < 0n || amount("recoveredQuantity") > amount("lostQuantity") || amount("returnRecoveredQuantity") > amount("returnLostQuantity")) throw new ModelValidationError("Las cantidades superan el remanente del traslado.");
  return { receivable, returning, physical: receivable + returning };
}

export function transitProjection(line: Amounts, state: string) {
  const remaining = transitRemainders(line);
  const incoming = state === "scheduled" ? quantity(line.plannedQuantity) - quantity(line.cancelledQuantity) : state === "draft" || state === "cancelled" ? 0n : remaining.receivable;
  return { incomingQuantity: decimal(incoming, 6, 24), transitQuantity: decimal(remaining.physical, 6, 24), returnQuantity: decimal(remaining.returning, 6, 24) };
}

/** Restore the recorded loss, consuming its exact residual value on the last partial. */
export function recoveredCost(previous: CostState, amount: bigint, remainingQuantity: bigint, remainingValue: bigint, originalUnitCost: bigint) {
  if (amount <= 0n || amount > remainingQuantity || remainingValue < 0n || originalUnitCost < 0n) throw new ModelValidationError("La recuperación supera la cantidad o el valor pendientes de la baja.");
  const calculated = amount === remainingQuantity ? remainingValue : divide(amount * originalUnitCost, MILLION);
  const value = calculated > remainingValue ? remainingValue : calculated;
  const next = { quantity: previous.quantity + amount, value: previous.value + value, average: 0n };
  next.average = divide(next.value * MILLION, next.quantity);
  return { next, value, unitCost: originalUnitCost };
}
