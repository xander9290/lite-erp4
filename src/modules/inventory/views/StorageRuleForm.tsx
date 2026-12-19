"use client";
import ModelForm from "@/components/modules/ModelForm";
import FormGroup from "@/components/ui/form/FormGroup";
import FieldText from "@/components/ui/form/FieldText";
import FieldMany2One from "@/components/ui/form/FieldMany2One";
import FieldBoolean from "@/components/ui/form/FieldBoolean";
import type { ModelClientConfig } from "@/lib/modules/config";

export default function StorageRuleForm({ config, id }: { config: ModelClientConfig; id?: string }) {
  return <ModelForm config={config} id={id}>
    <div className="col-span-full"><FieldText name="name" widget="header" /></div>
    <FormGroup legend="Regla de almacenamiento">
      <FieldMany2One name="companyId" direction="inline" />
      <FieldMany2One name="warehouseId" direction="inline" />
      <FieldMany2One name="productId" direction="inline" />
      <FieldMany2One name="categoryId" direction="inline" />
      <FieldMany2One name="destinationLocationId" direction="inline" />
      <FieldBoolean name="active" direction="inline" />
    </FormGroup>
    <FormGroup legend="Aplicación">
      <p>Selecciona un producto o una categoría. La regla de producto tiene prioridad; después se usa la categoría más cercana.</p>
      <p>Todo llega primero a Recepción. Desde el documento confirmado, Enviar a ubicación mueve lo pendiente a las ubicaciones internas indicadas. Sin regla permanece en Recepción.</p>
    </FormGroup>
  </ModelForm>;
}
