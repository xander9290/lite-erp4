"use client";

import { useWatch } from "react-hook-form";
import ModelForm, { ModelExtensions } from "@/components/modules/ModelForm";
import FieldBoolean from "@/components/ui/form/FieldBoolean";
import FieldDecimal from "@/components/ui/form/FieldDecimal";
import FieldSelect from "@/components/ui/form/FieldSelect";
import FieldText from "@/components/ui/form/FieldText";
import FormGroup from "@/components/ui/form/FormGroup";
import type { ModelClientConfig } from "@/lib/modules/config";
import type { FormValues } from "@/lib/orm/model";
import type { Tax } from "../models/tax";

type Values = FormValues<typeof Tax>;

export default function TaxForm({ config, id }: { config: ModelClientConfig; id?: string }) {
  return (
    <ModelForm config={config} id={id} density="compact">
      <TaxFields />
    </ModelForm>
  );
}

function TaxFields() {
  const factor = useWatch<Values>({ name: "factor" });
  const nature = useWatch<Values>({ name: "nature" });
  const scope = useWatch<Values>({ name: "scope" });
  const recoverableApplies = nature === "transfer" && scope !== "sale";
  return (
    <>
      <div className="col-span-full min-w-0">
        <FieldText<Values> name="name" widget="header" placeholder="Nuevo impuesto" />
      </div>
      <FormGroup id="general" legend="Datos generales">
        <FieldText<Values> name="name" direction="inline" />
        <FieldSelect<Values> name="kind" direction="inline" />
        <FieldSelect<Values> name="nature" direction="inline" />
        <FieldSelect<Values> name="scope" direction="inline" />
        <FieldBoolean<Values> name="active" direction="inline" />
      </FormGroup>
      <FormGroup id="calculation" legend="Cálculo">
        <FieldSelect<Values> name="factor" direction="inline" />
        <FieldDecimal<Values>
          name="amount"
          label={factor === "fixed" ? "Cuota (MXN)" : "Tasa (%)"}
          direction="inline"
          invisible={factor === "exempt"}
        />
        <FieldBoolean<Values> name="recoverable" direction="inline" invisible={!recoverableApplies} />
        <p className="text-sm text-base-content/70">
          Escribe la tasa como porcentaje: 16 para 16 %. Tasa 0 % y Exento son tratamientos distintos.
          {recoverableApplies && " Un impuesto acreditable no forma parte del costo de la compra; uno no acreditable, sí."}
        </p>
      </FormGroup>
      {/* Campos que otros módulos añaden a este modelo (extensiones). */}
      <ModelExtensions />
    </>
  );
}
