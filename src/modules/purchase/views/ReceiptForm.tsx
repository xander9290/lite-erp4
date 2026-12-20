"use client";

import { useWatch } from "react-hook-form";
import { FileText } from "lucide-react";
import { NavigationGuardLink } from "nextjs-nav-guard";
import ModelForm, { ModelExtensions } from "@/components/modules/ModelForm";
import FieldDate from "@/components/ui/form/FieldDate";
import FieldMany2One from "@/components/ui/form/FieldMany2One";
import FieldText from "@/components/ui/form/FieldText";
import FormGroup from "@/components/ui/form/FormGroup";
import type { ModelClientConfig } from "@/lib/modules/config";
import FieldQuantity from "@/modules/product/components/FieldQuantity";

/** Consultation only: receipts are created from the order. Inventory checks its own access. */
function ReceiptFields() {
  const operationId = useWatch({ name: "operationId" });
  return (
    <>
      <div className="col-span-full min-w-0">
        <FieldText name="name" widget="header" />
      </div>
      <FormGroup id="general" legend="Lo recibido">
        <FieldMany2One name="productId" readOnly direction="inline" />
        <FieldQuantity name="quantity" unit="uomId" readOnly direction="inline" />
        <FieldMany2One name="uomId" readOnly direction="inline" />
        <FieldText name="supplierDocument" readOnly direction="inline" />
      </FormGroup>
      <FormGroup id="information" legend="Origen">
        <FieldMany2One name="orderId" readOnly direction="inline" />
        <FieldDate name="receivedAt" type="datetime" readOnly direction="inline" />
        {typeof operationId === "string" && operationId ? (
          <NavigationGuardLink href={`/erp/inventory/operation/${encodeURIComponent(operationId)}`} className="btn btn-soft btn-primary btn-sm w-fit">
            <FileText size={16} aria-hidden="true" />
            Ver documento de inventario
          </NavigationGuardLink>
        ) : <p className="text-sm text-base-content/70">Es un servicio: no mueve existencias.</p>}
      </FormGroup>
      <ModelExtensions />
    </>
  );
}

export default function ReceiptForm({ config, id }: { config: ModelClientConfig; id?: string }) {
  return (
    <ModelForm config={config} id={id} density="compact">
      <ReceiptFields />
    </ModelForm>
  );
}
