import { packagedPrice } from "@/modules/product/lib/amounts";

export type PriceRow = Readonly<{ name: string; packagingId: string | null; price: string; isDefault: boolean }>;
export type PriceOption = { name: string; price: string; isDefault: boolean; calculated: boolean };

/**
 * Prices offered for a product, or for one packaging: its own first, and the unit prices whose name
 * it lacks, multiplied by its contents. Exactly one is the proposal, and it comes first.
 */
export function priceOptions(rows: readonly PriceRow[], packagingId: string | null, packagingQuantity: string): PriceOption[] {
  const key = (name: string) => name.toLocaleLowerCase("es");
  const own = rows.filter(row => row.packagingId === packagingId), names = new Set(own.map(row => key(row.name)));
  const options = [
    ...own.map(row => ({ name: row.name, price: row.price, isDefault: row.isDefault, calculated: false })),
    ...(packagingId ? rows.filter(row => row.packagingId === null && !names.has(key(row.name))) : [])
      .map(row => ({ name: row.name, price: packagedPrice(row.price, packagingQuantity), isDefault: row.isDefault, calculated: true })),
  ];
  options.sort((a, b) => a.name.localeCompare(b.name, "es"));
  const proposal = options.find(option => option.isDefault && !option.calculated) ?? options.find(option => option.isDefault) ?? options[0];
  return options.map(option => ({ ...option, isDefault: option === proposal })).sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
}
