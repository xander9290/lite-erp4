"use client";

import { useWatch } from "react-hook-form";
import FieldMany2One from "@/components/ui/form/FieldMany2One";
import { Inserter } from "@/components/ui/form/insertions/Insertions";
import type { ModelClientConfig } from "@/lib/modules/config";

/** Next to the other sale conditions of a customer, with the same permissions as its discount. */
export default function PartnerPriceList({ config }: { config: ModelClientConfig }) {
  const isCustomer = useWatch({ name: "isCustomer" }), policy = config.fieldAccess?.customerDiscount;
  if (isCustomer !== true || policy?.noRead) return null;
  return (
    <Inserter target="group:saleInfo" position="inside">
      <FieldMany2One name="salePriceListId" placeholder="Predeterminado" readOnly={policy?.noWrite} direction="inline" />
    </Inserter>
  );
}
