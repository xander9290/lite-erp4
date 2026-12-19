"use client";

import ModelForm, { ModelExtensions } from "@/components/modules/ModelForm";
import FormGroup from "@/components/ui/form/FormGroup";
import FieldBoolean from "@/components/ui/form/FieldBoolean";
import FieldMany2One from "@/components/ui/form/FieldMany2One";
import FieldText from "@/components/ui/form/FieldText";
import type { ModelClientConfig } from "@/lib/modules/config";
import type { FormValues } from "@/lib/orm/model";
import type { Warehouse } from "../models/warehouse";

type Values = FormValues<typeof Warehouse>;

/**
 * Vista expulsada con eject:view: edita libremente la maquetación.
 * ModelForm aporta carga, guardado, recarga, breadcrumbs, historial y eliminación.
 */
export default function WarehouseForm({ config, id }: { config: ModelClientConfig; id?: string }) {
  return (
    <ModelForm config={config} id={id}>
      <div className="col-span-full min-w-0"><FieldText<Values> name="name" widget="header" /></div>
      <FormGroup legend="Datos generales">
        <FieldText<Values> name="name" direction="inline" />
        <FieldText<Values> name="code" direction="inline" />
        <FieldMany2One<Values> name="companyId" direction="inline" />
        <FieldBoolean<Values> name="active" direction="inline" />
      </FormGroup>
      <FormGroup legend="Recepción del almacén">
        <p className="text-sm text-base-content/70">Crea una ubicación de tipo Recepción para este almacén. Las entradas quedan allí, pendientes de revisión y sin disponibilidad para venta o consumo; después se trasladan a una ubicación interna o a Cuarentena.</p>
      </FormGroup>
      {/* Campos que otros módulos añaden a este modelo (extensiones). */}
      <ModelExtensions />
    </ModelForm>
  );
}
