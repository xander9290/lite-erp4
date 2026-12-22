import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { ModelValidationError, type ModelContext } from "@/lib/orm";
import { customerConditions } from "@/modules/directory/lib/commercial-terms";
import { creditAvailable, creditUsed, exceedsCredit } from "./credit-values";
import { today } from "./dates";

type Values = Readonly<Record<string, unknown>>;

/**
 * Credit belongs to the contact, so orders of every branch count; only the sum is published.
 * Used: what credit orders still owe from their confirmation (invoiced or not), plus the unpaid
 * invoices of cash orders. Collections, cancellations and quantities closed without delivering release it.
 */
export async function customerCredit(tx: Prisma.TransactionClient, customerId: string, exceptOrderId?: string) {
  const conditions = await customerConditions(tx, customerId);
  const orders = await tx.salesOrder.findMany({
    where: {
      customerId, state: { in: ["confirmed", "partial", "delivered"] }, collectionState: { not: "paid" },
      OR: [{ paymentMode: "credit" }, { invoiceBalance: { gt: 0 } }], ...(exceptOrderId ? { id: { not: exceptOrderId } } : {}),
    },
    select: {
      paymentMode: true, total: true, collectedAmount: true, invoiceBalance: true, firstDueDate: true,
      salesOrderlineOrderIdRecords: { where: { closedQuantity: { gt: 0 } }, select: { total: true, baseQuantity: true, closedQuantity: true } },
    },
  });
  const used = creditUsed(orders.map(order => ({
    credit: order.paymentMode === "credit", total: order.total.toFixed(2), collected: order.collectedAmount.toFixed(2), invoiceBalance: order.invoiceBalance.toFixed(2),
    closed: order.salesOrderlineOrderIdRecords.map(line => ({ total: line.total.toFixed(2), baseQuantity: line.baseQuantity.toFixed(6), closedQuantity: line.closedQuantity.toFixed(6) })),
  })));
  const day = today(), overdue = orders.some(order => order.firstDueDate !== null && order.firstDueDate.toISOString().slice(0, 10) < day);
  return { ...conditions, used, available: creditAvailable(conditions.creditLimit, used), overdue };
}

export const authorizationMessages = {
  limit: "El pedido supera el crédito disponible del cliente.",
  overdue: "El cliente tiene facturas vencidas.",
} as const;

/**
 * Why a credit order needs an authorization, or null. Without credit, or suspended,
 * nobody can authorize it here: it is sold as cash or the contact changes first.
 * Simultaneous confirmations are covered by the Serializable transaction of the action.
 */
export async function needsAuthorization(record: Values & { id?: string }, context: Pick<ModelContext, "tx">): Promise<keyof typeof authorizationMessages | null> {
  if (record.paymentMode !== "credit") return null;
  const credit = await customerCredit(context.tx, String(record.customerId), record.id);
  if (credit.suspended) throw new ModelValidationError("El crédito del cliente está suspendido.", { paymentMode: "Vende de contado, o pide a un Administrador que reactive su crédito en el contacto." });
  if (credit.paymentDays <= 0) throw new ModelValidationError("El cliente no tiene crédito.", { paymentMode: "Vende de contado, o asígnale términos de pago y límite en el contacto." });
  if (credit.overdue) return "overdue";
  return exceedsCredit(String(record.total), credit.creditLimit, credit.used) ? "limit" : null;
}
