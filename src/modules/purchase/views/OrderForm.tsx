"use client";

import { useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import ModelForm, { ModelExtensions } from "@/components/modules/ModelForm";
import FieldBoolean from "@/components/ui/form/FieldBoolean";
import FieldDate from "@/components/ui/form/FieldDate";
import FieldMany2One from "@/components/ui/form/FieldMany2One";
import FieldOne2many from "@/components/ui/form/FieldOne2many";
import FieldSelect from "@/components/ui/form/FieldSelect";
import FieldText from "@/components/ui/form/FieldText";
import FormButton from "@/components/ui/form/FormButton";
import FormGroup from "@/components/ui/form/FormGroup";
import FormHeader from "@/components/ui/form/FormHeader";
import Notebook from "@/components/ui/form/Notebook";
import NotebookPage from "@/components/ui/form/NotebookPage";
import { PurchaseOrderActions as actions } from "@/generated/orm/actions/purchase/PurchaseOrder.actions";
import type { ModelClientConfig } from "@/lib/modules/config";
import { formatDecimal } from "@/lib/orm/decimal";
import { computeLine, parseTaxes, sumLines, type LineAmounts } from "../lib/amounts";
import { purchaseLineQuote } from "../order-actions";

type Row = Record<string, unknown>;
type CellProps = { fieldName: (name: string) => string; readOnly: boolean };

export default function OrderForm({ config, id }: { config: ModelClientConfig; id?: string }) {
  return (
    <ModelForm config={config} id={id} density="compact">
      <OrderFields config={config} />
    </ModelForm>
  );
}

/** Preview of a draft line; null while the capture is incomplete. Saving recalculates on the server. */
function previewLine(row: Row | undefined, applyTaxes: boolean): LineAmounts | null {
  if (!row?.productId || !row.unitPrice) return null;
  try {
    return computeLine({
      quantity: String(row.quantity), packagingQuantity: String(row.packagingQuantity || "1"), unitPrice: String(row.unitPrice),
      discount: String(row.discount || "0"), taxes: parseTaxes(row.taxDetail), applyTaxes,
    });
  } catch {
    return null;
  }
}

/** Product and packaging share one lookup: unit, contents, taxes and the supplier's price. */
function useLineQuote(fieldName: CellProps["fieldName"]) {
  const { getValues, setValue, clearErrors } = useFormContext();
  const [error, setError] = useState<string | null>(null);
  const set = (field: string, value: unknown) => setValue(fieldName(field), value, { shouldDirty: true });
  async function quote(productId: string | null, packagingId: string | null) {
    setError(null);
    set("unitPrice", "");
    set("taxDetail", "");
    set("packagingQuantity", "1");
    if (!productId) return set("uomId", null);
    const supplierId = (getValues("supplierId") as string | null) || null;
    const result = await purchaseLineQuote({ supplierId, productId, packagingId }).catch(() => ({ ok: false as const, error: "Sin conexión. Vuelve a seleccionar el producto." }));
    // The row may have changed, moved or been removed while waiting.
    if (getValues(fieldName("productId")) !== productId || ((getValues(fieldName("packagingId")) as string | null) || null) !== packagingId) return;
    if (!result.ok) return setError(result.error);
    set("uomId", result.data.uomId);
    set("packagingQuantity", result.data.packagingQuantity);
    set("taxDetail", result.data.taxDetail);
    if (result.data.unitPrice && !getValues(fieldName("unitPrice"))) set("unitPrice", result.data.unitPrice);
    clearErrors([fieldName("uomId"), fieldName("unitPrice")]);
  }
  return { error, quote, set };
}

function ProductCell({ fieldName, readOnly }: CellProps) {
  const { error, quote, set } = useLineQuote(fieldName);
  return (
    <div className="min-w-0">
      <FieldMany2One
        name={fieldName("productId")}
        label=""
        aria-label="Producto"
        readOnly={readOnly}
        onChange={productId => {
          set("packagingId", null);
          set("uomId", null);
          void quote(productId, null);
        }}
      />
      {error && <span role="alert" className="text-xs text-error">{error}</span>}
    </div>
  );
}

function PackagingCell({ fieldName, readOnly }: CellProps) {
  const { getValues } = useFormContext();
  const { error, quote } = useLineQuote(fieldName);
  return (
    <div className="min-w-0">
      <FieldMany2One
        name={fieldName("packagingId")}
        label=""
        aria-label="Empaque"
        placeholder="Por unidad"
        readOnly={readOnly}
        onChange={packagingId => void quote((getValues(fieldName("productId")) as string | null) || null, packagingId)}
      />
      {error && <span role="alert" className="text-xs text-error">{error}</span>}
    </div>
  );
}

/** Calculated cell: live in draft, the stored value afterwards. */
function AmountCell({ name, field, draft, decimals = 2 }: { name: string; field: "baseQuantity" | "subtotal"; draft: boolean; decimals?: number }) {
  const row = useWatch({ name }) as Row | undefined;
  // Quantity does not need a price to be shown.
  const value = draft ? previewLine(field === "baseQuantity" && row ? { ...row, unitPrice: row.unitPrice || "0" } : row, false)?.[field] : row?.[field];
  return <span className="block text-right tabular-nums">{typeof value === "string" ? formatDecimal(value, decimals) : "—"}</span>;
}

function TaxCell({ name }: { name: string }) {
  const detail = useWatch({ name }), applyTaxes = useWatch({ name: "applyTaxes" });
  const names = applyTaxes ? parseTaxes(detail).map(tax => tax.name).join(", ") : "";
  return <span className="text-sm">{names || "Sin impuestos"}</span>;
}

function Totals({ draft }: { draft: boolean }) {
  const rows = (useWatch({ name: "lineIds" }) ?? []) as Row[];
  const applyTaxes = useWatch({ name: "applyTaxes" }) === true;
  const [subtotal, taxTotal, withheldTotal, total] = useWatch({ name: ["subtotal", "taxTotal", "withheldTotal", "total"] }) as string[];
  const lines = rows.map(row => previewLine(row, applyTaxes));
  const complete = lines.filter((line): line is LineAmounts => line !== null);
  const totals = draft ? sumLines(complete) : { subtotal, taxTotal, withheldTotal, total };
  const money = (value: string) => formatDecimal(value || "0", 2, "MXN");
  const items = [["Subtotal", totals.subtotal], ["Impuestos", totals.taxTotal], ...(Number(totals.withheldTotal) ? [["Retenciones", `-${totals.withheldTotal}`]] : [])];
  return (
    <div className="ml-auto w-full max-w-xs p-2">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm tabular-nums">
        {items.map(([label, value]) => (
          <div key={label} className="contents">
            <dt>{label}</dt>
            <dd className="text-right">{money(value)}</dd>
          </div>
        ))}
        <dt className="border-t border-base-300 pt-1 font-semibold">Total MXN</dt>
        <dd className="border-t border-base-300 pt-1 text-right font-semibold">{money(totals.total)}</dd>
      </dl>
      {draft && complete.length < rows.length && <p className="mt-1 text-xs text-base-content/70">Hay líneas incompletas sin sumar.</p>}
    </div>
  );
}

function OrderFields({ config }: { config: ModelClientConfig }) {
  const state = useWatch({ name: "state" });
  const draft = state === "draft", submitted = state === "submitted", confirmed = state === "confirmed";
  const showPrices = !config.fieldAccess?.total?.noRead;
  return (
    <>
      <FormHeader>
        <FormButton action={actions.solicitar} invisible={!draft} />
        <FormButton action={actions.confirmar} invisible={!draft && !submitted} confirm="¿Confirmar la orden con el proveedor? Productos, precios e impuestos quedarán fijos." />
        <FormButton action={actions.volverABorrador} invisible={!submitted} variant="secondary" />
        <FormButton action={actions.cancelar} invisible={!draft && !submitted} variant="secondary" />
        <FormButton action={actions.cancelarConfirmada} invisible={!confirmed} variant="secondary" />
        <FieldSelect name="state" widget="statebar" readOnly />
      </FormHeader>
      <div className="col-span-full min-w-0">
        <FieldText name="name" widget="header" />
      </div>
      <FormGroup id="general" legend="Datos de la compra">
        <FieldMany2One name="supplierId" readOnly={!draft} direction="inline" />
        <FieldMany2One name="warehouseId" readOnly={!draft} direction="inline" />
        <FieldDate name="expectedDate" type="date" readOnly={!draft && !confirmed} direction="inline" />
        {/* Después de Borrador se muestra lo acordado, no el catálogo vigente. */}
        {draft
          ? <FieldMany2One name="paymentTermId" direction="inline" />
          : <FieldText name="paymentTerms" label="Condiciones de pago" readOnly direction="inline" />}
        <FieldBoolean name="applyTaxes" readOnly={!draft} direction="inline" />
      </FormGroup>
      <FormGroup id="information" legend="Seguimiento">
        <FieldText name="supplierReference" label="Referencia" readOnly={!draft && !confirmed} placeholder="Cotización o pedido del proveedor" direction="inline" />
        <FieldMany2One name="companyId" readOnly direction="inline" />
        <FieldDate name="confirmedAt" type="datetime" readOnly invisible={!confirmed && state !== "cancelled"} direction="inline" />
        <FieldText name="cancelReason" readOnly invisible={state !== "cancelled"} direction="inline" />
      </FormGroup>
      <Notebook id="orderInfo" defaultPage="products" label="Contenido de la orden">
        <NotebookPage name="products" label="Productos">
          <FieldOne2many
            name="lineIds"
            label=""
            aria-label="Productos"
            addLabel="Agregar producto"
            emptyText="Todavía no hay productos."
            readOnly={!draft}
            footer={showPrices ? <Totals draft={draft} /> : undefined}
          >
            {/* Producto sin ancho: toma el espacio restante de la tabla fija. */}
            <FieldOne2many.Column name="productId" render={({ fieldName, readOnly }) => <ProductCell fieldName={fieldName as CellProps["fieldName"]} readOnly={readOnly || !draft} />} />
            <FieldOne2many.Column name="packagingId" width="10%" render={({ fieldName, readOnly }) => <PackagingCell fieldName={fieldName as CellProps["fieldName"]} readOnly={readOnly || !draft} />} />
            <FieldOne2many.Column name="quantity" width="8%" align="right" />
            <FieldOne2many.Column name="baseQuantity" width="8%" align="right" render={({ index }) => <AmountCell name={`lineIds.${index}`} field="baseQuantity" draft={draft} />} />
            <FieldOne2many.Column name="uomId" width="7%" readOnly />
            <FieldOne2many.Column name="unitPrice" width="9%" align="right" invisible={!showPrices} />
            <FieldOne2many.Column name="discount" width="6%" align="right" invisible={!showPrices} />
            <FieldOne2many.Column name="taxDetail" width="10%" invisible={!showPrices} render={({ fieldName }) => <TaxCell name={fieldName("taxDetail")} />} />
            <FieldOne2many.Column name="subtotal" width="9%" align="right" invisible={!showPrices} render={({ index }) => <AmountCell name={`lineIds.${index}`} field="subtotal" draft={draft} />} />
          </FieldOne2many>
        </NotebookPage>
        <NotebookPage name="notes" label="Notas" className="p-1">
          <FormGroup id="notes" legend="Notas de la orden" fullWidth>
            <FieldText name="notes" widget="long" label="" aria-label="Notas" readOnly={!draft && !confirmed} />
          </FormGroup>
        </NotebookPage>
      </Notebook>
      {/* Campos que otros módulos añaden a este modelo (extensiones). */}
      <ModelExtensions />
    </>
  );
}
