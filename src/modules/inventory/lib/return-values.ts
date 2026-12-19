import { ModelValidationError } from "@/lib/orm/context";
import { divide, MILLION, type CostState } from "./arithmetic";

/** Customer returns restore the original posting, including its final rounding residue. */
export function customerReturnCost(current: CostState, amount: bigint, remainingQuantity: bigint, remainingValue: bigint, originalUnitCost: bigint) {
  if (amount <= 0n || amount > remainingQuantity || remainingValue < 0n || originalUnitCost < 0n) throw new ModelValidationError("La devolución supera el remanente de la entrega original.");
  const calculated = amount === remainingQuantity ? remainingValue : divide(amount * originalUnitCost, MILLION);
  const value = calculated > remainingValue ? remainingValue : calculated;
  const next = { quantity: current.quantity + amount, value: current.value + value, average: 0n };
  next.average = divide(next.value * MILLION, next.quantity);
  return { next, value, unitCost: originalUnitCost };
}
