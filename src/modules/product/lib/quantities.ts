import { normalizeDecimal } from "@/lib/orm/decimal";

/** Browser-safe exact arithmetic of quantities in UdM (six decimals), shared by Compras and Ventas. */
export const quantityUnits = (value: unknown) => BigInt(normalizeDecimal(String(value || "0"), { precision: 24, scale: 6 }).replace(".", ""));
export function quantityText(value: bigint): string {
  const digits = (value < 0n ? -value : value).toString().padStart(7, "0");
  return `${value < 0n ? "-" : ""}${digits.slice(0, -6)}.${digits.slice(-6)}`;
}
export const addQuantity = (left: unknown, right: unknown) => quantityText(quantityUnits(left) + quantityUnits(right));
export const isPositive = (value: unknown) => quantityUnits(value) > 0n;
/** What is left after subtracting; never negative. */
export function remainingQuantity(total: unknown, ...taken: readonly unknown[]): string {
  const left = taken.reduce<bigint>((sum, value) => sum - quantityUnits(value), quantityUnits(total));
  return quantityText(left > 0n ? left : 0n);
}
export const smallerQuantity = (left: unknown, right: unknown) => quantityText(quantityUnits(left) < quantityUnits(right) ? quantityUnits(left) : quantityUnits(right));
