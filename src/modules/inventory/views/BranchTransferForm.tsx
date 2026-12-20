"use client";
import { useContext, useEffect, useState } from "react";
import { useController, useWatch } from "react-hook-form";
import ModelForm from "@/components/modules/ModelForm";
import ModelRelatedLinks, { ModelRelationLink } from "@/components/modules/ModelRelatedLinks";
import FormGroup from "@/components/ui/form/FormGroup";
import Notebook from "@/components/ui/form/Notebook";
import NotebookPage from "@/components/ui/form/NotebookPage";
import FormHeader from "@/components/ui/form/FormHeader";
import FormButton from "@/components/ui/form/FormButton";
import FieldMany2One from "@/components/ui/form/FieldMany2One";
import FieldText from "@/components/ui/form/FieldText";
import FieldDate from "@/components/ui/form/FieldDate";
import FieldSelect from "@/components/ui/form/FieldSelect";
import FieldOne2many from "@/components/ui/form/FieldOne2many";
import { FormActionsContext } from "@/components/ui/form/formActions";
import type { ModelClientConfig } from "@/lib/modules/config";
import { InventoryBranchtransferActions as actions } from "@/generated/orm/actions/inventory/InventoryBranchtransfer.actions";
import { transferRoutingOptions } from "../transfer-actions";
import { quantityCell, QuantityText } from "@/modules/product/components/FieldQuantity";
import { ProductCell } from "./OperationForm";
import TransferReceiptButton from "./TransferReceiptButton";
type Routing = Extract<Awaited<ReturnType<typeof transferRoutingOptions>>, { ok: true }>["data"];

function TransferTracking({ rows }: { rows: readonly unknown[] }) {
  const fields = [
    ["plannedQuantity", "Cantidad prevista"], ["transitQuantity", "En tránsito (total)"],
    ["cancelledQuantity", "Demanda retirada"], ["rejectedQuantity", "Rechazado"],
    ["returnedQuantity", "Regresado"], ["returnQuantity", "Por regresar a origen"],
    ["lostQuantity", "Pérdida para destino"], ["recoveredQuantity", "Recuperado para destino"],
    ["returnLostQuantity", "Pérdida de retorno"], ["returnRecoveredQuantity", "Recuperado para retorno"],
  ] as const;
  return <details className="text-sm">
    <summary className="cursor-pointer font-medium">Seguimiento e incidencias</summary>
    <p className="mt-2 text-xs text-base-content/60">Detalle por número de línea. El tránsito total incluye mercancía rechazada pendiente de regresar; Pendiente de recibir sólo contempla lo que aún puede recibir destino.</p>
    <div className="mt-2 space-y-3">{rows.map((value, index) => {
      const row = value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
      return <section key={String(row.id ?? index)} aria-label={`Seguimiento de la línea ${index + 1}`}>
        <h3 className="mb-1 font-medium">Línea {index + 1}</h3>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">{fields.map(([field, label]) => <div key={field}>
          <dt className="text-xs text-base-content/60">{label}</dt>
          <dd className="tabular-nums"><QuantityText value={row[field]} uomId={row.uomId} /></dd>
        </div>)}</dl>
      </section>;
    })}</div>
  </details>;
}

export function RoutingKey({ name, label, options, disabled }: { name: string; label: string; options: { id: string; name: string }[]; disabled: boolean }) {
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
  const linkedRequest = Boolean(useWatch({ name: "requestId" }));
  const state = useWatch({ name: "state" }), companyId = useWatch({ name: "companyId" }), operationTypeKey = useWatch({ name: "operationTypeKey" });
  useEffect(() => {
    let current = true;
    void transferRoutingOptions().then(result => { if (current) { if (result.ok) { setRouting(result.data); setError(null); } else setError(result.error); } }).catch(() => { if (current) setError("No se pudieron cargar los destinos. Reintenta."); });
    return () => { current = false; };
  }, [retry]);
  const draft = state === "draft", scheduled = state === "scheduled", source = Boolean(routing && (companyId === "pending" || companyId === routing.companyId));
  const tracking = state === "transit" || state === "completed";
  const warehouse = routing?.types.find(type => type.id === operationTypeKey)?.warehouseId;
  return <>
    <ModelRelatedLinks><ModelRelationLink name="operationIds" label="Documentos de esta sucursal" /><ModelRelationLink name="resolutionIds" label="Resoluciones de tránsito" /></ModelRelatedLinks>
    <FormHeader>
      <FormButton action={actions.programar} invisible={!source || !draft} />
      <FormButton action={actions.enviar} invisible={!source || !scheduled} confirm="¿Confirmar las cantidades a enviar? Pasarán a tránsito y el envío quedará inmutable." />
      <FormButton action={actions.volverABorrador} invisible={!source || !scheduled} variant="secondary" />
      <FormButton action={actions.cancelar} invisible={!source || (!draft && !scheduled)} variant="secondary" confirm="¿Retirar la demanda todavía no enviada?" />
      <FormButton action={actions.recibirTodo} invisible={!routing || source || state !== "transit"} confirm="¿Confirmas que llegaron todos los productos pendientes? Se registrarán en Recepción del almacén destino, sin disponibilidad hasta su revisión." />
      <TransferReceiptButton invisible={!routing || source || state !== "transit"} />
      <FieldSelect name="state" widget="statebar" readOnly />
    </FormHeader>
    {error && <p role="alert">{error} <button type="button" className="btn btn-xs" onClick={() => setRetry(value => value + 1)}>Reintentar</button></p>}
    <div className="col-span-full min-w-0"><FieldText name="name" widget="header" /></div>
    <FormGroup legend="Preparación del traslado">
      {source && draft && routing && <>
        <RoutingKey name="operationTypeKey" label="Tipo de origen" options={routing.types} disabled={false} />
        <RoutingKey name="sourceLocationKey" label="Ubicación origen" options={routing.locations.filter(location => location.warehouseId === warehouse)} disabled={!warehouse} />
        {!linkedRequest && <RoutingKey name="destinationWarehouseKey" label="Almacén receptor" options={routing.destinations} disabled={false} />}
      </>}
      <FieldDate name="scheduledDate" type="datetime" readOnly={!source || !draft} direction="inline" />
      <FieldDate name="arrivalDate" type="datetime" readOnly={!source || !draft} direction="inline" />
      <FieldText name="reference" readOnly={!source || !draft} direction="inline" />
    </FormGroup>
    <FormGroup legend="Información del traslado">
      <FieldMany2One name="requestId" readOnly invisible={!linkedRequest} direction="inline" />
      <FieldText name="originName" readOnly direction="inline" />
      <FieldText name="destinationName" readOnly direction="inline" />
      <FieldText name="sourceName" readOnly direction="inline" />
      <FieldSelect name="backorderPolicy" readOnly direction="inline" />
    </FormGroup>
    <Notebook defaultPage="products" label="Productos">
      <NotebookPage name="products" label="Productos">
        <FieldOne2many name="lineIds" label="" aria-label="Productos" readOnly={!source || (!draft && !scheduled)} canCreate={source && draft && !linkedRequest} canDelete={() => source && draft && !linkedRequest}
          footer={tracking || state === "cancelled" ? rows => rows.length ? <TransferTracking rows={rows} /> : null : undefined}>
          <FieldOne2many.Column name="productId" readOnly={!draft || linkedRequest} render={({ fieldName, row, readOnly }) => <ProductCell model="inventory.branchtransferline" name={fieldName("productId")} unitName={fieldName("uomId")} row={row} readOnly={!source || !draft || linkedRequest || readOnly} />} />
          <FieldOne2many.Column name="uomId" readOnly />
          <FieldOne2many.Column name="plannedQuantity" label="Cantidad prevista" invisible={tracking} readOnly={!draft || linkedRequest} render={quantityCell} />
          <FieldOne2many.Column name="sendQuantity" invisible={!scheduled} readOnly={!source || !scheduled} render={quantityCell} />
          <FieldOne2many.Column name="sentQuantity" invisible={!tracking} readOnly render={quantityCell} />
          <FieldOne2many.Column name="receivedQuantity" invisible={!tracking} readOnly render={quantityCell} />
          <FieldOne2many.Column name="incomingQuantity" label="Pendiente de recibir" invisible={!tracking} readOnly render={quantityCell} />
        </FieldOne2many>
        <p className="mt-2 text-sm text-base-content/70">{tracking ? "Recibir confirma todo lo pendiente en Recepción; Registrar diferencias permite capturar sólo lo que llegó. Lo recibido queda pendiente de revisión. Consulta rechazos, retornos, pérdidas y recuperaciones en Seguimiento e incidencias y sus documentos en Accesos relacionados → Resoluciones de tránsito." : scheduled ? "Captura en A enviar sólo la cantidad que saldrá en esta confirmación. Los pendientes de envío tienen su propio folio y no duplican la mercancía en tránsito." : state === "cancelled" ? "La demanda se retiró sin enviar mercancía. El detalle se conserva en Seguimiento e incidencias." : "Agrega los productos y su cantidad prevista. Al programar podrás capturar cuánto enviar realmente."}</p>
        {!routing && !error && <p role="status">Cargando rutas autorizadas…</p>}
      </NotebookPage>
    </Notebook>
  </>;
}
export default function BranchTransferForm({ config, id }: { config: ModelClientConfig; id?: string }) {
  return <ModelForm config={config} id={id}><Fields /></ModelForm>;
}
