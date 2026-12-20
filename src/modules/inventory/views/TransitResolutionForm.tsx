"use client";
import { useEffect, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import ModelForm from "@/components/modules/ModelForm";
import ModelRelatedLinks, { ModelRelationLink } from "@/components/modules/ModelRelatedLinks";
import FormGroup from "@/components/ui/form/FormGroup";
import FormHeader from "@/components/ui/form/FormHeader";
import FormButton from "@/components/ui/form/FormButton";
import FieldText from "@/components/ui/form/FieldText";
import FieldDate from "@/components/ui/form/FieldDate";
import FieldSelect from "@/components/ui/form/FieldSelect";
import FieldQuantity from "@/modules/product/components/FieldQuantity";
import FieldMany2One from "@/components/ui/form/FieldMany2One";
import type { ModelClientConfig } from "@/lib/modules/config";
import { InventoryTransitresolutionActions as actions } from "@/generated/orm/actions/inventory/InventoryTransitresolution.actions";
import { transferRoutingOptions } from "../transfer-actions";

function Fields() {
  const { setValue } = useFormContext();
  const state = useWatch({ name: "state" }), type = useWatch({ name: "type" }), bucket = useWatch({ name: "bucket" });
  const companyId = useWatch({ name: "companyId" }), scheduledDate = useWatch({ name: "scheduledDate" });
  const [company, setCompany] = useState<string | null>(null), [error, setError] = useState(false), [retry, setRetry] = useState(0);
  const [currentTime, setCurrentTime] = useState(() => Date.now());
  useEffect(() => {
    if (state !== "scheduled") return;
    const timer = setInterval(() => setCurrentTime(Date.now()), 60000);
    return () => clearInterval(timer);
  }, [state]);
  useEffect(() => {
    let current = true;
    void transferRoutingOptions().then(result => { if (current) { setCompany(result.ok ? result.data.companyId : null); setError(!result.ok); } }).catch(() => { if (current) setError(true); });
    return () => { current = false; };
  }, [retry]);
  const draft = state === "draft", rejection = type === "rejection", recovery = type === "recovery", source = company !== null && companyId === company;
  return <>
    <ModelRelatedLinks>
      <ModelRelationLink name="operationIds" label="Documentos de esta sucursal" />
      {!rejection && !recovery && <ModelRelationLink name="recoveryIds" label="Recuperaciones" />}
      {rejection && <ModelRelationLink name="lossIds" label="Pérdidas y recuperaciones del retorno" />}
    </ModelRelatedLinks>
    <FormHeader>
      <FormButton action={actions.confirmarBaja} invisible={!draft || type !== "loss"} confirm="¿Confirmar la pérdida real? Se descontarán cantidad y valor al AVCO vigente. La baja quedará inmutable." />
      <FormButton action={actions.confirmarRecuperacion} invisible={!draft || !recovery} confirm="¿Reincorporar la mercancía al tránsito con el valor pendiente de su baja original?" />
      <FormButton action={actions.rechazar} invisible={!draft || !rejection} confirm="¿Rechazar esta cantidad y programar su regreso a origen? La mercancía seguirá en tránsito." />
      <FormButton action={actions.recibirRetorno} invisible={!source || !rejection || state !== "scheduled"} />
      <FormButton action={actions.reprogramar} invisible={!source || !rejection || state !== "scheduled"} variant="secondary" />
      <FormButton action={actions.cancelar} invisible={!draft} variant="secondary" />
      <FieldSelect name="state" widget="statebar" readOnly />
    </FormHeader>
    {error && <p role="alert">No se pudo comprobar la sucursal activa. <button type="button" className="btn btn-xs" onClick={() => setRetry(value => value + 1)}>Reintentar</button></p>}
    {rejection && state === "scheduled" && scheduledDate && new Date(scheduledDate).getTime() < currentTime && <p className="text-warning" role="status">Retorno atrasado. Conserva su fecha prevista hasta que origen lo reciba o reprograme.</p>}
    <div className="col-span-full min-w-0"><FieldText name="name" widget="header" /></div>
    <FormGroup legend="Resolución de tránsito">
      <FieldSelect name="type" readOnly={!draft} direction="inline" onChange={() => {
        for (const field of ["lossId", "returnId", "scheduledDate"]) setValue(field, null, { shouldDirty: true });
        setValue("bucket", "receive", { shouldDirty: true });
      }} />
      <FieldMany2One name="lossId" invisible={!recovery} readOnly={!draft} direction="inline" />
      <FieldMany2One name="transferId" readOnly={!draft || recovery} direction="inline" />
      <FieldMany2One name="productId" readOnly={!draft || recovery} direction="inline" />
      <FieldQuantity name="quantity" unit="uomId" readOnly={!draft} direction="inline" />
      <FieldSelect name="bucket" invisible={rejection} readOnly={!draft || recovery} direction="inline" onChange={() => setValue("returnId", null, { shouldDirty: true })} />
      <FieldMany2One name="returnId" invisible={rejection || bucket !== "return"} readOnly={!draft || recovery} direction="inline" />
      <FieldText name="reason" widget="long" readOnly={!draft} direction="inline" />
      <FieldDate name="scheduledDate" type="datetime" invisible={!rejection} readOnly={!draft} direction="inline" />
    </FormGroup>
    <FormGroup legend="Seguimiento">
      <FieldMany2One name="uomId" readOnly direction="inline" />
      <FieldDate name="confirmedAt" type="datetime" readOnly direction="inline" />
      <FieldQuantity name="returnedQuantity" unit="uomId" invisible={!rejection} readOnly direction="inline" />
      <FieldQuantity name="recoveredQuantity" unit="uomId" invisible={rejection || recovery} readOnly direction="inline" />
      <FieldQuantity name="pendingQuantity" unit="uomId" label={rejection ? "Por llegar a origen" : "Pendiente de recuperar"} invisible={recovery} readOnly direction="inline" />
      <p className="text-sm text-base-content/70">Origen prepara pérdidas y recuperaciones; su Administrador confirma. Destino rechaza lo aún no recibido y origen registra cada regreso físico. Una recuperación vuelve a tránsito y conserva el destino de su baja.</p>
    </FormGroup>
  </>;
}
export default function TransitResolutionForm({ config, id }: { config: ModelClientConfig; id?: string }) {
  return <ModelForm config={config} id={id}><Fields /></ModelForm>;
}
