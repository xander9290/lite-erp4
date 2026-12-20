import { normalizeDecimal } from "@/lib/orm/decimal";

/** Browser-safe. An order line is pending until it is received or its shortage is closed. */
export type Progress = Readonly<{ baseQuantity?: unknown; receivedQuantity?: unknown; closedQuantity?: unknown }>;

const units = (value: unknown) => BigInt(normalizeDecimal(String(value || "0"), { precision: 24, scale: 6 }).replace(".", ""));
function text(value: bigint): string {
  const digits = value.toString().padStart(7, "0");
  return `${digits.slice(0, -6)}.${digits.slice(-6)}`;
}
const remaining = (line: Progress) => units(line.baseQuantity) - units(line.receivedQuantity) - units(line.closedQuantity);

export const exceedsOrder = (line: Progress) => remaining(line) < 0n;
export function pendingQuantity(line: Progress): string { const value = remaining(line); return text(value > 0n ? value : 0n); }
export const addQuantity = (left: unknown, right: unknown) => text(units(left) + units(right));
export const isPositive = (value: unknown) => units(value) > 0n;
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
