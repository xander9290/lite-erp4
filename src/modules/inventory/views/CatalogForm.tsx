"use client";

import { useWatch } from "react-hook-form";
import ModelForm, { ModelExtensions } from "@/components/modules/ModelForm";
import ModelRelatedLinks, { ModelRelationLink } from "@/components/modules/ModelRelatedLinks";
import FormGroup from "@/components/ui/form/FormGroup";
import FieldText from "@/components/ui/form/FieldText";
import FieldSelect from "@/components/ui/form/FieldSelect";
import FieldMany2One from "@/components/ui/form/FieldMany2One";
import FieldBoolean from "@/components/ui/form/FieldBoolean";
import type { ModelClientConfig } from "@/lib/modules/config";

function FlowConfiguration() {
  const receipt = useWatch({ name: "type" }) === "receipt";
  return <FormGroup legend="Configuración del flujo">
    <FieldSelect name="type" direction="inline" />
    <FieldSelect name="backorderPolicy" direction="inline" />
    <FieldMany2One name="sourceLocationId" direction="inline" />
    <FieldMany2One name="destinationLocationId" direction="inline" invisible={receipt} />
    {receipt && <p className="text-sm text-base-content/70">El destino de las compras es la ubicación de tipo Recepción del almacén; permanece no disponible hasta su revisión.</p>}
  </FormGroup>;
}

/** Operation types split capture by purpose; locations keep one general group. */
export default function CatalogForm({ config, id }: { config: ModelClientConfig; id?: string }) {
  const operationType = config.id === "inventory.operationtype";
  return <ModelForm config={config} id={id}>
    {!operationType && <ModelRelatedLinks><ModelRelationLink name="childIds" label="Sububicaciones" /></ModelRelatedLinks>}
    <div className="col-span-full min-w-0"><FieldText name="name" widget="header" /></div>
    <FormGroup id="general" legend="Datos generales">
      <FieldText name="name" direction="inline" />
      {operationType && <FieldText name="code" direction="inline" />}
      {!operationType && <FieldSelect name="type" direction="inline" />}
      <FieldMany2One name="companyId" direction="inline" />
      <FieldMany2One name="warehouseId" direction="inline" />
      {!operationType && <FieldMany2One name="parentId" direction="inline" />}
      <FieldBoolean name="active" direction="inline" />
    </FormGroup>
    {operationType ? <FlowConfiguration /> : <FormGroup legend="Organización de la ubicación">
      <FieldText name="fullPath" mode="display" direction="inline" />
      <p className="text-sm text-base-content/70">Las agrupaciones organizan sububicaciones y no almacenan mercancía. Recepción y Cuarentena conservan su bloqueo, independientemente de su ubicación principal. Máximo cuatro niveles.</p>
    </FormGroup>}
    <ModelExtensions />
  </ModelForm>;
}
