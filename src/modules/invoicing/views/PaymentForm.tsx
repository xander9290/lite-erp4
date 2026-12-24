"use client";

import type { ComponentProps } from "react";
import { useWatch } from "react-hook-form";
import ModelForm, { ModelExtensions } from "@/components/modules/ModelForm";
import FieldDate from "@/components/ui/form/FieldDate";
import FieldDecimal from "@/components/ui/form/FieldDecimal";
import FieldMany2One from "@/components/ui/form/FieldMany2One";
import FieldOne2many from "@/components/ui/form/FieldOne2many";
import FieldSelect from "@/components/ui/form/FieldSelect";
import FieldText from "@/components/ui/form/FieldText";
import FormButton from "@/components/ui/form/FormButton";
import FormGroup from "@/components/ui/form/FormGroup";
import FormHeader from "@/components/ui/form/FormHeader";
import Notebook from "@/components/ui/form/Notebook";
import NotebookPage from "@/components/ui/form/NotebookPage";
import type { ModelClientConfig } from "@/lib/modules/config";
import { paymentSide } from "./StampedPayment";
import { CancellationButton, StampButton, StampedDocument } from "./stamped-parts";
import { RelationDefaults, show as money } from "./invoice-parts";

type ActionReference = ComponentProps<typeof FormButton>["action"];
export type PaymentSide = Readonly<{
  party: "supplierId" | "customerId"; document: "pago" | "cobro"; settled: string;
  actions: Readonly<Record<"traerPendientes" | "confirmar" | "cancelar" | "cancelarConfirmado", ActionReference> & Partial<Record<"cancelarAnteSat" | "descartarTimbrado", ActionReference>>>;
}>;
const show = (value: unknown) => money(value, "MXN");

export default function PaymentForm({ config, id, side }: { config: ModelClientConfig; id?: string; side: PaymentSide }) {
  return (
    <ModelForm config={config} id={id} density="compact">
      <PaymentFields config={config} side={side} />
    </ModelForm>
  );
}

/** The browser adds the rows for guidance; the server's sum is the one that counts. */
function Allocation({ document }: { document: string }) {
  const [amount, rows] = useWatch({ name: ["amount", "lineIds"] }) as [string, { amount?: string }[] | undefined];
  const cents = (value: unknown) => { const text = String(value ?? "").trim(); return /^\d+(?:\.\d{1,2})?$/.test(text) ? Math.round(Number(text) * 100) : null; };
  const parts = (rows ?? []).map(row => cents(row.amount));
  const applied = parts.every(part => part !== null) ? (parts as number[]).reduce((sum, part) => sum + part, 0) : null;
  const total = cents(amount);
  const left = applied === null || total === null ? null : total - applied;
  return (
    <div className="ml-auto w-full max-w-xs p-2">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm tabular-nums">
        <dt>Importe del {document}</dt><dd className="text-right">{show(amount)}</dd>
        <dt>Aplicado</dt><dd className="text-right">{applied === null ? "—" : show((applied / 100).toFixed(2))}</dd>
        <dt className="border-t border-base-300 pt-1 font-semibold">Por aplicar</dt>
        <dd className={`border-t border-base-300 pt-1 text-right font-semibold ${left ? "text-warning" : ""}`}>{left === null ? "—" : show((left / 100).toFixed(2))}</dd>
      </dl>
      <p className="mt-1 text-xs text-base-content/70">Para confirmar, lo aplicado debe ser igual al importe.</p>
    </div>
  );
}

function PaymentFields({ config, side: { party, document, settled, actions } }: { config: ModelClientConfig; side: PaymentSide }) {
  const [state, cancelReason, stampState, uuid, satStatus] = useWatch({ name: ["state", "cancelReason", "stampState", "uuid", "satStatus"] }) as string[];
  const id = useWatch({ name: "id" });
  const draft = state === "draft", confirmed = state === "confirmed";
  // Only collections are stamped: a supplier issues its own complement.
  const collection = party === "customerId", write = config.capabilities?.write;
  const pendingStamp = confirmed && stampState === "none", complement = collection && stampState !== "unneeded" && (confirmed || stampState === "cancelled");
  const showAmounts = !config.fieldAccess?.amount?.noRead;
  return (
    <>
      <RelationDefaults name={party} />
      <FormHeader>
        <FormButton action={actions.traerPendientes} invisible={!draft} variant="secondary" />
        <FormButton action={actions.confirmar} invisible={!draft || !id} confirm={`¿Confirmar el ${document}? Se descontará del saldo de cada factura y quedará fijo.`} />
        <FormButton action={actions.cancelar} invisible={!draft || !id} variant="secondary" />
        {collection && write && confirmed && (stampState === "pending" || (stampState === "none" && !uuid)) && <StampButton side={paymentSide} />}
        {collection && ["stamped", "cancelling", "cancelled"].includes(stampState) && showAmounts && <StampedDocument side={paymentSide} />}
        {collection && write && <CancellationButton side={paymentSide} />}
        {actions.cancelarAnteSat && <FormButton action={actions.cancelarAnteSat} invisible={!confirmed || stampState !== "stamped"} variant="secondary" />}
        {actions.descartarTimbrado && <FormButton action={actions.descartarTimbrado} invisible={stampState !== "pending"} variant="secondary" />}
        <FormButton action={actions.cancelarConfirmado} invisible={!confirmed || (collection && !["none", "unneeded"].includes(stampState))} variant="secondary" />
        <FieldSelect name="state" widget="statebar" readOnly />
      </FormHeader>
      <div className="col-span-full min-w-0">
        <FieldText name="name" widget="header" />
      </div>
      <FormGroup id="general" legend={`Datos del ${document}`}>
        <FieldMany2One name={party} readOnly={!draft} direction="inline" />
        <FieldDate name="paymentDate" type="date" readOnly={!draft} direction="inline" />
        {collection ? <FieldSelect name="paymentForm" readOnly={!draft && !pendingStamp} direction="inline" /> : <FieldSelect name="method" readOnly={!draft} direction="inline" />}
        <FieldText name="reference" readOnly={!draft} placeholder="Folio de transferencia, número de cheque…" direction="inline" />
        {showAmounts && <FieldDecimal name="amount" readOnly={!draft} direction="inline" />}
        {complement && <FieldText name="uuid" readOnly={!pendingStamp} placeholder="Lo asigna «Timbrar complemento»" direction="inline" />}
      </FormGroup>
      <FormGroup id="information" legend="Información">
        <FieldMany2One name="companyId" readOnly direction="inline" />
        {showAmounts && <FieldDecimal name="allocatedTotal" readOnly direction="inline" />}
        <FieldDate name="confirmedAt" type="datetime" readOnly invisible={state === "draft"} direction="inline" />
        {collection && <FieldSelect name="stampState" readOnly invisible={!confirmed && stampState !== "cancelled"} direction="inline" />}
        {complement && <FieldDate name="stampedAt" type="datetime" readOnly invisible={!["stamped", "cancelling", "cancelled"].includes(stampState)} direction="inline" />}
        {complement && <FieldText name="satStatus" widget="long" readOnly invisible={!satStatus} direction="inline" />}
        <FieldText name="cancelReason" readOnly invisible={!cancelReason} direction="inline" />
      </FormGroup>
      <Notebook id="paymentInfo" defaultPage="invoices" label={`Contenido del ${document}`}>
        <NotebookPage name="invoices" label="Facturas">
          <FieldOne2many
            name="lineIds"
            label=""
            aria-label="Facturas"
            addLabel="Agregar factura"
            emptyText={draft ? `Usa «Traer facturas pendientes» o agrega las facturas que se ${settled}.` : `El ${document} no tiene facturas.`}
            readOnly={!draft}
            canCreate={draft}
            footer={showAmounts && draft ? <Allocation document={document} /> : undefined}
          >
            <FieldOne2many.Column name="invoiceId" />
            <FieldOne2many.Column name="dueDate" width="14%" readOnly />
            <FieldOne2many.Column name="invoiceBalance" width="16%" align="right" readOnly invisible={!showAmounts} />
            <FieldOne2many.Column name="amount" width="16%" align="right" invisible={!showAmounts} />
          </FieldOne2many>
        </NotebookPage>
        <NotebookPage name="notes" label="Notas" className="p-1">
          <FormGroup id="notes" legend={`Notas del ${document}`} fullWidth>
            <FieldText name="notes" widget="long" label="" aria-label="Notas" readOnly={state === "cancelled"} />
          </FormGroup>
        </NotebookPage>
      </Notebook>
      <ModelExtensions />
    </>
  );
}
