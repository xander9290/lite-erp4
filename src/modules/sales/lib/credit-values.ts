import { normalizeDecimal } from "@/lib/orm/decimal";
import { quantityUnits } from "@/modules/product/lib/quantities";

const cents = (value: string) => BigInt(normalizeDecimal(value, { precision: 38, scale: 2 }).replace(".", ""));
function text(value: bigint) {
  const digits = (value < 0n ? -value : value).toString().padStart(3, "0");
  return `${value < 0n ? "-" : ""}${digits.slice(0, -2)}.${digits.slice(-2)}`;
}

/** What is left of the limit; negative when it was already exceeded. Exact, in cents. */
export const creditAvailable = (limit: string, used: string) => text(cents(limit) - cents(used));
/** Using exactly what is left is allowed. */
export const exceedsCredit = (total: string, limit: string, used: string) => cents(total) > cents(limit) - cents(used);

/** Part of the line totals that was closed without delivering: it is not owed. Rounded down, never forgiving more. */
export const closedAmount = (lines: readonly Readonly<{ total: string; baseQuantity: string; closedQuantity: string }>[]) => text(lines.reduce((sum, line) => {
  const ordered = quantityUnits(line.baseQuantity);
  return ordered > 0n ? sum + cents(line.total) * quantityUnits(line.closedQuantity) / ordered : sum;
}, 0n));

type OrderDebt = Readonly<{ credit: boolean; total: string; collected: string; invoiceBalance: string; closed: Parameters<typeof closedAmount>[0] }>;
/** A credit order owes all it agreed; a cash order, only its unpaid invoices. Rounding never makes an order negative. */
export const creditUsed = (orders: readonly OrderDebt[]) => text(orders.reduce((sum, order) => {
  const owed = order.credit ? cents(order.total) - cents(closedAmount(order.closed)) - cents(order.collected) : cents(order.invoiceBalance);
  return sum + (owed > 0n ? owed : 0n);
}, 0n));
