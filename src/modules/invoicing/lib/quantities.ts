import { normalizeDecimal } from "@/lib/orm/decimal";

/** Browser-safe exact arithmetic for invoice lines, in the product's unit (six decimals). */
const units = (value: unknown, scale = 6) => BigInt(normalizeDecimal(String(value || "0"), { precision: 38, scale }).replace(".", ""));
function text(value: bigint, scale: number): string {
  const digits = (value < 0n ? -value : value).toString().padStart(scale + 1, "0");
  return `${value < 0n ? "-" : ""}${digits.slice(0, -scale)}.${digits.slice(-scale)}`;
}

/** Price of one unit when the order priced a packaging; halves up, six decimals. */
export function pricePerUnit(price: unknown, perPackage: unknown): string {
  const each = units(perPackage);
  if (each <= 0n) throw new Error("El empaque necesita una cantidad positiva.");
  return text((units(price) * 1000000n * 2n + each) / (each * 2n), 6);
}

/** What was received and is not yet in another invoice. */
export function invoiceable(received: unknown, invoiced: unknown): string {
  const left = units(received) - units(invoiced);
  return text(left > 0n ? left : 0n, 6);
}

export const exceeds = (quantity: unknown, available: unknown) => units(quantity) > units(available);
export const sumQuantities = (values: readonly unknown[]) => text(values.reduce<bigint>((sum, value) => sum + units(value), 0n), 6);
export const isPositive = (value: unknown) => units(value) > 0n;

/** Supplier's total minus the calculated one, in cents. Zero means both agree. */
export const difference = (supplierTotal: unknown, total: unknown) => text(units(supplierTotal, 2) - units(total, 2), 2);

/** Money in MXN, two decimals, exact. */
export const addMoney = (a: unknown, b: unknown) => text(units(a, 2) + units(b, 2), 2);
export const subtractMoney = (a: unknown, b: unknown) => text(units(a, 2) - units(b, 2), 2);
export const sumMoney = (values: readonly unknown[]) => text(values.reduce<bigint>((sum, value) => sum + units(value, 2), 0n), 2);
export const compareMoney = (a: unknown, b: unknown) => { const x = units(a, 2), y = units(b, 2); return x < y ? -1 : x > y ? 1 : 0; };
export const minMoney = (a: unknown, b: unknown) => compareMoney(a, b) <= 0 ? text(units(a, 2), 2) : text(units(b, 2), 2);
/** Payment state from what was paid and what is left. */
export const paymentStateOf = (paid: unknown, balance: unknown) => units(balance, 2) === 0n ? "paid" : units(paid, 2) > 0n ? "partial" : "pending";
