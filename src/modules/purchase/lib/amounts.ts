import { normalizeDecimal } from "@/lib/orm/decimal";

/** Tax as it was when the line was captured. `amount` is a percentage or an MXN quota per unit. */
export type TaxSnapshot = Readonly<{ name: string; kind: string; nature: string; factor: string; amount: string; recoverable: boolean }>;
export type LineInput = Readonly<{ quantity: string; packagingQuantity: string; unitPrice: string; discount: string; taxes: readonly TaxSnapshot[]; applyTaxes: boolean }>;
export type LineAmounts = Readonly<{ baseQuantity: string; subtotal: string; taxAmount: string; withheldAmount: string; total: string; unitCost: string }>;

const scaled = (value: string, scale: number) => BigInt(normalizeDecimal(value, { precision: 38, scale }).replace(".", ""));
/** Non-negative integer division, halves up. */
const divide = (value: bigint, divisor: bigint) => (value + divisor / 2n) / divisor;
function text(value: bigint, scale: number): string {
  const digits = (value < 0n ? -value : value).toString().padStart(scale + 1, "0");
  return `${value < 0n ? "-" : ""}${digits.slice(0, -scale)}.${digits.slice(-scale)}`;
}

/** Browser and server share this exact calculation; only the server's result is stored. */
export function computeLine({ quantity, packagingQuantity, unitPrice, discount, taxes, applyTaxes }: LineInput): LineAmounts {
  const ordered = scaled(quantity, 6), contains = scaled(packagingQuantity, 6), price = scaled(unitPrice, 6), percent = scaled(discount, 2);
  if (ordered <= 0n || contains <= 0n) throw new Error("La cantidad debe ser mayor que cero.");
  if (price < 0n || percent < 0n || percent > 10000n) throw new Error("Revisa el precio y el descuento.");
  if (ordered * contains % 1000000n !== 0n) throw new Error("La cantidad supera la precisión admitida.");
  const base = ordered * contains / 1000000n;
  const subtotal = divide(ordered * price * (10000n - percent), 10n ** 14n);
  const charge = (tax: TaxSnapshot, taxable: bigint) =>
    tax.factor === "exempt" ? 0n : tax.factor === "fixed" ? divide(base * scaled(tax.amount, 6), 10n ** 10n) : divide(taxable * scaled(tax.amount, 6), 10n ** 8n);
  const applied = applyTaxes ? taxes : [];
  const excise = applied.filter(tax => tax.kind === "ieps" && tax.nature === "transfer").reduce((sum, tax) => sum + charge(tax, subtotal), 0n);
  let transferred = 0n, withheld = 0n, nonRecoverable = 0n;
  for (const tax of applied) {
    // Transferred VAT is charged on the price plus IEPS; the rest, on the price alone.
    const amount = charge(tax, tax.kind === "iva" && tax.nature === "transfer" ? subtotal + excise : subtotal);
    if (tax.nature === "withholding") { withheld += amount; continue; }
    transferred += amount;
    if (!tax.recoverable) nonRecoverable += amount;
  }
  return {
    baseQuantity: text(base, 6), subtotal: text(subtotal, 2), taxAmount: text(transferred, 2), withheldAmount: text(withheld, 2),
    total: text(subtotal + transferred - withheld, 2), unitCost: text(divide((subtotal + nonRecoverable) * 10n ** 10n, base), 6),
  };
}

export type OrderTotals = Readonly<{ subtotal: string; taxTotal: string; withheldTotal: string; total: string }>;
export function sumLines(lines: readonly Pick<LineAmounts, "subtotal" | "taxAmount" | "withheldAmount" | "total">[]): OrderTotals {
  const sum = (field: "subtotal" | "taxAmount" | "withheldAmount" | "total") => text(lines.reduce((total, line) => total + scaled(line[field], 2), 0n), 2);
  return { subtotal: sum("subtotal"), taxTotal: sum("taxAmount"), withheldTotal: sum("withheldAmount"), total: sum("total") };
}

/** Exact price of a packaging from the price of one unit. */
export function packagedPrice(unitPrice: string, packagingQuantity: string): string {
  return text(divide(scaled(unitPrice, 6) * scaled(packagingQuantity, 6), 1000000n), 6);
}

/** Discount over a whole amount, rounded to cents; both parts always add up to it. */
export function discountAmount(amount: string, percent: string) {
  const whole = scaled(amount, 2), saving = divide(whole * scaled(percent, 2), 10000n);
  return { saving: text(saving, 2), net: text(whole - saving, 2) };
}

/** The snapshot travels as text; anything unreadable counts as without taxes and is never guessed. */
export function parseTaxes(value: unknown): TaxSnapshot[] {
  if (typeof value !== "string" || !value) return [];
  try { const taxes: unknown = JSON.parse(value); return Array.isArray(taxes) ? taxes as TaxSnapshot[] : []; } catch { return []; }
}
