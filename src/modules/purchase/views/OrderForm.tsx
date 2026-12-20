"use client";

import { useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import ModelForm, { ModelChildCollections, ModelExtensions } from "@/components/modules/ModelForm";
import FieldBoolean from "@/components/ui/form/FieldBoolean";
import FieldDate from "@/components/ui/form/FieldDate";
import FieldDecimal from "@/components/ui/form/FieldDecimal";
import FieldMany2One from "@/components/ui/form/FieldMany2One";
import FieldOne2many, { type One2manyCellContext } from "@/components/ui/form/FieldOne2many";
import FieldSelect from "@/components/ui/form/FieldSelect";
import FieldText from "@/components/ui/form/FieldText";
import FormButton from "@/components/ui/form/FormButton";
import FormGroup from "@/components/ui/form/FormGroup";
import FormHeader from "@/components/ui/form/FormHeader";
import Notebook from "@/components/ui/form/Notebook";
import NotebookPage from "@/components/ui/form/NotebookPage";
import { PurchaseOrderActions as actions } from "@/generated/orm/actions/purchase/PurchaseOrder.actions";
import type { ModelClientConfig } from "@/lib/modules/config";
import { compareDecimals, formatDecimal, formatSignificant } from "@/lib/orm/decimal";
import { QuantityText, quantityCell, useUnitDecimals } from "@/modules/product/components/FieldQuantity";
import { computeLine, parseTaxes, sumLines, type LineAmounts } from "../lib/amounts";
import { isPositive, pendingQuantity, type Progress } from "../lib/pending";
import { purchaseLineQuote } from "../order-actions";
import OrderPrint from "./OrderPrint";
import ReceiveButton from "./ReceiveButton";
import ScanInput from "./ScanInput";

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
    set("discount", "0");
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
    // Same rule: what was typed while waiting wins.
    if (Number(getValues(fieldName("discount")) || 0) === 0) set("discount", result.data.discount);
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

/** With a packaging the quantity counts packagings; otherwise it uses the unit's decimals. */
function QuantityCell({ cellProps, fieldName }: Pick<One2manyCellContext, "cellProps" | "fieldName">) {
  const unit = useUnitDecimals(useWatch({ name: fieldName("uomId") })), packagingId = useWatch({ name: fieldName("packagingId") });
  return <FieldDecimal {...cellProps} decimals={packagingId ? 0 : unit} />;
}

/** Calculated cell: live in draft, the stored value afterwards. */
function AmountCell({ name, field, draft }: { name: string; field: "baseQuantity" | "subtotal"; draft: boolean }) {
  const row = useWatch({ name }) as Row | undefined;
  const unit = useUnitDecimals(row?.uomId);
  // Quantity does not need a price to be shown.
  const value = draft ? previewLine(field === "baseQuantity" && row ? { ...row, unitPrice: row.unitPrice || "0" } : row, false)?.[field] : row?.[field];
  return <span className="block text-right tabular-nums">{typeof value !== "string" ? "—" : field === "baseQuantity" ? formatSignificant(value, unit) : formatDecimal(value, 2)}</span>;
}

/** What the order still waits for; a closed shortage is no longer pending, but stays visible. */
function PendingCell({ name }: { name: string }) {
  const row = useWatch({ name }) as (Progress & Row) | undefined;
  if (!row) return null;
  const pending = pendingQuantity(row);
  return (
    <span className="block text-right tabular-nums">
      <span className={isPositive(pending) ? "font-semibold text-warning" : ""}><QuantityText value={pending} uomId={row.uomId} /></span>
      {isPositive(row.closedQuantity) && <span className="block text-xs text-base-content/70">Cerrado: <QuantityText value={row.closedQuantity} uomId={row.uomId} /></span>}
    </span>
  );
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
  const minimum = String(useWatch({ name: "minimumOrder" }) || "0");
  const belowMinimum = draft && rows.length > 0 && compareDecimals(totals.subtotal, minimum) < 0;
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
      {belowMinimum && <p role="status" className="mt-1 text-xs text-warning">Por debajo del pedido mínimo del proveedor: {money(minimum)} sin impuestos.</p>}
    </div>
  );
}

/** Stored values: a draft has amounts without dates, because nothing has been agreed yet. */
function PaymentCell({ name, kind }: { name: string; kind: "date" | "money" }) {
  const value = useWatch({ name }) as string | null | undefined;
  if (kind === "date") return <span className="text-sm">{value ? value.split("-").reverse().join("/") : "Al confirmar"}</span>;
  return <span className="block text-right tabular-nums">{formatDecimal(value || "0", 2)}</span>;
}

function PaymentTerms({ draft }: { draft: boolean }) {
  const id = useWatch({ name: "id" });
  return (
    <FieldOne2many
      name="paymentIds"
      label=""
      aria-label="Condiciones de pago"
      emptyText={draft && !id ? "Guarda la orden para traer las condiciones del proveedor." : "No hay condiciones de pago en esta orden."}
      readOnly
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-base-content/70">
            {draft
              ? "Se copian del proveedor. Los importes se recalculan al guardar y las fechas, al confirmar."
              : "Cada opción cubre el total con impuestos. Fechas estimadas desde la confirmación; la factura del proveedor usará la suya."}
          </p>
          <FormButton action={actions.actualizarCondiciones} invisible={!draft || !id} variant="secondary" />
        </div>
      }
    >
      <FieldOne2many.Column name="name" />
      <FieldOne2many.Column name="days" width="10%" align="right" />
      <FieldOne2many.Column name="discount" width="10%" align="right" />
      <FieldOne2many.Column name="dueDate" width="14%" render={({ fieldName }) => <PaymentCell name={fieldName("dueDate")} kind="date" />} />
      <FieldOne2many.Column name="saving" width="11%" align="right" render={({ fieldName }) => <PaymentCell name={fieldName("saving")} kind="money" />} />
      <FieldOne2many.Column name="amount" width="13%" align="right" render={({ fieldName }) => <PaymentCell name={fieldName("amount")} kind="money" />} />
      <FieldOne2many.Column name="notes" width="20%" />
    </FieldOne2many>
  );
}

function OrderFields({ config }: { config: ModelClientConfig }) {
  const state = useWatch({ name: "state" });
  const closeReason = useWatch({ name: "closeReason" });
  const { setValue } = useFormContext();
  const draft = state === "draft", submitted = state === "submitted", confirmed = state === "confirmed", partial = state === "partial";
  const open = confirmed || partial, received = state === "received", agreed = open || received;
  const showPrices = !config.fieldAccess?.total?.noRead;
  return (
    <>
      <FormHeader>
        <FormButton action={actions.solicitar} invisible={!draft} />
        <FormButton action={actions.confirmar} invisible={!draft && !submitted} confirm="¿Confirmar la orden con el proveedor? Productos, precios, impuestos y condiciones de pago quedarán fijos." />
        <FormButton action={actions.volverABorrador} invisible={!submitted} variant="secondary" />
        <FormButton action={actions.cancelar} invisible={!draft && !submitted} variant="secondary" />
        <ReceiveButton invisible={!open} />
        <FormButton action={actions.cerrarFaltantes} invisible={!partial} variant="secondary" confirm="¿Dejar de esperar lo que falta? La orden quedará como Recibida y ese pendiente ya no podrá recibirse." />
        <FormButton action={actions.cancelarConfirmada} invisible={!confirmed} variant="secondary" />
        <OrderPrint />
        <FieldSelect name="state" widget="statebar" readOnly />
      </FormHeader>
      <div className="col-span-full min-w-0">
        <FieldText name="name" widget="header" />
      </div>
      <FormGroup id="general" legend="Datos de la compra">
        {/* Las condiciones mostradas son del proveedor anterior: se traen las nuevas al guardar. */}
        <FieldMany2One name="supplierId" readOnly={!draft} onChange={() => setValue("paymentIds", [], { shouldDirty: true })} direction="inline" />
        <FieldMany2One name="warehouseId" readOnly={!draft} direction="inline" />
        <FieldDate name="expectedDate" type="date" readOnly={!draft && !open} direction="inline" />
        <FieldText name="supplierReference" label="Referencia" readOnly={!draft && !agreed} placeholder="Cotización o pedido del proveedor" direction="inline" />
        <FieldBoolean name="applyTaxes" readOnly={!draft} direction="inline" />
      </FormGroup>
      <FormGroup id="information" legend="Condiciones y seguimiento">
        <FieldText name="paymentTerms" readOnly placeholder="Elige un proveedor" direction="inline" />
        {showPrices && <FieldDecimal name="minimumOrder" label="Pedido mínimo" readOnly direction="inline" />}
        <FieldMany2One name="companyId" readOnly direction="inline" />
        <FieldDate name="confirmedAt" type="datetime" readOnly invisible={!agreed && state !== "cancelled"} direction="inline" />
        <FieldText name="cancelReason" readOnly invisible={state !== "cancelled"} direction="inline" />
        <FieldText name="closeReason" label="Faltantes cerrados" readOnly invisible={!closeReason} direction="inline" />
      </FormGroup>
      <Notebook id="orderInfo" defaultPage="products" label="Contenido de la orden">
        <NotebookPage name="products" label="Productos">
          {draft && <ScanInput />}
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
            <FieldOne2many.Column name="quantity" width="8%" align="right" render={({ cellProps, fieldName }) => <QuantityCell cellProps={cellProps} fieldName={fieldName} />} />
            <FieldOne2many.Column name="baseQuantity" width="8%" align="right" render={({ index }) => <AmountCell name={`lineIds.${index}`} field="baseQuantity" draft={draft} />} />
            <FieldOne2many.Column name="uomId" width="9%" readOnly />
            <FieldOne2many.Column name="unitPrice" width="9%" align="right" invisible={!showPrices} />
            <FieldOne2many.Column name="discount" width="6%" align="right" invisible={!showPrices} />
            <FieldOne2many.Column name="taxDetail" width="10%" invisible={!showPrices || agreed} render={({ fieldName }) => <TaxCell name={fieldName("taxDetail")} />} />
            <FieldOne2many.Column name="subtotal" width="9%" align="right" invisible={!showPrices} render={({ index }) => <AmountCell name={`lineIds.${index}`} field="subtotal" draft={draft} />} />
            {/* Una vez acordada, interesa lo que falta por llegar; los impuestos siguen en los totales. */}
            <FieldOne2many.Column name="receivedQuantity" width="8%" align="right" readOnly invisible={!agreed} render={quantityCell} />
            <FieldOne2many.Column name="closedQuantity" label="Pendiente" width="8%" align="right" readOnly invisible={!agreed} render={({ index }) => <PendingCell name={`lineIds.${index}`} />} />
          </FieldOne2many>
        </NotebookPage>
        {(partial || received) && (
          <NotebookPage name="receipts" label="Recepciones">
            <ModelChildCollections name="receiptIds" frame={false} create={false} />
          </NotebookPage>
        )}
        {showPrices && (
          <NotebookPage name="payments" label="Condiciones de pago">
            <PaymentTerms draft={draft} />
          </NotebookPage>
        )}
        <NotebookPage name="notes" label="Notas" className="p-1">
          <FormGroup id="notes" legend="Notas de la orden" fullWidth>
            <FieldText name="notes" widget="long" label="" aria-label="Notas" readOnly={!draft && !agreed} />
          </FormGroup>
        </NotebookPage>
      </Notebook>
      {/* Campos que otros módulos añaden a este modelo (extensiones). */}
      <ModelExtensions />
    </>
  );
}
