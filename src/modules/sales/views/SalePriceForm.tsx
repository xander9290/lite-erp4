"use client";

import { useFormContext, useWatch } from "react-hook-form";
import ModelForm, { ModelExtensions } from "@/components/modules/ModelForm";
import FieldBoolean from "@/components/ui/form/FieldBoolean";
import FieldDecimal from "@/components/ui/form/FieldDecimal";
import FieldMany2One from "@/components/ui/form/FieldMany2One";
import FieldText from "@/components/ui/form/FieldText";
import FormGroup from "@/components/ui/form/FormGroup";
import type { ModelClientConfig } from "@/lib/modules/config";

export default function SalePriceForm({ config, id }: { config: ModelClientConfig; id?: string }) {
  return (
    <ModelForm config={config} id={id} density="compact">
      <SalePriceFields />
    </ModelForm>
  );
}

function SalePriceFields() {
  const { setValue } = useFormContext();
  const packagingId = useWatch({ name: "packagingId" });
  return (
    <>
      <div className="col-span-full min-w-0">
        <FieldText name="name" widget="header" placeholder="Nuevo precio" />
      </div>
      <FormGroup id="general" legend="Producto y precio">
        <FieldMany2One name="productId" direction="inline" onChange={() => setValue("packagingId", null, { shouldDirty: true })} />
        <FieldMany2One name="packagingId" placeholder="Por unidad" direction="inline" />
        <FieldText name="name" placeholder="Público, Mayoreo…" direction="inline" />
        <FieldDecimal name="price" label={packagingId ? "Por empaque" : "Por unidad"} direction="inline" />
        <FieldBoolean name="isDefault" direction="inline" />
        <FieldBoolean name="active" direction="inline" />
      </FormGroup>
      <FormGroup id="help" legend="Cómo se usa">
        <p className="text-sm text-base-content/70">
          Precio en MXN sin impuestos. El pedido propone el predeterminado y permite elegir los demás. Hay un solo
          predeterminado por producto y empaque: al marcar otro, sustituye al anterior. Si un empaque no tiene un precio
          con ese nombre, se calcula con el precio por unidad. Los comparten las sucursales de la misma matriz.
        </p>
      </FormGroup>
      {/* Campos que otros módulos añaden a este modelo (extensiones). */}
      <ModelExtensions />
    </>
  );
}
