import { isPositive, quantityText as text, quantityUnits as units, remainingQuantity } from "@/modules/product/lib/quantities";

/** Browser-safe. An order line is pending until it is received or its shortage is closed. */
export type Progress = Readonly<{ baseQuantity?: unknown; receivedQuantity?: unknown; closedQuantity?: unknown }>;

const remaining = (line: Progress) => units(line.baseQuantity) - units(line.receivedQuantity) - units(line.closedQuantity);

export const exceedsOrder = (line: Progress) => remaining(line) < 0n;
export const pendingQuantity = (line: Progress) => remainingQuantity(line.baseQuantity, line.receivedQuantity, line.closedQuantity);
export { addQuantity, isPositive } from "@/modules/product/lib/quantities";
export const progressState = (lines: readonly Progress[]) => lines.every(line => !isPositive(pendingQuantity(line))) ? "received" as const : "partial" as const;

/** Orders waiting for authorization or goods cover replenishment; drafts and closed orders do not. */
export const coveringStates = ["submitted", "confirmed", "partial"] as const;
export const orderCoverage = (state: string, line: Progress) => (coveringStates as readonly string[]).includes(state) ? pendingQuantity(line) : "0.000000";

/** Whole packages that reach the quantity, as the order captures them. */
export function packagesFor(quantity: unknown, perPackage: unknown): string {
  const each = units(perPackage);
  if (each <= 0n) throw new Error("El empaque necesita una cantidad positiva.");
  return text((units(quantity) + each - 1n) / each * 1000000n);
}
