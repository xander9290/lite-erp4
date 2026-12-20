import "server-only";
import type { Prisma } from "@/generated/prisma/client";

/**
 * Conditions captured in the supplier's own form. Documents copy them on behalf of the user, so
 * they are read without the user's Directory permissions: callers must authorize the document first.
 */
export async function supplierConditions(tx: Prisma.TransactionClient, partnerId: string) {
  const supplier = await tx.directoryPartner.findUnique({ where: { id: partnerId }, select: {
    supplierCreditDays: true, supplierDiscount: true, minimumOrder: true, leadDays: true,
  } });
  // In the order they were captured.
  const payments = await tx.directoryPartnerpayment.findMany({
    where: { partnerId, profile: "supplier" }, orderBy: { id: "asc" }, select: { name: true, days: true, discount: true, notes: true },
  });
  const days = supplier?.supplierCreditDays ?? 0;
  return {
    paymentTerms: days ? `Crédito a ${days} ${days === 1 ? "día" : "días"}` : "Contado",
    paymentDays: days,
    discount: supplier?.supplierDiscount.toFixed(2) ?? "0.00",
    minimumOrder: supplier?.minimumOrder.toFixed(2) ?? "0.00",
    leadDays: supplier?.leadDays ?? null,
    payments: payments.map(payment => ({ ...payment, discount: payment.discount.toFixed(2) })),
  };
}
