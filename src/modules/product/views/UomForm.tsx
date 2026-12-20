"use client";

import ModelForm, { ModelExtensions } from "@/components/modules/ModelForm";
import FieldBoolean from "@/components/ui/form/FieldBoolean";
import FieldDecimal from "@/components/ui/form/FieldDecimal";
import FieldText from "@/components/ui/form/FieldText";
import FormGroup from "@/components/ui/form/FormGroup";
import type { ModelClientConfig } from "@/lib/modules/config";
import type { FormValues } from "@/lib/orm/model";
import type { Uom } from "../models/uom";

type Values = FormValues<typeof Uom>;

export default function UomForm({ config, id }: { config: ModelClientConfig; id?: string }) {
  return (
    <ModelForm config={config} id={id} density="compact">
      <div className="col-span-full min-w-0">
        <FieldText<Values> name="name" widget="header" placeholder="Nueva unidad de medida" />
      </div>
      <FormGroup id="general" legend="Datos generales">
        <FieldText<Values> name="name" direction="inline" />
        <FieldText<Values> name="code" direction="inline" />
        <FieldText<Values> name="symbol" direction="inline" />
        <FieldText<Values> name="satCode" direction="inline" placeholder="H87" />
        <FieldBoolean<Values> name="active" direction="inline" />
      </FormGroup>
      <FormGroup id="precision" legend="Cantidades permitidas">
        <FieldDecimal<Values> name="quantityStep" decimals={0} direction="inline" />
        <p className="text-sm text-base-content/70">
          Incremento mínimo que admiten los documentos: 1 para piezas enteras, 0.001 para milésimas o 0.25 para
          cuartos. Con movimientos registrados sólo puede hacerse más fino.
        </p>
      </FormGroup>
      {/* Campos que otros módulos añaden a este modelo (extensiones). */}
      <ModelExtensions />
    </ModelForm>
  );
}
