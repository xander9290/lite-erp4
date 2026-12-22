"use client";

import { InvoicingCustomerpaymentActions as actions } from "@/generated/orm/actions/invoicing/InvoicingCustomerpayment.actions";
import type { ModelClientConfig } from "@/lib/modules/config";
import PaymentForm from "./PaymentForm";

const side = { party: "customerId", document: "cobro", settled: "cobran", actions } as const;

export default function CustomerPaymentForm(props: { config: ModelClientConfig; id?: string }) {
  return <PaymentForm {...props} side={side} />;
}
