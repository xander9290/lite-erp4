import { discountAmount } from "./amounts";

export type PaymentOption = Readonly<{ name: string; days: number; discount: string; notes: string | null }>;

/** The option covers the whole document, taxes included. */
export function paymentAmounts(total: string, discount: string) {
  const { saving, net } = discountAmount(total, discount);
  return { saving, amount: net };
}

/** Calendar days as YYYY-MM-DD, without time zones. */
export function addDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Today in the server's timezone. */
export function today(): string {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** `from` is the confirmation day for an order; a supplier invoice will pass its own date. */
export function paymentPlan<T extends PaymentOption>(options: readonly T[], total: string, from: string | null) {
  return options.map(option => ({ ...option, ...paymentAmounts(total, option.discount), dueDate: from ? addDays(from, option.days) : null }));
}
