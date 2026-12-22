import { compareDecimals, normalizeDecimal } from "@/lib/orm/decimal";
import { packagedPrice } from "@/modules/product/lib/amounts";

/** Price per unit of one list, from a minimum quantity of units. */
export type PriceRow = Readonly<{ pricelistId: string; name: string; isDefault: boolean; minQuantity: string; price: string }>;
/** `price` is null while the quantity does not reach the first step of the list, which starts at `from`. */
export type PriceChoice = Readonly<{ pricelistId: string; name: string; price: string | null; from: string }>;
export type PriceChoices = Readonly<{ choices: readonly PriceChoice[]; proposal: string | null }>;

const exact = (value: string) => normalizeDecimal(value, { precision: 38, scale: 6 });
/** Default list first, then by name and quantity. */
export const sortPrices = <T extends PriceRow>(rows: readonly T[]): T[] => [...rows].sort((a, b) =>
  Number(b.isDefault) - Number(a.isDefault) || a.name.localeCompare(b.name, "es") || compareDecimals(exact(a.minQuantity), exact(b.minQuantity)));

/**
 * What each list charges for a quantity. A packaging counts its units and costs the unit price times
 * its contents. The customer's list is proposed; without a price there, the default one; otherwise nothing.
 * Null while the quantity is still incomplete.
 */
export function priceChoices(rows: readonly PriceRow[], customerListId: string | null, quantity: string, packagingQuantity: string): PriceChoices | null {
  let units: string;
  try { units = packagedPrice(exact(quantity), exact(packagingQuantity)); } catch { return null; }
  if (compareDecimals(units, "0") <= 0) return null;
  const lists = new Map<string, PriceRow[]>();
  for (const row of sortPrices(rows)) lists.set(row.pricelistId, [...lists.get(row.pricelistId) ?? [], row]);
  const choices = [...lists.values()].map((steps): PriceChoice => {
    const reached = steps.filter(step => compareDecimals(exact(step.minQuantity), units) <= 0).at(-1);
    return { pricelistId: steps[0].pricelistId, name: steps[0].name, from: steps[0].minQuantity, price: reached ? packagedPrice(reached.price, packagingQuantity) : null };
  });
  const priceOf = (id: string | null | undefined) => choices.find(choice => choice.pricelistId === id)?.price ?? null;
  return { choices, proposal: priceOf(customerListId) ?? priceOf(rows.find(row => row.isDefault)?.pricelistId) };
}
