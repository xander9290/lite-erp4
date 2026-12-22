"use client";

import ModelForm, { ModelExtensions } from "@/components/modules/ModelForm";
import FieldBoolean from "@/components/ui/form/FieldBoolean";
import FieldDecimal from "@/components/ui/form/FieldDecimal";
import FieldMany2One from "@/components/ui/form/FieldMany2One";
import FormGroup from "@/components/ui/form/FormGroup";
import type { ModelClientConfig } from "@/lib/modules/config";
import FieldQuantity from "@/modules/product/components/FieldQuantity";

export default function SalePriceForm({ config, id }: { config: ModelClientConfig; id?: string }) {
  return (
    <ModelForm config={config} id={id} density="compact">
      <FormGroup id="general" legend="Producto y precio">
        <FieldMany2One name="productId" direction="inline" />
        <FieldMany2One name="pricelistId" direction="inline" />
        <FieldQuantity name="minQuantity" product="productId" direction="inline" />
        <FieldDecimal name="price" direction="inline" />
        <FieldBoolean name="active" direction="inline" />
      </FormGroup>
      <FormGroup id="help" legend="Cómo se usa">
        <p className="text-sm text-base-content/70">
          Precio en MXN por unidad, sin impuestos, desde la cantidad mínima. El pedido propone el asignado al cliente o,
          si no hay, el predeterminado. También se capturan juntos en el producto, pestaña Venta. Los comparten las
          sucursales de la misma matriz.
        </p>
      </FormGroup>
      {/* Campos que otros módulos añaden a este modelo (extensiones). */}
      <ModelExtensions />
    </ModelForm>
  );
}
