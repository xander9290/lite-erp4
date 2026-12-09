import { normalizeDecimal } from "@/lib/orm/decimal";

/** Pure presentation/calculation helper. A missing count is distinct from an explicit zero. */
export function countDifference(base: string | null | undefined, counted: string | null | undefined): string | null {
  if (base == null || counted == null || !counted.trim()) return null;
  const scaled = (value: string) => BigInt(normalizeDecimal(value, { precision: 24, scale: 6 }).replace(".", ""));
  const difference = scaled(counted) - scaled(base);
  const digits = (difference < 0n ? -difference : difference).toString().padStart(7, "0");
  return `${difference < 0n ? "-" : ""}${digits.slice(0, -6)}.${digits.slice(-6)}`;
}
