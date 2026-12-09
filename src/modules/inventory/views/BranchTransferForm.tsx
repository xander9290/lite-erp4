"use client";
import { useContext, useEffect, useState } from "react";
import { useController, useWatch } from "react-hook-form";
import ModelForm from "@/components/modules/ModelForm";
import ModelRelatedLinks, { ModelRelationLink } from "@/components/modules/ModelRelatedLinks";
import FormGroup from "@/components/ui/form/FormGroup";
import FormHeader from "@/components/ui/form/FormHeader";
import FormButton from "@/components/ui/form/FormButton";
import FieldText from "@/components/ui/form/FieldText";
import FieldDate from "@/components/ui/form/FieldDate";
import FieldSelect from "@/components/ui/form/FieldSelect";
import FieldOne2many from "@/components/ui/form/FieldOne2many";
import { FormActionsContext } from "@/components/ui/form/formActions";
import type { ModelClientConfig } from "@/lib/modules/config";
import { InventoryBranchtransferActions as actions } from "@/generated/orm/actions/inventory/InventoryBranchtransfer.actions";
import { transferRoutingOptions } from "../transfer-actions";
import { ProductCell } from "./OperationForm";
type Routing = Extract<Awaited<ReturnType<typeof transferRoutingOptions>>, { ok: true }>["data"];

function RoutingKey({ name, label, options, disabled }: { name: string; label: string; options: { id: string; name: string }[]; disabled: boolean }) {
  const { field, fieldState } = useController({ name });
  const context = useContext(FormActionsContext);
  const locked = !context || context.locked || context.readOnly;
  return <div><label className="flex items-center gap-2"><span className="w-28 shrink-0 text-sm">{label}</span>
    <select {...field} value={field.value ?? ""} autoComplete="off" disabled={disabled || locked} aria-invalid={Boolean(fieldState.error)} className="select select-sm min-w-0 flex-1">
      <option value="">Seleccionar…</option>{options.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}
    </select></label>{fieldState.error && <p role="alert" className="text-error text-sm">{fieldState.error.message}</p>}</div>;
}
function Fields() {
  const [routing, setRouting] = useState<Routing | null>(null), [error, setError] = useState<string | null>(null), [retry, setRetry] = useState(0);
  const state = useWatch({ name: "state" }), companyId = useWatch({ name: "companyId" }), operationTypeKey = useWatch({ name: "operationTypeKey" });
  useEffect(() => {
    let current = true;
    void transferRoutingOptions().then(result => { if (current) { if (result.ok) { setRouting(result.data); setError(null); } else setError(result.error); } }).catch(() => { if (current) setError("No se pudieron cargar los destinos. Reintenta."); });
    return () => { current = false; };
  }, [retry]);
  const draft = state === "draft", scheduled = state === "scheduled", source = Boolean(routing && (companyId === "pending" || companyId === routing.companyId));
  const warehouse = routing?.types.find(type => type.id === operationTypeKey)?.warehouseId;
  return <>
    <ModelRelatedLinks><ModelRelationLink name="operationIds" label="Documentos de esta sucursal" /></ModelRelatedLinks>
    <FormHeader>
      <FormButton action={actions.programar} invisible={!source || !draft} />
      <FormButton action={actions.enviar} invisible={!source || !scheduled} confirm="¿Confirmar las cantidades a enviar? Pasarán a tránsito y el envío quedará inmutable." />
      <FormButton action={actions.volverABorrador} invisible={!source || !scheduled} variant="secondary" />
      <FormButton action={actions.cancelar} invisible={!source || (!draft && !scheduled)} variant="secondary" confirm="¿Retirar la demanda todavía no enviada?" />
      <FormButton action={actions.recibir} invisible={!routing || source || state !== "transit"} />
      <FieldSelect name="state" widget="statebar" readOnly />
    </FormHeader>
    {error && <p role="alert">{error} <button type="button" className="btn btn-xs" onClick={() => setRetry(value => value + 1)}>Reintentar</button></p>}
    <FormGroup legend="Traslado">
      <FieldText name="name" widget="header" />
      <FieldText name="originName" readOnly direction="inline" />
      <FieldText name="destinationName" readOnly direction="inline" />
      <FieldText name="sourceName" readOnly direction="inline" />
      {source && draft && routing && <>
        <RoutingKey name="operationTypeKey" label="Tipo de origen" options={routing.types} disabled={false} />
        <RoutingKey name="sourceLocationKey" label="Ubicación origen" options={routing.locations.filter(location => location.warehouseId === warehouse)} disabled={!warehouse} />
        <RoutingKey name="destinationWarehouseKey" label="Almacén receptor" options={routing.destinations} disabled={false} />
      </>}
      <FieldSelect name="backorderPolicy" readOnly direction="inline" />
    </FormGroup>
    <FormGroup legend="Planificación">
      <FieldDate name="scheduledDate" type="datetime" readOnly={!source || !draft} direction="inline" />
      <FieldDate name="arrivalDate" type="datetime" readOnly={!source || !draft} direction="inline" />
      <FieldText name="reference" readOnly={!source || !draft} direction="inline" />
    </FormGroup>
    <FormGroup legend="Productos" fullWidth>
      <FieldOne2many name="lineIds" readOnly={!source || (!draft && !scheduled)} canCreate={source && draft} canDelete={() => source && draft}>
        <FieldOne2many.Column name="productId" readOnly={!draft} render={({ fieldName, row, readOnly }) => <ProductCell model="inventory.branchtransferline" name={fieldName("productId")} unitName={fieldName("uomId")} row={row} readOnly={!source || !draft || readOnly} />} />
        <FieldOne2many.Column name="uomId" readOnly />
        <FieldOne2many.Column name="plannedQuantity" readOnly={!draft} />
        <FieldOne2many.Column name="sendQuantity" readOnly={!source || !scheduled} />
        <FieldOne2many.Column name="sentQuantity" readOnly />
        <FieldOne2many.Column name="receivedQuantity" readOnly />
        <FieldOne2many.Column name="incomingQuantity" readOnly />
        <FieldOne2many.Column name="transitQuantity" readOnly />
        <FieldOne2many.Column name="cancelledQuantity" readOnly />
      </FieldOne2many>
      <p className="mt-2 text-sm text-base-content/70">Destino recibe cada producto contra su remanente enviado. Las previsiones del almacén receptor se muestran aquí; se asigna la ubicación al recibir. Los pendientes de envío tienen su propio folio y no duplican la mercancía en tránsito.</p>
      {!routing && !error && <p role="status">Cargando rutas autorizadas…</p>}
    </FormGroup>
  </>;
}
export default function BranchTransferForm({ config, id }: { config: ModelClientConfig; id?: string }) {
  return <ModelForm config={config} id={id}><Fields /></ModelForm>;
}
