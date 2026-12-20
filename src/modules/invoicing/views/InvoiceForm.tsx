"use client";

import { useEffect } from "react";
import { useFormContext, useWatch } from "react-hook-form";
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
import { InvoicingSupplierinvoiceActions as actions } from "@/generated/orm/actions/invoicing/InvoicingSupplierinvoice.actions";
import type { ModelClientConfig } from "@/lib/modules/config";
import { formatDecimal } from "@/lib/orm/decimal";
import { quantityCell } from "@/modules/product/components/FieldQuantity";
import InvoiceXml from "./InvoiceXml";

export default function InvoiceForm({ config, id }: { config: ModelClientConfig; id?: string }) {
  return (
    <ModelForm config={config} id={id} density="compact">
      <InvoiceFields config={config} />
    </ModelForm>
  );
}

/** A value being typed ("12.", "-") is shown as typed until it is a complete number. */
const show = (value: unknown, currency?: string) => {
  const text = String(value ?? "").trim() || "0";
  return /^-?\d+(?:\.\d+)?$/.test(text) ? formatDecimal(text, 2, currency) : text;
};

/** Stored amounts: the server calculates them on every save. */
function Money({ name }: { name: string }) {
  const value = useWatch({ name }) as string | undefined;
  return <span className="block text-right tabular-nums">{show(value)}</span>;
}

function Totals() {
  const [subtotal, taxTotal, withheldTotal, total, supplierTotal, difference] = useWatch({ name: ["subtotal", "taxTotal", "withheldTotal", "total", "supplierTotal", "difference"] }) as string[];
  const money = (value: string) => show(value, "MXN");
  const items: [string, string][] = [["Subtotal", subtotal], ["Impuestos", taxTotal], ...(Number(withheldTotal) ? [["Retenciones", `-${withheldTotal}`] as [string, string]] : []), ["Total calculado", total], ["Total según factura", supplierTotal]];
  return (
    <div className="ml-auto w-full max-w-xs p-2">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm tabular-nums">
        {items.map(([label, value]) => <div key={label} className="contents"><dt>{label}</dt><dd className="text-right">{money(value)}</dd></div>)}
        <dt className="border-t border-base-300 pt-1 font-semibold">Diferencia</dt>
        <dd className={`border-t border-base-300 pt-1 text-right font-semibold ${difference && difference !== "0.00" ? "text-warning" : ""}`}>{money(difference)}</dd>
      </dl>
      <p className="mt-1 text-xs text-base-content/70">Se recalcula al guardar.</p>
    </div>
  );
}

/** Opened from an order (`default_orderId`): runs the order's reaction once to bring branch and supplier. */
function OrderDefaults() {
  const { getValues, setValue } = useFormContext();
  useEffect(() => {
    // After the form's reaction engine subscribes (parent effects run after this one).
    const timer = setTimeout(() => {
      const [id, orderId, companyId] = getValues(["id", "orderId", "companyId"]);
      if (!id && orderId && !companyId) setValue("orderId", orderId, { shouldDirty: true });
    }, 0);
    return () => clearTimeout(timer);
  }, [getValues, setValue]);
  return null;
}

function InvoiceFields({ config }: { config: ModelClientConfig }) {
  const [state, difference, cancelReason] = useWatch({ name: ["state", "difference", "cancelReason"] }) as string[];
  const id = useWatch({ name: "id" });
  const draft = state === "draft", confirmed = state === "confirmed";
  const showAmounts = !config.fieldAccess?.total?.noRead;
  return (
    <>
      <OrderDefaults />
      <FormHeader>
        <FormButton action={actions.traerRecibido} invisible={!draft} variant="secondary" />
        <FormButton action={actions.confirmar} invisible={!draft || !id} confirm="¿Confirmar la factura? Sus productos e importes quedarán fijos y se calculará el vencimiento." />
        <FormButton action={actions.cancelar} invisible={!draft || !id} variant="secondary" />
        <FormButton action={actions.cancelarConfirmada} invisible={!confirmed} variant="secondary" />
        <FieldSelect name="state" widget="statebar" readOnly />
      </FormHeader>
      <div className="col-span-full min-w-0">
        <FieldText name="name" widget="header" />
      </div>
      {draft && <InvoiceXml />}
      <FormGroup id="general" legend="Datos de la factura">
        <FieldMany2One name="orderId" readOnly={!draft} direction="inline" />
        <FieldText name="supplierFolio" readOnly={!draft} placeholder="Serie y folio impresos" direction="inline" />
        <FieldText name="uuid" readOnly={!draft} placeholder="Opcional" direction="inline" />
        <FieldDate name="invoiceDate" type="date" readOnly={!draft} direction="inline" />
        {showAmounts && <FieldDecimal name="supplierTotal" readOnly={!draft} direction="inline" />}
        {showAmounts && <FieldText name="differenceReason" readOnly={!draft} invisible={!difference || difference === "0.00"} direction="inline" />}
      </FormGroup>
      <FormGroup id="information" legend="Proveedor y vencimiento">
        <FieldMany2One name="supplierId" readOnly direction="inline" />
        <FieldText name="paymentTerms" readOnly placeholder="Contado" direction="inline" />
        <FieldDate name="dueDate" type="date" readOnly placeholder="Al confirmar" direction="inline" />
        <FieldSelect name="paymentState" readOnly invisible={!confirmed} direction="inline" />
        {showAmounts && <FieldDecimal name="paidAmount" readOnly invisible={!confirmed} direction="inline" />}
        {showAmounts && <FieldDecimal name="balance" readOnly invisible={!confirmed} direction="inline" />}
        <FieldMany2One name="companyId" readOnly direction="inline" />
        <FieldDate name="confirmedAt" type="datetime" readOnly invisible={!confirmed && state !== "cancelled"} direction="inline" />
        <FieldText name="cancelReason" readOnly invisible={!cancelReason} direction="inline" />
      </FormGroup>
      <Notebook id="invoiceInfo" defaultPage="products" label="Contenido de la factura">
        <NotebookPage name="products" label="Productos">
          <FieldOne2many
            name="lineIds"
            label=""
            aria-label="Productos"
            addLabel="Agregar producto"
            emptyText={draft ? "Usa «Traer lo recibido» para agregar lo recibido sin facturar." : "La factura no tiene productos."}
            readOnly={!draft}
            canCreate={false}
            footer={showAmounts ? <Totals /> : undefined}
          >
            <FieldOne2many.Column name="productId" readOnly />
            <FieldOne2many.Column name="quantity" width="12%" align="right" render={quantityCell} />
            <FieldOne2many.Column name="uomId" width="10%" readOnly />
            <FieldOne2many.Column name="unitPrice" width="12%" align="right" invisible={!showAmounts} />
            <FieldOne2many.Column name="discount" width="8%" align="right" invisible={!showAmounts} />
            <FieldOne2many.Column name="subtotal" width="12%" align="right" invisible={!showAmounts} render={({ fieldName }) => <Money name={fieldName("subtotal")} />} />
          </FieldOne2many>
        </NotebookPage>
        <NotebookPage name="notes" label="Notas" className="p-1">
          <FormGroup id="notes" legend="Notas de la factura" fullWidth>
            <FieldText name="notes" widget="long" label="" aria-label="Notas" readOnly={state === "cancelled"} />
          </FormGroup>
        </NotebookPage>
      </Notebook>
      <ModelExtensions />
    </>
  );
}
