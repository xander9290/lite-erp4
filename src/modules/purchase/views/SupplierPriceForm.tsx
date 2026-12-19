"use client";

import { useFormContext, useWatch } from "react-hook-form";
import ModelForm, { ModelExtensions } from "@/components/modules/ModelForm";
import FieldBoolean from "@/components/ui/form/FieldBoolean";
import FieldDecimal from "@/components/ui/form/FieldDecimal";
import FieldMany2One from "@/components/ui/form/FieldMany2One";
import FieldText from "@/components/ui/form/FieldText";
import FormGroup from "@/components/ui/form/FormGroup";
import type { ModelClientConfig } from "@/lib/modules/config";

export default function SupplierPriceForm({ config, id }: { config: ModelClientConfig; id?: string }) {
  return (
    <ModelForm config={config} id={id} density="compact">
      <SupplierPriceFields />
    </ModelForm>
  );
}

function SupplierPriceFields() {
  const { setValue } = useFormContext();
  const packagingId = useWatch({ name: "packagingId" });
  return (
    <>
      <FormGroup id="general" legend="Proveedor y producto">
        <FieldMany2One name="supplierId" direction="inline" />
        <FieldMany2One name="productId" direction="inline" onChange={() => setValue("packagingId", null, { shouldDirty: true })} />
        <FieldMany2One name="packagingId" placeholder="Por unidad" direction="inline" />
        <FieldText name="supplierCode" label="Su código" direction="inline" />
      </FormGroup>
      <FormGroup id="price" legend="Precio">
        <FieldDecimal name="price" label={packagingId ? "Por empaque" : "Por unidad"} direction="inline" />
        <FieldBoolean name="active" direction="inline" />
        <p className="text-sm text-base-content/70">
          Precio en MXN sin impuestos. La orden lo propone al elegir el producto y puede cambiarse ahí. Si un empaque no
          tiene precio propio, se calcula con el precio por unidad. Lo comparten las sucursales de la misma matriz.
        </p>
      </FormGroup>
      {/* Campos que otros módulos añaden a este modelo (extensiones). */}
      <ModelExtensions />
    </>
  );
}
