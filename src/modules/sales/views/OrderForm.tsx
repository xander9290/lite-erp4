"use client";

import { useEffect, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { ChevronDown } from "lucide-react";
import ModelForm, { ModelExtensions } from "@/components/modules/ModelForm";
import Modal from "@/components/ui/alerts/Modal";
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
import { SalesOrderActions as actions } from "@/generated/orm/actions/sales/SalesOrder.actions";
import type { ModelClientConfig } from "@/lib/modules/config";
import { compareDecimals, formatDecimal, formatSignificant } from "@/lib/orm/decimal";
import { QuantityText, useUnitDecimals } from "@/modules/product/components/FieldQuantity";
import { computeLine, parseTaxes, sumLines, type LineAmounts } from "@/modules/product/lib/amounts";
import type { PriceOption } from "../lib/price-options";
import { saleAvailability, saleCustomerCredit, saleLineQuote, saleOrderDefaults, salePriceLists } from "../order-actions";
import ProductInfoButton from "./ProductInfoButton";

type Row = Record<string, unknown>;
type CellProps = { fieldName: (name: string) => string; readOnly: boolean };
type Available = Record<string, string> | null;
type PriceLists = Readonly<Record<string, readonly PriceOption[]>> | null;
type Defaults = NonNullable<Awaited<ReturnType<typeof saleOrderDefaults>>>;
const priceKey = (row: Row | undefined) => `${row?.productId ?? ""}:${row?.packagingId ?? ""}`;
const money = (value: string) => formatDecimal(value || "0", 2, "MXN");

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

/** Quantity does not need a price to be shown. */
const previewQuantity = (row: Row | undefined) => previewLine(row && { ...row, unitPrice: row.unitPrice || "0" }, false)?.baseQuantity;

/** Product and packaging share one lookup: unit, contents, taxes, sale price and the customer's discount. */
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
    const customerId = (getValues("customerId") as string | null) || null;
    const result = await saleLineQuote({ customerId, productId, packagingId }).catch(() => ({ ok: false as const, error: "Sin conexión. Vuelve a seleccionar el producto." }));
    // The row may have changed, moved or been removed while waiting.
    if (getValues(fieldName("productId")) !== productId || ((getValues(fieldName("packagingId")) as string | null) || null) !== packagingId) return;
    if (!result.ok) return setError(result.error);
    set("uomId", result.data.uomId);
    set("packagingQuantity", result.data.packagingQuantity);
    set("taxDetail", result.data.taxDetail);
    // What was typed while waiting wins.
    if (result.data.unitPrice && !getValues(fieldName("unitPrice"))) set("unitPrice", result.data.unitPrice);
    if (Number(getValues(fieldName("discount")) || 0) === 0) set("discount", result.data.discount);
    clearErrors([fieldName("uomId"), fieldName("unitPrice")]);
  }
  return { error, quote, set };
}

function ProductCell({ fieldName, readOnly, showPrices, onProduct }: CellProps & { showPrices: boolean; onProduct: () => void }) {
  const { error, quote, set } = useLineQuote(fieldName);
  const [warehouseId, productId, packagingId] = useWatch({ name: ["warehouseId", fieldName("productId"), fieldName("packagingId")] }) as (string | null | undefined)[];
  return (
    <div className="flex min-w-0 items-start gap-1">
      <div className="min-w-0 flex-1">
        <FieldMany2One
          name={fieldName("productId")}
          label=""
          aria-label="Producto"
          readOnly={readOnly}
          onChange={productId => {
            set("packagingId", null);
            set("uomId", null);
            void quote(productId, null);
            if (productId) onProduct();
          }}
        />
        {error && <span role="alert" className="text-xs text-error">{error}</span>}
      </div>
      {warehouseId && productId && <ProductInfoButton warehouseId={warehouseId} productId={productId} packagingId={packagingId || null} showPrices={showPrices} />}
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

/** The price can be typed; the arrow chooses one of the product's named prices. */
function PriceCell({ cellProps, name, prices, draft }: Pick<One2manyCellContext, "cellProps"> & { name: string; prices: PriceLists; draft: boolean }) {
  const { setValue } = useFormContext();
  const row = useWatch({ name }) as Row | undefined;
  const options = draft ? prices?.[priceKey(row)] ?? [] : [];
  const same = (price: string) => { try { return compareDecimals(price, String(row?.unitPrice)) === 0; } catch { return false; } };
  const chosen = options.findIndex(option => same(option.price));
  return (
    <div className="flex min-w-0 items-start">
      <div className="min-w-0 flex-1"><FieldDecimal {...cellProps} /></div>
      {options.length > 0 && (
        <div className="relative grid h-8 w-5 shrink-0 place-items-center rounded focus-within:outline-2 focus-within:outline-primary" title={options[chosen]?.name ?? "Precios del producto"}>
          <ChevronDown className="size-4" aria-hidden="true" />
          <select className="absolute inset-0 cursor-pointer opacity-0" aria-label="Precios del producto" autoComplete="off" value={chosen}
            onChange={event => {
              const option = options[Number(event.currentTarget.value)];
              if (option) setValue(`${name}.unitPrice`, option.price, { shouldDirty: true, shouldValidate: true });
            }}>
            {chosen < 0 && <option value={-1} disabled>Elige un precio</option>}
            {options.map((option, index) => <option key={option.name} value={index}>{option.name} · {money(option.price)}</option>)}
          </select>
        </div>
      )}
    </div>
  );
}

/** Calculated cell: live in draft, the stored value afterwards. */
function AmountCell({ name, field, draft }: { name: string; field: "baseQuantity" | "subtotal"; draft: boolean }) {
  const row = useWatch({ name }) as Row | undefined;
  const unit = useUnitDecimals(row?.uomId);
  const value = !draft ? row?.[field] : field === "baseQuantity" ? previewQuantity(row) : previewLine(row, false)?.subtotal;
  return <span className="block text-right tabular-nums">{typeof value !== "string" ? "—" : field === "baseQuantity" ? formatSignificant(value, unit) : formatDecimal(value, 2)}</span>;
}

/** Informative: nothing is reserved. Services and hidden stock show a dash. */
function AvailableCell({ name, available, draft }: { name: string; available: Available; draft: boolean }) {
  const row = useWatch({ name }) as Row | undefined;
  const stock = available?.[String(row?.productId ?? "")];
  if (stock === undefined) return <span className="block text-right">—</span>;
  const wanted = draft ? previewQuantity(row) : row?.baseQuantity;
  const short = typeof wanted === "string" && compareDecimals(wanted, stock) > 0;
  return (
    <span className={`block text-right tabular-nums ${short ? "font-semibold text-warning" : ""}`} title={short ? "No alcanza en este almacén" : undefined}>
      <QuantityText value={stock} uomId={row?.uomId} />
      {short && <span className="sr-only"> No alcanza en este almacén</span>}
    </span>
  );
}

function TaxCell({ name }: { name: string }) {
  const detail = useWatch({ name }), applyTaxes = useWatch({ name: "applyTaxes" });
  const names = applyTaxes ? parseTaxes(detail).map(tax => tax.name).join(", ") : "";
  return <span className="text-sm">{names || "Sin impuestos"}</span>;
}

function useTotals(draft: boolean) {
  const rows = (useWatch({ name: "lineIds" }) ?? []) as Row[];
  const applyTaxes = useWatch({ name: "applyTaxes" }) === true;
  const [subtotal, taxTotal, withheldTotal, total] = useWatch({ name: ["subtotal", "taxTotal", "withheldTotal", "total"] }) as string[];
  if (!draft) return { incomplete: false, totals: { subtotal, taxTotal, withheldTotal, total } };
  const complete = rows.map(row => previewLine(row, applyTaxes)).filter((line): line is LineAmounts => line !== null);
  return { incomplete: complete.length < rows.length, totals: sumLines(complete) };
}

function Totals({ draft }: { draft: boolean }) {
  const { totals, incomplete } = useTotals(draft);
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
      {incomplete && <p className="mt-1 text-xs text-base-content/70">Hay líneas incompletas sin sumar.</p>}
    </div>
  );
}

/** Live credit of the customer. The server checks it again when the order is confirmed. */
function CreditStatus({ draft }: { draft: boolean }) {
  const [customerId, id, mode] = useWatch({ name: ["customerId", "id", "paymentMode"] }) as (string | null | undefined)[];
  const { totals } = useTotals(draft);
  const key = customerId ? `${customerId}:${id ?? ""}` : "";
  const [loaded, setLoaded] = useState<{ key: string; credit: Awaited<ReturnType<typeof saleCustomerCredit>> } | null>(null);
  useEffect(() => {
    if (!customerId) return;
    let current = true;
    void saleCustomerCredit({ customerId, orderId: id || null }).catch(() => null).then(credit => { if (current) setLoaded({ key, credit }); });
    return () => { current = false; };
  }, [customerId, id, key]);
  const credit = loaded?.key === key ? loaded.credit : null;
  if (!key || !credit) return null;
  if (credit.suspended) return <p role="status" className="text-sm text-warning">Crédito suspendido: sólo se le vende de contado.</p>;
  if (!credit.hasCredit) return <p className="text-sm text-base-content/70">Este cliente no tiene crédito.</p>;
  const exceeded = mode === "credit" && compareDecimals(totals.total || "0", credit.available) > 0;
  return (
    <div className="text-sm">
      <p>Crédito disponible: <strong className="tabular-nums">{money(credit.available)}</strong> de {money(credit.creditLimit)}</p>
      {exceeded && <p role="status" className="text-warning">El pedido lo supera: necesita autorización de un Administrador.</p>}
    </div>
  );
}

/** Asked again when the warehouse or the products change. */
function useAvailability(): Available {
  const warehouseId = useWatch({ name: "warehouseId" }) as string | null | undefined;
  const rows = (useWatch({ name: "lineIds" }) ?? []) as Row[];
  const products = [...new Set(rows.flatMap(row => row.productId ? [String(row.productId)] : []))].sort().join(",");
  const key = warehouseId && products ? `${warehouseId}:${products}` : "";
  const [loaded, setLoaded] = useState<{ key: string; stock: Available } | null>(null);
  useEffect(() => {
    if (!warehouseId || !products) return;
    let current = true;
    void saleAvailability({ warehouseId, productIds: products.split(",") }).catch(() => null).then(stock => { if (current) setLoaded({ key, stock }); });
    return () => { current = false; };
  }, [warehouseId, products, key]);
  return loaded?.key === key ? loaded.stock : null;
}

/** Named prices of the draft's products, asked once for all the lines. */
function usePrices(enabled: boolean): PriceLists {
  const rows = (useWatch({ name: "lineIds" }) ?? []) as Row[];
  const key = enabled ? [...new Set(rows.filter(row => row.productId).map(priceKey))].sort().join(",") : "";
  const [loaded, setLoaded] = useState<{ key: string; lists: PriceLists } | null>(null);
  useEffect(() => {
    if (!key) return;
    let current = true;
    const keys = key.split(",");
    const lines = keys.map(item => { const [productId, packagingId] = item.split(":"); return { productId, packagingId: packagingId || null }; });
    void salePriceLists(lines).catch(() => null).then(lists => { if (current) setLoaded({ key, lists: lists && Object.fromEntries(keys.map((item, index) => [item, lists[index]])) }); });
    return () => { current = false; };
  }, [key]);
  // While a new line loads, the others keep their list.
  return key ? loaded?.lists ?? null : null;
}

/** A new quotation shows who attends and, when the branch has only one, the warehouse. Nothing counts as typed. */
function useOrderDefaults() {
  const { getValues, resetField } = useFormContext();
  const [id, attendedById] = useWatch({ name: ["id", "attendedById"] }) as (string | null | undefined)[];
  const pending = !id && !attendedById;
  useEffect(() => {
    if (!pending) return;
    let current = true;
    void saleOrderDefaults().catch(() => null).then(result => {
      if (!current || !result) return;
      resetField("attendedById", { defaultValue: result.userId });
      if (result.warehouses.length === 1 && !getValues("warehouseId")) {
        if (result.companyId) resetField("companyId", { defaultValue: result.companyId });
        resetField("warehouseId", { defaultValue: result.warehouses[0].id });
      }
    });
    return () => { current = false; };
  }, [pending, getValues, resetField]);
}

/** Asked when the first product is captured and the branch has several warehouses, or none. */
function WarehouseDialog({ onClose }: { onClose: () => void }) {
  const { setValue } = useFormContext();
  const [loaded, setLoaded] = useState<{ warehouses: Defaults["warehouses"] | null } | null>(null);
  useEffect(() => {
    let current = true;
    void saleOrderDefaults().catch(() => null).then(result => { if (current) setLoaded({ warehouses: result?.warehouses ?? null }); });
    return () => { current = false; };
  }, []);
  const warehouses = loaded?.warehouses;
  return (
    <Modal open title="¿De qué almacén sale la venta?" size="sm" onClose={onClose}
      footer={<button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>Elegir después</button>}>
      {!loaded && <p role="status" className="text-sm">Consultando…</p>}
      {loaded && !warehouses && <p role="alert" className="text-sm text-error">No se pudieron consultar los almacenes. Elígelo en «Almacén de salida».</p>}
      {warehouses?.length === 0 && <p className="text-sm">Ningún almacén de la sucursal entrega ventas. En Inventario → Configuración → Tipos de operación, crea uno de clase Entrega.</p>}
      <div className="flex flex-col gap-2">
        {warehouses?.map(warehouse => (
          <button key={warehouse.id} type="button" className="btn btn-soft btn-sm justify-start" onClick={() => {
            setValue("warehouseId", warehouse.id, { shouldDirty: true, shouldValidate: true });
            onClose();
          }}>{warehouse.name}</button>
        ))}
      </div>
    </Modal>
  );
}

function OrderFields({ config }: { config: ModelClientConfig }) {
  const [state, creditReason] = useWatch({ name: ["state", "creditReason"] });
  const { getValues, setValue } = useFormContext();
  const [askWarehouse, setAskWarehouse] = useState(false);
  const available = useAvailability();
  const draft = state === "draft", submitted = state === "submitted", confirmed = state === "confirmed", cancelled = state === "cancelled";
  const open = draft || submitted;
  const showPrices = !config.fieldAccess?.total?.noRead;
  const prices = usePrices(draft && showPrices);
  useOrderDefaults();
  return (
    <>
      <FormHeader>
        <FormButton action={actions.confirmar} invisible={!open} confirm="¿Confirmar el pedido? Productos, precios, impuestos y forma de venta quedarán fijos." />
        <FormButton action={actions.solicitar} invisible={!draft} variant="secondary" />
        <FormButton action={actions.autorizarCredito} invisible={!submitted} variant="secondary" />
        <FormButton action={actions.volverACotizacion} invisible={!submitted} variant="secondary" />
        <FormButton action={actions.cancelar} invisible={!open} variant="secondary" />
        <FormButton action={actions.cancelarConfirmado} invisible={!confirmed} variant="secondary" />
        <FieldSelect name="state" widget="statebar" readOnly />
      </FormHeader>
      <div className="col-span-full min-w-0">
        <FieldText name="name" widget="header" />
      </div>
      <FormGroup id="general" legend="Datos de la venta">
        <FieldMany2One name="customerId" readOnly={!draft} direction="inline" />
        <FieldMany2One name="warehouseId" readOnly={!draft} direction="inline" />
        {/* Los términos mostrados son de la otra forma de venta: el servidor copia los suyos al guardar. */}
        <FieldSelect name="paymentMode" readOnly={!draft} onChange={() => { setValue("paymentTerms", null); setValue("paymentDays", null); }} direction="inline" />
        <FieldDate name="validUntil" type="date" readOnly={!draft} direction="inline" />
        <FieldDate name="expectedDate" type="date" readOnly={!draft && !confirmed} direction="inline" />
        <FieldText name="customerReference" label="Referencia" readOnly={!draft && !confirmed} placeholder="Pedido u orden del cliente" direction="inline" />
        <FieldBoolean name="applyTaxes" readOnly={!draft} direction="inline" />
      </FormGroup>
      <FormGroup id="information" legend="Condiciones y seguimiento">
        {showPrices && <FieldText name="paymentTerms" readOnly placeholder="Se copian al guardar" direction="inline" />}
        <FieldMany2One name="salesAgentId" readOnly placeholder="Sin agente asignado" direction="inline" />
        <FieldMany2One name="attendedById" readOnly direction="inline" />
        <FieldMany2One name="companyId" readOnly direction="inline" />
        <FieldDate name="confirmedAt" type="datetime" readOnly invisible={!confirmed && !cancelled} direction="inline" />
        <FieldText name="creditReason" label="Crédito autorizado" readOnly invisible={!creditReason} direction="inline" />
        <FieldText name="cancelReason" readOnly invisible={!cancelled} direction="inline" />
        {showPrices && open && <CreditStatus draft={draft} />}
      </FormGroup>
      <Notebook id="orderInfo" defaultPage="products" label="Contenido del pedido">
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
            <FieldOne2many.Column name="productId" render={({ fieldName, readOnly }) => <ProductCell fieldName={fieldName as CellProps["fieldName"]} readOnly={readOnly || !draft} showPrices={showPrices} onProduct={() => { if (!getValues("warehouseId")) setAskWarehouse(true); }} />} />
            <FieldOne2many.Column name="packagingId" width="10%" render={({ fieldName, readOnly }) => <PackagingCell fieldName={fieldName as CellProps["fieldName"]} readOnly={readOnly || !draft} />} />
            <FieldOne2many.Column name="quantity" width="8%" align="right" render={({ cellProps, fieldName }) => <QuantityCell cellProps={cellProps} fieldName={fieldName} />} />
            <FieldOne2many.Column name="baseQuantity" width="8%" align="right" render={({ index }) => <AmountCell name={`lineIds.${index}`} field="baseQuantity" draft={draft} />} />
            <FieldOne2many.Column name="packagingQuantity" label="Disponible" width="8%" align="right" readOnly invisible={cancelled} render={({ index }) => <AvailableCell name={`lineIds.${index}`} available={available} draft={draft} />} />
            <FieldOne2many.Column name="uomId" width="9%" readOnly />
            <FieldOne2many.Column name="unitPrice" width="10%" align="right" invisible={!showPrices} render={({ cellProps, index }) => <PriceCell cellProps={cellProps} name={`lineIds.${index}`} prices={prices} draft={draft} />} />
            <FieldOne2many.Column name="discount" width="6%" align="right" invisible={!showPrices} />
            <FieldOne2many.Column name="taxDetail" width="10%" invisible={!showPrices} render={({ fieldName }) => <TaxCell name={fieldName("taxDetail")} />} />
            <FieldOne2many.Column name="subtotal" width="9%" align="right" invisible={!showPrices} render={({ index }) => <AmountCell name={`lineIds.${index}`} field="subtotal" draft={draft} />} />
          </FieldOne2many>
        </NotebookPage>
        <NotebookPage name="notes" label="Notas" className="p-1">
          <FormGroup id="notes" legend="Notas del pedido" fullWidth>
            <FieldText name="notes" widget="long" label="" aria-label="Notas" readOnly={!draft && !confirmed} />
          </FormGroup>
        </NotebookPage>
      </Notebook>
      {askWarehouse && <WarehouseDialog onClose={() => setAskWarehouse(false)} />}
      {/* Campos que otros módulos añaden a este modelo (extensiones). */}
      <ModelExtensions />
    </>
  );
}
