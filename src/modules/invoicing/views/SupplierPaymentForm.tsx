"use client";

import { InvoicingSupplierpaymentActions as actions } from "@/generated/orm/actions/invoicing/InvoicingSupplierpayment.actions";
import type { ModelClientConfig } from "@/lib/modules/config";
import PaymentForm from "./PaymentForm";

const side = { party: "supplierId", document: "pago", settled: "pagan", actions } as const;

export default function SupplierPaymentForm(props: { config: ModelClientConfig; id?: string }) {
  return <PaymentForm {...props} side={side} />;
}
