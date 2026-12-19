import { normalizeDecimal } from "@/lib/orm/decimal";

export type PackagingRow = Readonly<{ id?: string; name: string; quantity: string; barcode: string | null; active: boolean }>;

const units = (value: string) => BigInt(normalizeDecimal(value, { precision: 24, scale: 6 }).replace(".", ""));

/** Exact: a packaging must hold a whole number of the unit's smallest increment. */
export function isStepMultiple(quantity: string, step: string): boolean {
  const amount = units(quantity), increment = units(step);
  return amount > 0n && increment > 0n && amount % increment === 0n;
}

/** Index of the first name already used by an earlier row, ignoring case; -1 without repeats. */
export function repeatedPackagingName(rows: readonly Pick<PackagingRow, "name">[]): number {
  const seen = new Set<string>();
  return rows.findIndex(row => {
    const name = row.name.trim().toLocaleLowerCase("es");
    if (seen.has(name)) return true;
    seen.add(name);
    return false;
  });
}

/** Printed spaces only separate digit groups; they are never scanned. */
export const compactBarcode = (value: unknown) => typeof value === "string" ? value.replace(/\s+/g, "") : value;
