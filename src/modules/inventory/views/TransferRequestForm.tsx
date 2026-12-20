"use client";
import { useEffect, useState } from "react";
import { useWatch } from "react-hook-form";
import ModelForm from "@/components/modules/ModelForm";
import ModelRelatedLinks, { ModelRelationLink } from "@/components/modules/ModelRelatedLinks";
import FormHeader from "@/components/ui/form/FormHeader";
import FormButton from "@/components/ui/form/FormButton";
import FormGroup from "@/components/ui/form/FormGroup";
import FieldText from "@/components/ui/form/FieldText";
import FieldDate from "@/components/ui/form/FieldDate";
import FieldSelect from "@/components/ui/form/FieldSelect";
import FieldOne2many from "@/components/ui/form/FieldOne2many";
import type { ModelClientConfig } from "@/lib/modules/config";
import { InventoryTransferrequestActions as actions } from "@/generated/orm/actions/inventory/InventoryTransferrequest.actions";
import { transferRequestRoutingOptions } from "../request-actions";
import { RoutingKey } from "./BranchTransferForm";
import { quantityCell } from "@/modules/product/components/FieldQuantity";
import { ProductCell } from "./OperationForm";
type Routing = Extract<Awaited<ReturnType<typeof transferRequestRoutingOptions>>, { ok: true }>["data"];
function Fields() {
  const [routing, setRouting] = useState<Routing | null>(null), [error, setError] = useState<string | null>(null), [retry, setRetry] = useState(0);
  const state = useWatch({ name: "state" }), companyId = useWatch({ name: "companyId" }), supplier = useWatch({ name: "supplierCompanyId" }), typeKey = useWatch({ name: "operationTypeKey" });
  useEffect(() => { let current = true; transferRequestRoutingOptions().then(result => { if (current) { if (result.ok) { setRouting(result.data); setError(null); } else setError(result.error); } }).catch(() => { if (current) setError("No se pudieron cargar las rutas."); }); return () => { current = false; }; }, [retry]);
  const receiver = Boolean(routing && (companyId === "pending" || companyId === routing.companyId));
  const source = Boolean(routing && supplier === routing.companyId && companyId !== "pending");
  const draft = state === "draft", requested = state === "requested", attending = state === "approved" || state === "attending";
  const approving = source && requested && Boolean(routing?.administrator), preparing = source && attending;
  const warehouse = routing?.types.find(type => type.id === typeKey)?.warehouseId;
  return <>
    <ModelRelatedLinks><ModelRelationLink name="transferIds" label="Traslados vinculados" /></ModelRelatedLinks>
    <FormHeader>
      <FormButton action={actions.solicitar} invisible={!receiver || !draft} confirm="¿Enviar la solicitud a la abastecedora? Lo solicitado quedará inmutable." />
      <FormButton action={actions.autorizar} invisible={!approving} confirm="¿Confirmar las cantidades autorizadas?" />
      <FormButton action={actions.rechazar} invisible={!approving} variant="secondary" />
      <FormButton action={actions.cancelar} invisible={!receiver || (!draft && !requested)} variant="secondary" />
      <FormButton action={actions.generarTraslado} invisible={!preparing} confirm="¿Asignar estas cantidades a un nuevo traslado? Después podrás programarlo y enviarlo." />
      <FormButton action={actions.cerrarPendientes} invisible={!routing?.administrator || !attending} variant="secondary" />
      <FieldSelect name="state" widget="statebar" readOnly />
    </FormHeader>
    <div className="col-span-full"><FieldText name="name" widget="header" /></div>
    {error && <p role="alert" className="col-span-full">{error} <button type="button" className="btn btn-xs" onClick={() => setRetry(value => value + 1)}>Reintentar</button></p>}
    <FormGroup legend="Preparación">
      {receiver && draft && routing && <>
        <RoutingKey name="warehouseKey" label="Almacén receptor" options={routing.warehouses} disabled={false} />
        <RoutingKey name="supplierCompanyId" label="Abastecedora" options={routing.suppliers} disabled={false} />
      </>}
      <FieldDate name="requiredDate" type="datetime" readOnly={!receiver || !draft} direction="inline" />
      <FieldText name="reference" readOnly={!receiver || !draft} direction="inline" />
      {preparing && routing && <>
        <RoutingKey name="operationTypeKey" label="Tipo de origen" options={routing.types} disabled={false} />
        <RoutingKey name="sourceLocationKey" label="Ubicación origen" options={routing.locations.filter(row => row.warehouseId === warehouse)} disabled={!warehouse} />
        <FieldDate name="scheduledDate" type="datetime" direction="inline" />
        <FieldDate name="arrivalDate" type="datetime" direction="inline" />
      </>}
    </FormGroup>
    <FormGroup legend="Información">
      <FieldText name="requesterName" readOnly direction="inline" />
      <FieldText name="supplierName" readOnly direction="inline" />
      <FieldDate name="submittedAt" type="datetime" readOnly direction="inline" />
      <FieldText name="decisionReason" readOnly direction="inline" />
      <p className="text-sm text-base-content/70">Autoriza cantidades y captura A asignar para generar uno o varios traslados. Cancelar un traslado no enviado libera su asignación; cerrar pendientes sólo afecta cantidades todavía sin asignar. El envío y la recepción se realizan en cada traslado vinculado.</p>
    </FormGroup>
    <FormGroup fullWidth legend="Productos">
      <FieldOne2many name="lineIds" label="" aria-label="Productos solicitados" readOnly={!((receiver && draft) || approving || preparing)} canCreate={receiver && draft} canDelete={() => receiver && draft}>
        <FieldOne2many.Column name="productId" readOnly={!receiver || !draft} render={({ fieldName, row, readOnly }) => <ProductCell model="inventory.transferrequestline" name={fieldName("productId")} unitName={fieldName("uomId")} row={row} readOnly={readOnly || !receiver || !draft} />} />
        <FieldOne2many.Column name="uomId" readOnly />
        <FieldOne2many.Column name="requestedQuantity" readOnly={!receiver || !draft} render={quantityCell} />
        <FieldOne2many.Column name="authorizedQuantity" readOnly={!approving} invisible={draft} render={quantityCell} />
        <FieldOne2many.Column name="transferQuantity" readOnly={!preparing} invisible={!attending} render={quantityCell} />
        <FieldOne2many.Column name="assignedQuantity" readOnly invisible={draft || requested} render={quantityCell} />
        <FieldOne2many.Column name="sentQuantity" readOnly invisible={draft || requested} render={quantityCell} />
        <FieldOne2many.Column name="receivedQuantity" readOnly invisible={draft || requested} render={quantityCell} />
        <FieldOne2many.Column name="closedQuantity" readOnly invisible={draft || requested} render={quantityCell} />
      </FieldOne2many>
    </FormGroup>
  </>;
}
export default function TransferRequestForm({ config, id }: { config: ModelClientConfig; id?: string }) { return <ModelForm config={config} id={id}><Fields /></ModelForm>; }
