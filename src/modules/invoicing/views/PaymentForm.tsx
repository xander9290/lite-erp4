"use client";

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
import { InvoicingSupplierpaymentActions as actions } from "@/generated/orm/actions/invoicing/InvoicingSupplierpayment.actions";
import type { ModelClientConfig } from "@/lib/modules/config";
import { formatDecimal } from "@/lib/orm/decimal";

export default function PaymentForm({ config, id }: { config: ModelClientConfig; id?: string }) {
  return (
    <ModelForm config={config} id={id} density="compact">
      <PaymentFields config={config} />
    </ModelForm>
  );
}

/** A value being typed ("12.") is shown as typed until it is a complete number. */
const show = (value: unknown) => {
  const text = String(value ?? "").trim() || "0";
  return /^-?\d+(?:\.\d+)?$/.test(text) ? formatDecimal(text, 2, "MXN") : text;
};

/** The browser adds the rows for guidance; the server's sum is the one that counts. */
function Allocation() {
  const [amount, rows] = useWatch({ name: ["amount", "lineIds"] }) as [string, { amount?: string }[] | undefined];
  const cents = (value: unknown) => { const text = String(value ?? "").trim(); return /^\d+(?:\.\d{1,2})?$/.test(text) ? Math.round(Number(text) * 100) : null; };
  const parts = (rows ?? []).map(row => cents(row.amount));
  const applied = parts.every(part => part !== null) ? (parts as number[]).reduce((sum, part) => sum + part, 0) : null;
  const total = cents(amount);
  const left = applied === null || total === null ? null : total - applied;
  return (
    <div className="ml-auto w-full max-w-xs p-2">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm tabular-nums">
        <dt>Importe del pago</dt><dd className="text-right">{show(amount)}</dd>
        <dt>Aplicado</dt><dd className="text-right">{applied === null ? "—" : show((applied / 100).toFixed(2))}</dd>
        <dt className="border-t border-base-300 pt-1 font-semibold">Por aplicar</dt>
        <dd className={`border-t border-base-300 pt-1 text-right font-semibold ${left ? "text-warning" : ""}`}>{left === null ? "—" : show((left / 100).toFixed(2))}</dd>
      </dl>
      <p className="mt-1 text-xs text-base-content/70">Para confirmar, lo aplicado debe ser igual al importe.</p>
    </div>
  );
}

function PaymentFields({ config }: { config: ModelClientConfig }) {
  const [state, cancelReason] = useWatch({ name: ["state", "cancelReason"] }) as string[];
  const id = useWatch({ name: "id" });
  const draft = state === "draft", confirmed = state === "confirmed";
  const showAmounts = !config.fieldAccess?.amount?.noRead;
  return (
    <>
      <FormHeader>
        <FormButton action={actions.traerPendientes} invisible={!draft} variant="secondary" />
        <FormButton action={actions.confirmar} invisible={!draft || !id} confirm="¿Confirmar el pago? Se descontará del saldo de cada factura y quedará fijo." />
        <FormButton action={actions.cancelar} invisible={!draft || !id} variant="secondary" />
        <FormButton action={actions.cancelarConfirmado} invisible={!confirmed} variant="secondary" />
        <FieldSelect name="state" widget="statebar" readOnly />
      </FormHeader>
      <div className="col-span-full min-w-0">
        <FieldText name="name" widget="header" />
      </div>
      <FormGroup id="general" legend="Datos del pago">
        <FieldMany2One name="supplierId" readOnly={!draft} direction="inline" />
        <FieldDate name="paymentDate" type="date" readOnly={!draft} direction="inline" />
        <FieldSelect name="method" readOnly={!draft} direction="inline" />
        <FieldText name="reference" readOnly={!draft} placeholder="Folio de transferencia, número de cheque…" direction="inline" />
        {showAmounts && <FieldDecimal name="amount" readOnly={!draft} direction="inline" />}
      </FormGroup>
      <FormGroup id="information" legend="Información">
        <FieldMany2One name="companyId" readOnly direction="inline" />
        {showAmounts && <FieldDecimal name="allocatedTotal" readOnly direction="inline" />}
        <FieldDate name="confirmedAt" type="datetime" readOnly invisible={state === "draft"} direction="inline" />
        <FieldText name="cancelReason" readOnly invisible={!cancelReason} direction="inline" />
      </FormGroup>
      <Notebook id="paymentInfo" defaultPage="invoices" label="Contenido del pago">
        <NotebookPage name="invoices" label="Facturas">
          <FieldOne2many
            name="lineIds"
            label=""
            aria-label="Facturas"
            addLabel="Agregar factura"
            emptyText={draft ? "Usa «Traer facturas pendientes» o agrega las facturas que se pagan." : "El pago no tiene facturas."}
            readOnly={!draft}
            canCreate={draft}
            footer={showAmounts && draft ? <Allocation /> : undefined}
          >
            <FieldOne2many.Column name="invoiceId" />
            <FieldOne2many.Column name="dueDate" width="14%" readOnly />
            <FieldOne2many.Column name="invoiceBalance" width="16%" align="right" readOnly invisible={!showAmounts} />
            <FieldOne2many.Column name="amount" width="16%" align="right" invisible={!showAmounts} />
          </FieldOne2many>
        </NotebookPage>
        <NotebookPage name="notes" label="Notas" className="p-1">
          <FormGroup id="notes" legend="Notas del pago" fullWidth>
            <FieldText name="notes" widget="long" label="" aria-label="Notas" readOnly={state === "cancelled"} />
          </FormGroup>
        </NotebookPage>
      </Notebook>
      <ModelExtensions />
    </>
  );
}
