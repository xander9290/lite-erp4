"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { ChevronDown } from "lucide-react";
import ModelForm, { ModelChildCollections, ModelExtensions } from "@/components/modules/ModelForm";
import Modal from "@/components/ui/alerts/Modal";
import FieldBoolean from "@/components/ui/form/FieldBoolean";
import FieldDate from "@/components/ui/form/FieldDate";
import FieldDecimal from "@/components/ui/form/FieldDecimal";
import FieldMany2One from "@/components/ui/form/FieldMany2One";
import FieldOne2many, { type One2manyCellContext } from "@/components/ui/form/FieldOne2many";
import FieldSelect from "@/components/ui/form/FieldSelect";
import FieldText from "@/components/ui/form/FieldText";
import { fieldDirectionClassName, fieldInputClassName, fieldLabelClassName } from "@/components/ui/form/field.styles";
import FormButton from "@/components/ui/form/FormButton";
import FormGroup from "@/components/ui/form/FormGroup";
import FormHeader from "@/components/ui/form/FormHeader";
import Notebook from "@/components/ui/form/Notebook";
import NotebookPage from "@/components/ui/form/NotebookPage";
import { SalesOrderActions as actions } from "@/generated/orm/actions/sales/SalesOrder.actions";
import type { ModelClientConfig } from "@/lib/modules/config";
import { compareDecimals, formatDecimal, formatSignificant, normalizeDecimal } from "@/lib/orm/decimal";
import { quantityCell, QuantityText, useUnitDecimals } from "@/modules/product/components/FieldQuantity";
import { computeLine, parseTaxes, sumLines, type LineAmounts } from "@/modules/product/lib/amounts";
import { isPositive } from "@/modules/product/lib/quantities";
import { pendingQuantity, type Progress } from "../lib/pending";
import { priceChoices } from "../lib/price-options";
import { saleAvailability, saleCustomerCredit, saleLineQuote, saleOrderDefaults, saleOrderPrices } from "../order-actions";
import DeliverButton from "./DeliverButton";
import ProductInfoButton from "./ProductInfoButton";

type Row = Record<string, unknown>;
type CellProps = { fieldName: (name: string) => string; readOnly: boolean };
type Available = Record<string, string> | null;
type Prices = Awaited<ReturnType<typeof saleOrderPrices>>;
type Defaults = NonNullable<Awaited<ReturnType<typeof saleOrderDefaults>>>;
const samePrice = (a: unknown, b: string | null) => { try { return b !== null && compareDecimals(normalizeDecimal(String(a), { precision: 24, scale: 6 }), b) === 0; } catch { return false; } };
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

/** Product and packaging share one lookup: unit, contents, taxes and the customer's discount. PriceCell proposes the price. */
function useLineQuote(fieldName: CellProps["fieldName"]) {
  const { getValues, setValue, clearErrors } = useFormContext();
  const [error, setError] = useState<string | null>(null);
  const set = (field: string, value: unknown) => setValue(fieldName(field), value, { shouldDirty: true });
  async function quote(productId: string | null, packagingId: string | null) {
    setError(null);
    set("uomId", null);
    set("unitPrice", "");
    set("taxDetail", "");
    set("packagingQuantity", "1");
    set("discount", "0");
    if (!productId) return;
    const customerId = (getValues("customerId") as string | null) || null;
    const result = await saleLineQuote({ customerId, productId, packagingId }).catch(() => ({ ok: false as const, error: "Sin conexión. Vuelve a seleccionar el producto." }));
    // The row may have changed, moved or been removed while waiting.
    if (getValues(fieldName("productId")) !== productId || ((getValues(fieldName("packagingId")) as string | null) || null) !== packagingId) return;
    if (!result.ok) return setError(result.error);
    set("uomId", result.data.uomId);
    set("packagingQuantity", result.data.packagingQuantity);
    set("taxDetail", result.data.taxDetail);
    // What was typed while waiting wins.
    if (Number(getValues(fieldName("discount")) || 0) === 0) set("discount", result.data.discount);
    clearErrors([fieldName("uomId"), fieldName("unitPrice")]);
  }
  return { error, quote, set };
}

function ProductCell({ fieldName, readOnly, showPrices, onProduct }: CellProps & { showPrices: boolean; onProduct: () => void }) {
  const { error, quote, set } = useLineQuote(fieldName);
  const [warehouseId, productId] = useWatch({ name: ["warehouseId", fieldName("productId")] }) as (string | null | undefined)[];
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
      {warehouseId && productId && <ProductInfoButton warehouseId={warehouseId} productId={productId} showPrices={showPrices} />}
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

/**
 * The price can be typed; the arrow chooses one of the lists. While it is still the proposed one it
 * follows the quantity; a price chosen or typed by hand stays, and so do the lines when the customer changes.
 */
function PriceCell({ cellProps, name, prices, draft }: Pick<One2manyCellContext, "cellProps"> & { name: string; prices: Prices; draft: boolean }) {
  const { getValues, setValue, clearErrors } = useFormContext();
  const row = useWatch({ name }) as Row | undefined;
  const rows = draft && row?.productId ? prices?.products[String(row.productId)] : undefined;
  const offer = rows ? priceChoices(rows, prices!.customerListId, String(row?.quantity ?? ""), String(row?.packagingQuantity || "1")) : null;
  const proposal = offer ? offer.proposal : undefined, uomId = row?.uomId;
  const key = `${row?.productId ?? ""}:${row?.packagingId ?? ""}:${prices?.customerListId ?? ""}`;
  const last = useRef<{ key: string; proposal: string | null } | null>(null);
  useEffect(() => {
    if (proposal === undefined) return;
    const before = last.current, current = getValues(`${name}.unitPrice`);
    last.current = { key, proposal };
    const follows = !current ? proposal !== null : before?.key === key && before.proposal !== proposal && samePrice(current, before.proposal);
    if (!follows) return;
    setValue(`${name}.unitPrice`, proposal ?? "", { shouldDirty: true });
    clearErrors(`${name}.unitPrice`);
    // `uomId` changes when a product or packaging is chosen again, which also clears the price.
  }, [key, proposal, uomId, name, getValues, setValue, clearErrors]);
  const choices = offer?.choices ?? [];
  // Two lists may charge the same: show the customer's first.
  const match = (id: string | null | undefined) => choices.find(choice => (id === undefined || choice.pricelistId === id) && samePrice(row?.unitPrice, choice.price));
  const chosen = match(prices?.customerListId ?? null) ?? match(undefined);
  return (
    <div className="flex min-w-0 items-start">
      <div className="min-w-0 flex-1"><FieldDecimal {...cellProps} /></div>
      {choices.length > 0 && (
        <div className="relative grid h-8 w-5 shrink-0 place-items-center rounded focus-within:outline-2 focus-within:outline-primary" title={chosen?.name ?? "Precios de venta"}>
          <ChevronDown className="size-4" aria-hidden="true" />
          <select className="absolute inset-0 cursor-pointer opacity-0" aria-label="Precios de venta del producto" autoComplete="off" value={chosen?.pricelistId ?? ""}
            onChange={event => {
              const choice = choices.find(item => item.pricelistId === event.currentTarget.value);
              if (choice?.price) setValue(`${name}.unitPrice`, choice.price, { shouldDirty: true, shouldValidate: true });
            }}>
            {!chosen && <option value="" disabled>Elige un precio</option>}
            {choices.map(choice => (
              <option key={choice.pricelistId} value={choice.pricelistId} disabled={choice.price === null}>
                {choice.name}{choice.pricelistId === prices?.customerListId ? " (cliente)" : ""} · {choice.price === null ? `desde ${formatSignificant(choice.from, 0)} unidades` : money(choice.price)}
              </option>
            ))}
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

/** What is still to be delivered; a closed remainder is no longer pending, but stays visible. */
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

/** Informative: nothing is reserved. Services and hidden stock show a dash. */
function AvailableCell({ name, available, draft }: { name: string; available: Available; draft: boolean }) {
  const row = useWatch({ name }) as Row | undefined;
  const stock = available?.[String(row?.productId ?? "")];
  if (stock === undefined) return <span className="block text-right">—</span>;
  const wanted = draft ? previewQuantity(row) : row && pendingQuantity(row);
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
      {mode === "credit" && credit.overdue && <p role="status" className="text-warning">Tiene facturas vencidas: necesita autorización de un Administrador.</p>}
      {exceeded && <p role="status" className="text-warning">El pedido lo supera: necesita autorización de un Administrador.</p>}
    </div>
  );
}

/** Asked again when the warehouse or the products change, and after each delivery. */
function useAvailability(): Available {
  const warehouseId = useWatch({ name: "warehouseId" }) as string | null | undefined;
  const rows = (useWatch({ name: "lineIds" }) ?? []) as Row[];
  const products = [...new Set(rows.flatMap(row => row.productId ? [String(row.productId)] : []))].sort().join(",");
  const delivered = rows.map(row => String(row.deliveredQuantity ?? "")).join(",");
  const key = warehouseId && products ? `${warehouseId}:${products}:${delivered}` : "";
  const [loaded, setLoaded] = useState<{ key: string; stock: Available } | null>(null);
  useEffect(() => {
    if (!warehouseId || !products) return;
    let current = true;
    void saleAvailability({ warehouseId, productIds: products.split(",") }).catch(() => null).then(stock => { if (current) setLoaded({ key, stock }); });
    return () => { current = false; };
  }, [warehouseId, products, key]);
  return loaded?.key === key ? loaded.stock : null;
}

/** The customer's list and, while drafting, the prices of the products, asked once for all the lines. */
function usePrices(enabled: boolean, draft: boolean): Prices {
  const customerId = (useWatch({ name: "customerId" }) as string | null | undefined) || null;
  const rows = (useWatch({ name: "lineIds" }) ?? []) as Row[];
  const products = enabled && draft ? [...new Set(rows.flatMap(row => row.productId ? [String(row.productId)] : []))].sort().join(",") : "";
  const [prices, setPrices] = useState<Prices>(null);
  useEffect(() => {
    if (!enabled || (!customerId && !products)) return;
    let current = true;
    void saleOrderPrices({ customerId, productIds: products ? products.split(",") : [] }).catch(() => null).then(result => { if (current) setPrices(result); });
    return () => { current = false; };
  }, [enabled, customerId, products]);
  // While a new product loads, the other lines keep their prices.
  return enabled && (customerId || products) ? prices : null;
}

/** Informative: it belongs to the contact and is not stored in the order. */
function CustomerPriceList({ prices }: { prices: Prices }) {
  const id = useId(), customerId = useWatch({ name: "customerId" }), list = prices?.list;
  if (!customerId || !list) return null;
  return (
    <div className={fieldDirectionClassName("inline", "Precio de venta")}>
      <label htmlFor={id} className={fieldLabelClassName("inline")}>Precio de venta</label>
      <input id={id} type="text" readOnly autoComplete="off" className={fieldInputClassName} value={list.assigned ? list.name : `${list.name} (predeterminado)`} />
    </div>
  );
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
  const [state, creditReason, closeReason] = useWatch({ name: ["state", "creditReason", "closeReason"] });
  const { getValues, setValue } = useFormContext();
  const [askWarehouse, setAskWarehouse] = useState(false);
  const available = useAvailability();
  const draft = state === "draft", submitted = state === "submitted", confirmed = state === "confirmed", cancelled = state === "cancelled";
  const partial = state === "partial", delivered = state === "delivered";
  const open = draft || submitted, agreed = confirmed || partial || delivered;
  const showPrices = !config.fieldAccess?.total?.noRead;
  const prices = usePrices(showPrices, draft);
  useOrderDefaults();
  return (
    <>
      <FormHeader>
        <FormButton action={actions.confirmar} invisible={!open} confirm="¿Confirmar el pedido? Productos, precios, impuestos y forma de venta quedarán fijos." />
        <FormButton action={actions.solicitar} invisible={!draft} variant="secondary" />
        <FormButton action={actions.autorizarCredito} invisible={!submitted} variant="secondary" />
        <FormButton action={actions.volverACotizacion} invisible={!submitted} variant="secondary" />
        <FormButton action={actions.cancelar} invisible={!open} variant="secondary" />
        <DeliverButton invisible={!confirmed && !partial} />
        <FormButton action={actions.cerrarPendientes} invisible={!partial} variant="secondary" confirm="¿Dejar de entregar lo que falta? El pedido quedará como Entregado y ese pendiente ya no podrá entregarse." />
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
        <FieldDate name="expectedDate" type="date" readOnly={!draft && !agreed} direction="inline" />
        <FieldText name="customerReference" label="Referencia" readOnly={!draft && !agreed} placeholder="Pedido u orden del cliente" direction="inline" />
        <FieldBoolean name="applyTaxes" readOnly={!draft} direction="inline" />
      </FormGroup>
      <FormGroup id="information" legend="Condiciones y seguimiento">
        {showPrices && <FieldText name="paymentTerms" readOnly placeholder="Se copian al guardar" direction="inline" />}
        <CustomerPriceList prices={prices} />
        <FieldMany2One name="salesAgentId" readOnly placeholder="Sin agente asignado" direction="inline" />
        <FieldMany2One name="attendedById" readOnly direction="inline" />
        <FieldMany2One name="companyId" readOnly direction="inline" />
        <FieldDate name="confirmedAt" type="datetime" readOnly invisible={!agreed && !cancelled} direction="inline" />
        <FieldText name="creditReason" label="Crédito autorizado" readOnly invisible={!creditReason} direction="inline" />
        <FieldSelect name="collectionState" readOnly invisible={!partial && !delivered} direction="inline" />
        {showPrices && <FieldDecimal name="collectedAmount" readOnly invisible={!partial && !delivered} direction="inline" />}
        {showPrices && <FieldDecimal name="invoiceBalance" readOnly invisible={!partial && !delivered} direction="inline" />}
        <FieldText name="closeReason" readOnly invisible={!closeReason} direction="inline" />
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
            <FieldOne2many.Column name="packagingQuantity" label="Disponible" width="8%" align="right" readOnly invisible={cancelled || delivered} render={({ index }) => <AvailableCell name={`lineIds.${index}`} available={available} draft={draft} />} />
            <FieldOne2many.Column name="uomId" width="9%" readOnly />
            <FieldOne2many.Column name="unitPrice" width="10%" align="right" invisible={!showPrices} render={({ cellProps, index }) => <PriceCell cellProps={cellProps} name={`lineIds.${index}`} prices={prices} draft={draft} />} />
            <FieldOne2many.Column name="discount" width="6%" align="right" invisible={!showPrices} />
            <FieldOne2many.Column name="taxDetail" width="10%" invisible={!showPrices || agreed} render={({ fieldName }) => <TaxCell name={fieldName("taxDetail")} />} />
            <FieldOne2many.Column name="subtotal" width="9%" align="right" invisible={!showPrices} render={({ index }) => <AmountCell name={`lineIds.${index}`} field="subtotal" draft={draft} />} />
            <FieldOne2many.Column name="deliveredQuantity" width="8%" align="right" readOnly invisible={!agreed} render={quantityCell} />
            <FieldOne2many.Column name="closedQuantity" label="Pendiente" width="8%" align="right" readOnly invisible={!agreed} render={({ index }) => <PendingCell name={`lineIds.${index}`} />} />
          </FieldOne2many>
        </NotebookPage>
        {(partial || delivered) && (
          <NotebookPage name="deliveries" label="Entregas">
            <ModelChildCollections name="deliveryIds" frame={false} create={false} />
          </NotebookPage>
        )}
        <NotebookPage name="notes" label="Notas" className="p-1">
          <FormGroup id="notes" legend="Notas del pedido" fullWidth>
            <FieldText name="notes" widget="long" label="" aria-label="Notas" readOnly={!draft && !agreed} />
          </FormGroup>
        </NotebookPage>
      </Notebook>
      {askWarehouse && <WarehouseDialog onClose={() => setAskWarehouse(false)} />}
      {/* Campos que otros módulos añaden a este modelo (extensiones). */}
      <ModelExtensions />
    </>
  );
}
