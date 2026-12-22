import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { ModelValidationError, type ModelContext } from "@/lib/orm";
import { customerConditions } from "@/modules/directory/lib/commercial-terms";
import { closedAmount, creditAvailable, exceedsCredit } from "./credit-values";

type Values = Readonly<Record<string, unknown>>;

/**
 * Credit belongs to the contact, so orders of every branch count; only the sum is published.
 * Until customer invoices exist, a credit order uses the limit from its confirmation, also after
 * its delivery; what was cancelled or closed without delivering is released.
 */
export async function customerCredit(tx: Prisma.TransactionClient, customerId: string, exceptOrderId?: string) {
  const conditions = await customerConditions(tx, customerId);
  const where: Prisma.SalesOrderWhereInput = { customerId, state: { in: ["confirmed", "partial", "delivered"] }, paymentMode: "credit", ...(exceptOrderId ? { id: { not: exceptOrderId } } : {}) };
  const { _sum } = await tx.salesOrder.aggregate({ where, _sum: { total: true } });
  const closed = await tx.salesOrderline.findMany({ where: { closedQuantity: { gt: 0 }, order: where }, select: { total: true, baseQuantity: true, closedQuantity: true } });
  const used = creditAvailable(_sum.total?.toFixed(2) ?? "0.00", closedAmount(closed.map(line => ({ total: line.total.toFixed(2), baseQuantity: line.baseQuantity.toFixed(6), closedQuantity: line.closedQuantity.toFixed(6) }))));
  return { ...conditions, used, available: creditAvailable(conditions.creditLimit, used) };
}

/**
 * True when the order exceeds the limit and needs an authorization. Without credit, or suspended,
 * nobody can authorize it here: it is sold as cash or the contact changes first.
 * Simultaneous confirmations are covered by the Serializable transaction of the action.
 */
export async function needsAuthorization(record: Values & { id?: string }, context: Pick<ModelContext, "tx">): Promise<boolean> {
  if (record.paymentMode !== "credit") return false;
  const credit = await customerCredit(context.tx, String(record.customerId), record.id);
  if (credit.suspended) throw new ModelValidationError("El crédito del cliente está suspendido.", { paymentMode: "Vende de contado, o pide a un Administrador que reactive su crédito en el contacto." });
  if (credit.paymentDays <= 0) throw new ModelValidationError("El cliente no tiene crédito.", { paymentMode: "Vende de contado, o asígnale términos de pago y límite en el contacto." });
  return exceedsCredit(String(record.total), credit.creditLimit, credit.used);
}
