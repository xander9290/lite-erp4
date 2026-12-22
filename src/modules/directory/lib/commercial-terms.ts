import "server-only";
import type { Prisma } from "@/generated/prisma/client";

/**
 * Conditions captured in the supplier's own form. Documents copy them on behalf of the user, so
 * they are read without the user's Directory permissions: callers must authorize the document first.
 */
export async function supplierConditions(tx: Prisma.TransactionClient, partnerId: string) {
  const supplier = await tx.directoryPartner.findUnique({ where: { id: partnerId }, select: {
    supplierPaymentTerm: { select: { name: true, days: true } }, supplierDiscount: true, minimumOrder: true, leadDays: true,
  } });
  // In the order they were captured.
  const payments = await tx.directoryPartnerpayment.findMany({
    where: { partnerId, profile: "supplier" }, orderBy: { id: "asc" }, select: { name: true, days: true, discount: true, notes: true },
  });
  return {
    paymentTerms: supplier?.supplierPaymentTerm?.name ?? "Contado",
    paymentDays: supplier?.supplierPaymentTerm?.days ?? 0,
    discount: supplier?.supplierDiscount.toFixed(2) ?? "0.00",
    minimumOrder: supplier?.minimumOrder.toFixed(2) ?? "0.00",
    leadDays: supplier?.leadDays ?? null,
    payments: payments.map(payment => ({ ...payment, discount: payment.discount.toFixed(2) })),
  };
}

/** Same agreement for customers: the caller authorizes the document first. The limit is read live, never copied. */
export async function customerConditions(tx: Prisma.TransactionClient, partnerId: string) {
  const customer = await tx.directoryPartner.findUnique({ where: { id: partnerId }, select: {
    customerPaymentTerm: { select: { name: true, days: true } }, customerDiscount: true, customerCreditLimit: true, creditSuspended: true, saleUserId: true,
  } });
  return {
    paymentTerms: customer?.customerPaymentTerm?.name ?? "Contado",
    paymentDays: customer?.customerPaymentTerm?.days ?? 0,
    discount: customer?.customerDiscount.toFixed(2) ?? "0.00",
    creditLimit: customer?.customerCreditLimit?.toFixed(2) ?? "0.00",
    suspended: customer?.creditSuspended ?? false,
    agentId: customer?.saleUserId ?? null,
  };
}
