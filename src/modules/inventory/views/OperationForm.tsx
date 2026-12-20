"use client";
import { useEffect, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import ModelForm, { ModelExtensions } from "@/components/modules/ModelForm";
import ModelRelatedLinks, { ModelRelationLink } from "@/components/modules/ModelRelatedLinks";
import FormGroup from "@/components/ui/form/FormGroup";
import Notebook from "@/components/ui/form/Notebook";
import NotebookPage from "@/components/ui/form/NotebookPage";
import FormHeader from "@/components/ui/form/FormHeader";
import FormButton from "@/components/ui/form/FormButton";
import FieldBoolean from "@/components/ui/form/FieldBoolean";
import FieldText from "@/components/ui/form/FieldText";
import FieldDate from "@/components/ui/form/FieldDate";
import FieldSelect from "@/components/ui/form/FieldSelect";
import FieldMany2One from "@/components/ui/form/FieldMany2One";
import FieldOne2many from "@/components/ui/form/FieldOne2many";
import FieldQuantity, { quantityCell, useUnitDecimals } from "@/modules/product/components/FieldQuantity";
import type { ModelClientConfig } from "@/lib/modules/config";
import { compareDecimals, formatSignificant } from "@/lib/orm/decimal";
import { countDifference } from "../lib/count-values";
import { InventoryOperationActions as actions } from "@/generated/orm/actions/inventory/InventoryOperation.actions";
import { modelReact } from "@/lib/modules/actions";
import { useModelReadField } from "@/components/ui/form/modelFields";

export function ProductCell({ name, unitName, row, readOnly, model = "inventory.operationline" }: { name: string; unitName: string; row: Record<string, unknown>; readOnly: boolean; model?: string }) {
  const methods = useFormContext();
  const productId = useWatch({ name }), unitId = useWatch({ name: unitName });
  const [error, setError] = useState<string | null>(null), [retry, setRetry] = useState(0);
  useEffect(() => {
    if (readOnly || !productId || unitId) return;
    let current = true;
    void modelReact(model, { field: "productId", values: { productId }, ...(row.id && row.revision ? { id: row.id, revision: row.revision } : {}) }).then(result => {
      if (!current || methods.getValues(name) !== productId) return;
      if (!result.ok || typeof result.patch.uomId !== "string") { setError(result.ok ? "No se pudo obtener la unidad." : result.error); return; }
      methods.setValue(unitName, result.patch.uomId, { shouldDirty: true, shouldValidate: true });
      methods.clearErrors(unitName); setError(null);
    }).catch(() => { if (current) setError("No se pudo cargar la unidad. Reintenta."); });
    return () => { current = false; };
  }, [name, unitName, productId, unitId, readOnly, methods, row.id, row.revision, retry, model]);
  return <div className="min-w-0"><FieldMany2One name={name} label="" readOnly={readOnly} aria-label="Producto" onChange={() => { methods.setValue(unitName, null, { shouldDirty: true }); setError(null); }} />
    {!readOnly && productId && !unitId && <span role="status" className="text-xs">{error ?? "Cargando unidad…"}</span>}
    {error && !readOnly && <button type="button" className="btn btn-ghost btn-xs" onClick={() => setRetry(value => value + 1)}>Reintentar</button>}
  </div>;
}

function CountDifference({ baseName, countedName, unitName }: { baseName: string; countedName: string; unitName: string }) {
  const base = useWatch({ name: baseName }), counted = useWatch({ name: countedName });
  const decimals = useUnitDecimals(useWatch({ name: unitName }));
  let text = "—";
  try {
    const difference = countDifference(base, counted);
    if (difference !== null) text = formatSignificant(difference, decimals);
  } catch { /* An invalid draft is reported by validation, never shown as a zero. */ }
  return <span className="block text-right text-sm" aria-label="Diferencia del conteo">{text}</span>;
}

function Fields({ config }: { config: ModelClientConfig }) {
  const state = useWatch({ name: "state" }), type = useWatch({ name: "type" }), policy = useWatch({ name: "backorderPolicy" });
  const transferStage = useWatch({ name: "transferStage" });
  const stockReturn = useWatch({ name: "stockReturnId" });
  const putawayOf = useWatch({ name: "putawayOfId" });
  const { value: putawayStatus } = useModelReadField("putawayStatus", "text");
  const lines = (useWatch({ name: "lineIds" }) ?? []) as Record<string, unknown>[];
  const draft = state === "draft", scheduled = state === "scheduled", closed = state === "confirmed" || state === "cancelled";
  const opening = type === "opening";
  const disposal = type === "scrap" || type === "scrap_recovery";
  const quarantine = type === "quarantine" || type === "release" || disposal;
  const count = type === "count", counting = state === "counting";
  const stateField = config.fields.state;
  const stateOptions = stateField.kind === "selection" ? stateField.choices.filter(option => option.value === state || (option.value === "counting" ? count : option.value === "scheduled" ? !opening && !count && !quarantine : true)) : undefined;
  const partial = lines.some(line => {
    try { return compareDecimals(String(line.doneQuantity || "0"), String(line.plannedQuantity || "0")) < 0; } catch { return false; }
  });
  return <>
    <ModelRelatedLinks>
      {!opening && !count && !quarantine && <ModelRelationLink name="backorderIds" label="Pendientes" />}
      <ModelRelationLink name="movementIds" label="Movimientos" />
      <ModelRelationLink name="putawayIds" label="Acomodos" />
    </ModelRelatedLinks>
    <FormHeader>
      <FormButton action={actions.enviarAUbicacion} invisible={!putawayStatus || state !== "confirmed" || Boolean(putawayOf)} confirm="¿Enviar las cantidades pendientes que tienen regla a su ubicación interna? Confirma que fueron revisadas y acomodadas físicamente. Los productos sin regla permanecerán en Recepción." />
      <FormButton action={actions.confirmarBaja} invisible={!draft || type !== "scrap"} confirm="¿Dar de baja definitivamente estas cantidades de cuarentena? Se descontarán cantidad y valor al AVCO vigente. Conserva soporte del retiro real." />
      <FormButton action={actions.recuperarBaja} invisible={!draft || type !== "scrap_recovery"} confirm="¿Corregir la baja errónea de mercancía físicamente presente? Volverá a cuarentena al costo registrado en su baja, conservando el original." />
      <FormButton action={actions.programar} invisible={!draft || opening || count || quarantine} />
      <FormButton action={actions.confirmarCuarentena} invisible={!draft || type !== "quarantine"} confirm="¿Separar estas cantidades en cuarentena? Conservarán su valor y dejarán de estar disponibles para entregas." />
      <FormButton action={actions.liberarCuarentena} invisible={!draft || type !== "release"} confirm="¿Confirmar que estas cantidades revisadas son aptas? Se moverán a existencias disponibles, conservando su valor." />
      <FormButton action={actions.confirmarApertura} invisible={!draft || !opening} confirm="¿Confirmar todas las cantidades iniciales y sus costos? Se actualizarán las existencias y el AVCO. La apertura quedará inmutable." />
      <FormButton action={actions.iniciarConteo} invisible={!draft || !count} />
      <FormButton action={actions.confirmarConteo} invisible={!counting || !count} confirm="¿Confirmar las diferencias del conteo? Se ajustarán existencias y valoración al costo vigente. El documento quedará inmutable." />
      <FormButton action={actions.volverABorrador} invisible={!scheduled && !counting} variant="secondary" confirm={counting ? "Se borrarán la base y las cantidades contadas. Deberás iniciar y realizar un conteo nuevo. ¿Continuar?" : undefined} />
      <FormButton action={actions.reprogramar} invisible={!scheduled} variant="secondary" />
      <FormButton action={actions.confirmar} invisible={!scheduled || (partial && policy !== "always")} confirm="¿Confirmar las cantidades a ejecutar? Se actualizarán las existencias y el costo." />
      <FormButton action={actions.confirmarParcial} invisible={!scheduled || !partial || policy !== "ask"} />
      <FormButton action={actions.confirmarCancelando} invisible={!scheduled || !partial || policy !== "never"} confirm="¿Ejecutar las cantidades capturadas y cancelar el remanente de este documento de inventario?" />
      <FormButton action={actions.cancelar} invisible={closed} variant="secondary" confirm="¿Cancelar esta operación sin ejecución?" />
      <FieldSelect name="state" widget="statebar" options={stateOptions} readOnly />
    </FormHeader>
    <div className="col-span-full min-w-0"><FieldText name="name" widget="header" /></div>
    <FormGroup legend="Preparación de la operación">
      <FieldMany2One name="operationTypeId" label={stockReturn ? "Tipo del documento original" : "Tipo de operación"} readOnly={!draft} direction="inline" />
      <FieldMany2One name="sourceLocationId" label={count ? "Ubicación a contar" : "Origen"} readOnly={!draft || type === "release"} invisible={opening || transferStage === "receive" || (draft && type === "release")} direction="inline" />
      <FieldMany2One name="destinationLocationId" label={count ? "Ubicación de ajustes" : "Destino"} readOnly={!draft || type === "quarantine" || type === "receipt"} invisible={transferStage === "send" || (draft && type === "quarantine")} direction="inline" />
      <FieldDate name="scheduledDate" type="datetime" readOnly={!draft} invisible={opening || count || quarantine || type === "loss" || type === "recovery"} direction="inline" />
      <FieldDate name="documentDate" label={opening ? "Fecha de corte" : count ? "Fecha del conteo" : "Fecha del documento"} type="date" readOnly={closed} direction="inline" />
      <FieldText name="reference" readOnly={closed} direction="inline" />
      <FieldText name="openingReason" widget="long" invisible={!opening} readOnly={closed} direction="inline" />
      <FieldText name="countReason" widget="long" label={count ? "Motivo del conteo/ajuste" : "Motivo de la resolución"} invisible={!count && !["loss", "recovery", "return"].includes(transferStage)} readOnly={closed} direction="inline" />
      <FieldBoolean name="physicalPresenceConfirmed" invisible={type !== "scrap_recovery"} readOnly={closed} direction="inline" />
      <FieldText name="quarantineReason" widget="long" label={stockReturn ? "Motivo de devolución" : "Motivo de cuarentena/liberación"} invisible={!stockReturn && !quarantine && type !== "transfer" && transferStage !== "receive"} readOnly={closed} direction="inline" />
    </FormGroup>
    <FormGroup legend="Información de la operación">
      <FieldMany2One name="putawayOfId" readOnly invisible={!putawayOf} direction="inline" />
      <FieldMany2One name="stockReturnId" readOnly invisible={!stockReturn} direction="inline" />
      <FieldMany2One name="companyId" readOnly direction="inline" />
      <FieldMany2One name="warehouseId" readOnly direction="inline" />
      <FieldSelect name="type" readOnly direction="inline" />
      <FieldSelect name="backorderPolicy" readOnly invisible={opening || count || quarantine} direction="inline" />
      <FieldMany2One name="backorderOfId" readOnly invisible={opening || count || quarantine} direction="inline" />
      <FieldText name="branchTransferName" readOnly invisible={!transferStage} direction="inline" />
      <FieldSelect name="transferStage" readOnly invisible={!transferStage} direction="inline" />
      <FieldText name="remoteLocationName" readOnly invisible={!transferStage} direction="inline" />
      <FieldMany2One name="transitResolutionId" readOnly invisible={!transferStage || transferStage === "send" || transferStage === "receive"} direction="inline" />
      <FieldDate name="countStartedAt" type="datetime" readOnly invisible={!count} direction="inline" />
      <FieldDate name="confirmedAt" type="datetime" readOnly direction="inline" />
    </FormGroup>
    {putawayStatus && <div className="col-span-full whitespace-pre-line"><FieldText name="putawayStatus" mode="display" /></div>}
    <Notebook defaultPage="products" label="Productos">
      <NotebookPage name="products" label="Productos">
        <FieldOne2many name="lineIds" label="" aria-label="Productos" readOnly={closed} canCreate={draft} canDelete={() => draft}>
          <FieldOne2many.Column name="productId" readOnly={!draft} render={({ fieldName, row, readOnly }) => <ProductCell name={fieldName("productId")} unitName={fieldName("uomId")} row={row} readOnly={!draft || readOnly} />} />
          <FieldOne2many.Column name="uomId" readOnly />
          <FieldOne2many.Column name="putawayDestinationId" invisible={!putawayOf} readOnly />
          <FieldOne2many.Column name="storageRuleSnapshot" invisible={!putawayOf} readOnly />
          <FieldOne2many.Column name="recoveryOfMovementId" invisible={type !== "scrap_recovery"} readOnly={!draft} />
          <FieldOne2many.Column name="plannedQuantity" label={opening ? "Cantidad inicial" : "Cantidad prevista"} invisible={count} readOnly={!draft} render={quantityCell} />
          <FieldOne2many.Column name="baseQuantity" invisible={!count} readOnly render={quantityCell} />
          <FieldOne2many.Column name="countedQuantity" invisible={!count} readOnly={!counting} render={quantityCell} />
          <FieldOne2many.Column name="doneQuantity" label={count ? "Diferencia" : "Cantidad a ejecutar"} invisible={(opening || quarantine) && !closed} readOnly={!scheduled} render={({ fieldName, cellProps }) => count ? <CountDifference baseName={fieldName("baseQuantity")} countedName={fieldName("countedQuantity")} unitName={fieldName("uomId")} /> : <FieldQuantity {...cellProps} unit={fieldName("uomId")} />} />
          <FieldOne2many.Column name="inputUnitCost" label={count ? "Costo si no hay promedio · MXN" : "Costo de entrada · MXN"} invisible={type !== "receipt" && !opening && !count} readOnly={closed} />
          <FieldOne2many.Column name="costReason" invisible={type !== "receipt" && !opening && !count} readOnly={closed} />
        </FieldOne2many>
        {disposal && <p className="mt-2 text-sm text-base-content/70">Baja: captura sólo lo que se retira definitivamente. Recuperación: vincula cada producto con su movimiento de baja original y comprueba que la mercancía sigue físicamente presente. Regresa a la misma cuarentena; liberar lo apto requiere otra operación. Sólo Administrador confirma.</p>}
        {count && <p className="mt-2 text-sm text-base-content/70">Inicia el conteo antes de capturar cantidades; indica cero si no encontraste mercancía. Las diferencias se valoran al promedio vigente. El costo capturado sólo se usa para un sobrante sin existencias en la matriz; cero requiere motivo. Si cambia el físico de esta ubicación, vuelve a Borrador e inicia un conteo nuevo.</p>}
        {type === "receipt" && <p className="mt-2 text-sm text-base-content/70">Toda compra ingresa a Recepción, pendiente de revisión. En el documento confirmado, Enviar a ubicación aplica las reglas de almacenamiento. Sin regla permanece en Recepción; lo observado se traslada a Cuarentena. El almacén debe tener una Recepción activa.</p>}
        {quarantine && !disposal && <p className="mt-2 text-sm text-base-content/70">Captura en Cantidad prevista sólo lo que ingresa o se libera en esta confirmación. La cuarentena del almacén se resuelve al ejecutar; liberar una parte conserva el resto bloqueado.</p>}
      </NotebookPage>
    </Notebook>
    <ModelExtensions />
  </>;
}
export default function OperationForm({ config, id }: { config: ModelClientConfig; id?: string }) {
  return <ModelForm config={config} id={id}><Fields config={config} /></ModelForm>;
}
