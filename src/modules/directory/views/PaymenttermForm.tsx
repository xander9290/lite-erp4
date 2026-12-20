"use client";

import ModelForm, { ModelExtensions } from "@/components/modules/ModelForm";
import FieldBoolean from "@/components/ui/form/FieldBoolean";
import FieldNumber from "@/components/ui/form/FieldNumber";
import FieldText from "@/components/ui/form/FieldText";
import FormGroup from "@/components/ui/form/FormGroup";
import type { ModelClientConfig } from "@/lib/modules/config";
import type { FormValues } from "@/lib/orm/model";
import type { PaymentTerm } from "../models/paymentterm";

type Values = FormValues<typeof PaymentTerm>;

export default function PaymenttermForm({ config, id }: { config: ModelClientConfig; id?: string }) {
  return (
    <ModelForm config={config} id={id} density="compact">
      <div className="col-span-full">
        <FieldText<Values> name="name" widget="header" />
      </div>
      <FormGroup id="general" legend="Término de pago">
        <FieldText<Values> name="name" placeholder="Contado, 30 días…" direction="inline" />
        <FieldNumber<Values> name="days" type="integer" direction="inline" />
        <FieldBoolean<Values> name="active" direction="inline" />
        <p className="text-sm text-base-content/70">Se cuentan después de la fecha de factura. Usa 0 para pagos de contado.</p>
      </FormGroup>
      {/* Campos que otros módulos añaden a este modelo (extensiones). */}
      <ModelExtensions />
    </ModelForm>
  );
}
