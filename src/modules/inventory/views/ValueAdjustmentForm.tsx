"use client";
import { useWatch } from "react-hook-form";
import ModelForm from "@/components/modules/ModelForm";
import FormGroup from "@/components/ui/form/FormGroup";
import FormHeader from "@/components/ui/form/FormHeader";
import FormButton from "@/components/ui/form/FormButton";
import FieldText from "@/components/ui/form/FieldText";
import FieldDate from "@/components/ui/form/FieldDate";
import FieldSelect from "@/components/ui/form/FieldSelect";
import FieldDecimal from "@/components/ui/form/FieldDecimal";
import FieldMany2One from "@/components/ui/form/FieldMany2One";
import type { ModelClientConfig } from "@/lib/modules/config";
import { InventoryValueadjustmentActions as actions } from "@/generated/orm/actions/inventory/InventoryValueadjustment.actions";

function Fields() {
  const state = useWatch({ name: "state" }), draft = state === "draft", confirmed = state === "confirmed";
  return <>
    <FormHeader>
      <FormButton action={actions.confirmar} invisible={!draft} confirm="¿Aplicar esta diferencia monetaria al valor vigente de la matriz? Si no hay existencias, sólo quedará documentada fuera de inventario. No cambia cantidades ni recalcula salidas anteriores." />
      <FormButton action={actions.cancelar} invisible={!draft} variant="secondary" />
      <FieldSelect name="state" widget="statebar" readOnly />
    </FormHeader>
    <div className="col-span-full min-w-0"><FieldText name="name" widget="header" /></div>
    <FormGroup legend="Corrección de valoración">
      <FieldMany2One name="originalMovementId" readOnly={!draft} direction="inline" />
      <FieldDecimal name="delta" readOnly={!draft} direction="inline" />
      <FieldText name="reason" widget="long" readOnly={!draft} direction="inline" />
      <p className="text-sm text-base-content/70">Captura una diferencia total en MXN: positiva aumenta valor y negativa lo reduce. Se aplica al inventario vigente del producto en su matriz, sin recostear el movimiento original. No puede dejar valor negativo. Con existencias agotadas se documenta fuera del inventario, conservando valor y AVCO en cero; no genera asientos. Auxiliar prepara y Administrador confirma.</p>
    </FormGroup>
    <FormGroup legend="Información de la corrección">
      <FieldMany2One name="companyId" readOnly direction="inline" />
      <FieldMany2One name="productId" readOnly direction="inline" />
      {confirmed && <>
        <FieldDecimal name="inventoryDelta" readOnly round direction="inline" />
        <FieldDecimal name="outsideInventoryDelta" readOnly round direction="inline" />
        <FieldDecimal name="previousAverageCost" readOnly round direction="inline" />
        <FieldDecimal name="resultingAverageCost" readOnly round direction="inline" />
        <FieldDate name="confirmedAt" type="datetime" readOnly direction="inline" />
      </>}
    </FormGroup>
  </>;
}
export default function ValueAdjustmentForm({ config, id }: { config: ModelClientConfig; id?: string }) {
  return <ModelForm config={config} id={id}><Fields /></ModelForm>;
}
