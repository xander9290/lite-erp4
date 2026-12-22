import "server-only";
import type { ModelContext } from "@/lib/orm";
import { recordCollections } from "@/modules/sales/lib/collections";
import { compareMoney, sumMoney, sumQuantities } from "./quantities";

/**
 * Tells the sales order what its confirmed invoices collected and still owe. Always calculated again
 * from the invoices, inside the transaction that changed one of them.
 */
export async function updateOrderBalance(tx: ModelContext["tx"], orderId: string) {
  const invoices = await tx.invoicingCustomerinvoice.findMany({ where: { orderId, state: "confirmed" }, select: { paidAmount: true, balance: true, dueDate: true } });
  const collectedAmount = sumMoney(invoices.map(invoice => invoice.paidAmount.toFixed(2))), invoiceBalance = sumMoney(invoices.map(invoice => invoice.balance.toFixed(2)));
  const due = invoices.flatMap(invoice => invoice.dueDate && invoice.balance.gt(0) ? [invoice.dueDate] : []).sort((a, b) => a.getTime() - b.getTime());
  await recordCollections(tx, orderId, { collectedAmount, invoiceBalance, firstDueDate: due[0] ?? null, settled: compareMoney(invoiceBalance, "0") === 0 && await fullyInvoiced(tx, orderId) });
}

/** Everything the order will ever deliver is in confirmed invoices. */
async function fullyInvoiced(tx: ModelContext["tx"], orderId: string) {
  const order = await tx.salesOrder.findUnique({ where: { id: orderId }, select: { state: true, salesOrderlineOrderIdRecords: { select: { id: true, deliveredQuantity: true } } } });
  if (order?.state !== "delivered") return false;
  const rows = await tx.invoicingCustomerinvoiceline.groupBy({ by: ["orderLineId"], _sum: { quantity: true }, where: { invoice: { orderId, state: "confirmed" } } });
  const invoiced = new Map(rows.map(row => [row.orderLineId, row._sum.quantity?.toFixed(6) ?? "0"]));
  return order.salesOrderlineOrderIdRecords.every(line => sumQuantities([invoiced.get(line.id)]) === line.deliveredQuantity.toFixed(6));
}
