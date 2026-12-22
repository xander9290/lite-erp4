import "server-only";
import type { ModelContext } from "@/lib/orm";

export type Collections = Readonly<{ collectedAmount: string; invoiceBalance: string; firstDueDate: Date | null; settled: boolean }>;

/** Written by whoever invoices the order; Ventas does not know invoices, only what they add up to. */
export async function recordCollections(tx: ModelContext["tx"], orderId: string, { settled, ...values }: Collections) {
  const collectionState = settled ? "paid" : Number(values.collectedAmount) > 0 ? "partial" : "pending";
  await tx.salesOrder.update({ where: { id: orderId }, data: { ...values, collectionState } });
}
