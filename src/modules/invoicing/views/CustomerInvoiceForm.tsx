"use client";

import { usePathname, useRouter } from "next/navigation";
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
import { useFormNavigation } from "@/components/ui/form/FormNavigationProvider";
import FormHeader from "@/components/ui/form/FormHeader";
import Notebook from "@/components/ui/form/Notebook";
import NotebookPage from "@/components/ui/form/NotebookPage";
import { InvoicingCustomerinvoiceActions as actions } from "@/generated/orm/actions/invoicing/InvoicingCustomerinvoice.actions";
import type { ModelClientConfig } from "@/lib/modules/config";
import { quantityCell } from "@/modules/product/components/FieldQuantity";
import { invoiceSide, ReplaceButton } from "./StampedInvoice";
import { CancellationButton, StampButton, StampedDocument } from "./stamped-parts";
import { Money, RelationDefaults, show } from "./invoice-parts";

export default function CustomerInvoiceForm({ config, id }: { config: ModelClientConfig; id?: string }) {
  return (
    <ModelForm config={config} id={id} density="compact">
      <InvoiceFields config={config} />
    </ModelForm>
  );
}

function Totals({ draft }: { draft: boolean }) {
  const [subtotal, taxTotal, withheldTotal, total] = useWatch({ name: ["subtotal", "taxTotal", "withheldTotal", "total"] }) as string[];
  const items: [string, string][] = [["Subtotal", subtotal], ["Impuestos", taxTotal], ...(Number(withheldTotal) ? [["Retenciones", `-${withheldTotal}`] as [string, string]] : [])];
  return (
    <div className="ml-auto w-full max-w-xs p-2">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm tabular-nums">
        {items.map(([label, value]) => <div key={label} className="contents"><dt>{label}</dt><dd className="text-right">{show(value, "MXN")}</dd></div>)}
        <dt className="border-t border-base-300 pt-1 font-semibold">Total</dt>
        <dd className="border-t border-base-300 pt-1 text-right font-semibold">{show(total, "MXN")}</dd>
      </dl>
      {draft && <p className="mt-1 text-xs text-base-content/70">Se recalcula al guardar.</p>}
    </div>
  );
}

/** Starts a collection of this customer; its invoices are chosen there. */
function CollectButton() {
  const customerId = useWatch({ name: "customerId" }) as string;
  const router = useRouter(), returnTo = usePathname(), navigation = useFormNavigation();
  const open = () => { void navigation.run(() => router.push(`/erp/invoicing/customerpayment/nuevo?${new URLSearchParams({ default_customerId: customerId, returnTo })}`)); };
  return <button type="button" className="btn btn-sm btn-primary" onClick={open}>Registrar cobro</button>;
}

function InvoiceFields({ config }: { config: ModelClientConfig }) {
  const [id, state, cancelReason, paymentState, paymentMode, stampState, uuid, satStatus, replacesId] = useWatch({ name: ["id", "state", "cancelReason", "paymentState", "paymentMode", "stampState", "uuid", "satStatus", "replacesId"] }) as string[];
  const draft = state === "draft", confirmed = state === "confirmed";
  const showAmounts = !config.fieldAccess?.total?.noRead;
  return (
    <>
      <RelationDefaults name="orderId" />
      <FormHeader>
        <FormButton action={actions.traerEntregado} invisible={!draft} variant="secondary" />
        <FormButton action={actions.confirmar} invisible={!draft || !id} confirm="¿Confirmar la factura? Sus productos e importes quedarán fijos y el cliente deberá su total." />
        {confirmed && config.capabilities?.write && (stampState === "pending" || (stampState === "none" && !uuid)) && <StampButton side={invoiceSide} />}
        {["stamped", "cancelling", "cancelled"].includes(stampState) && showAmounts && <StampedDocument side={invoiceSide} />}
        {config.capabilities?.write && <CancellationButton side={invoiceSide} />}
        {confirmed && paymentState !== "paid" && stampState !== "cancelling" && config.capabilities?.write && <CollectButton />}
        <FormButton action={actions.cancelar} invisible={!draft || !id} variant="secondary" />
        {confirmed && stampState === "stamped" && config.capabilities?.write && <ReplaceButton />}
        <FormButton action={actions.cancelarAnteSat} invisible={!confirmed || stampState !== "stamped"} variant="secondary" />
        <FormButton action={actions.descartarTimbrado} invisible={stampState !== "pending"} variant="secondary" />
        <FormButton action={actions.cancelarConfirmada} invisible={!confirmed || stampState !== "none"} variant="secondary" />
        <FieldSelect name="state" widget="statebar" readOnly />
      </FormHeader>
      <div className="col-span-full min-w-0">
        <FieldText name="name" widget="header" />
      </div>
      <FormGroup id="general" legend="Datos de la factura">
        <FieldMany2One name="orderId" readOnly={!draft} direction="inline" />
        <FieldMany2One name="replacesId" readOnly={!draft} invisible={!replacesId} direction="inline" />
        <FieldDate name="invoiceDate" type="date" readOnly={!draft} direction="inline" />
        <FieldSelect name="paymentForm" readOnly={!draft && !(confirmed && stampState === "none")} invisible={paymentMode === "credit"} direction="inline" />
        <FieldText name="uuid" readOnly={!draft && !(confirmed && stampState === "none")} placeholder="Lo asigna «Timbrar»" direction="inline" />
      </FormGroup>
      <FormGroup id="information" legend="Cliente y vencimiento">
        <FieldMany2One name="customerId" readOnly direction="inline" />
        <FieldSelect name="paymentMode" readOnly direction="inline" />
        <FieldText name="paymentTerms" readOnly placeholder="Contado" direction="inline" />
        <FieldDate name="dueDate" type="date" readOnly placeholder="Al confirmar" direction="inline" />
        <FieldSelect name="paymentState" readOnly invisible={!confirmed} direction="inline" />
        {showAmounts && <FieldDecimal name="paidAmount" readOnly invisible={!confirmed} direction="inline" />}
        {showAmounts && <FieldDecimal name="balance" readOnly invisible={!confirmed} direction="inline" />}
        <FieldSelect name="stampState" readOnly invisible={!confirmed && stampState !== "cancelled"} direction="inline" />
        <FieldDate name="stampedAt" type="datetime" readOnly invisible={!["stamped", "cancelling", "cancelled"].includes(stampState)} direction="inline" />
        <FieldText name="satStatus" widget="long" readOnly invisible={!satStatus} direction="inline" />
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
            emptyText={draft ? "Usa «Traer lo entregado» para agregar lo entregado sin facturar." : "La factura no tiene productos."}
            readOnly={!draft}
            canCreate={false}
            footer={showAmounts ? <Totals draft={draft} /> : undefined}
          >
            <FieldOne2many.Column name="productId" readOnly />
            <FieldOne2many.Column name="quantity" width="12%" align="right" render={quantityCell} />
            <FieldOne2many.Column name="uomId" width="10%" readOnly />
            <FieldOne2many.Column name="unitPrice" width="12%" align="right" readOnly invisible={!showAmounts} render={({ fieldName }) => <Money name={fieldName("unitPrice")} />} />
            <FieldOne2many.Column name="discount" width="8%" align="right" readOnly invisible={!showAmounts} render={({ fieldName }) => <Money name={fieldName("discount")} />} />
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
