import "server-only";
import { ModelValidationError, type ActionContext, type ModelContext } from "@/lib/orm";
import { formatSignificant } from "@/lib/orm/decimal";
import { computeLine, parseTaxes, sumLines } from "@/modules/purchase/lib/amounts";
import { addDays } from "@/modules/purchase/lib/payments";
import { isStepMultiple } from "@/modules/product/lib/packaging";
import { difference, exceeds, invoiceable, isPositive, pricePerUnit, sumQuantities } from "./quantities";

type Values = Readonly<Record<string, unknown>>;
type Context = Pick<ModelContext, "env" | "tx" | "company" | "id">;
type OrderLine = { id: string; productId: string; uomId: string; unitPrice: string; discount: string; packagingQuantity: string; taxDetail: string | null; receivedQuantity: string };

const changed = (a: unknown, b: unknown) => String(a ?? "") !== String(b ?? "");
/** State, dates and reasons belong to the actions; nobody types them. */
const actionDefaults: Readonly<Record<string, unknown>> = { state: "draft", confirmedAt: null, dueDate: null, cancelReason: null, paidAmount: "0", balance: "0", paymentState: "pending" };
const actionFields = Object.keys(actionDefaults);
/** Copies of the order: the server writes them on every draft save. */
const orderCopies = ["supplierId", "applyTaxes", "paymentTerms", "paymentDays"] as const;
const invoiceableStates = ["partial", "received"];
/** What the line takes from the order; the user captures only quantity, price and discount. */
export const lineCopies = ["productId", "uomId", "taxDetail"] as const;
export const lineAmounts = ["subtotal", "taxAmount", "withheldAmount", "total"] as const;
const lineCaptured = ["orderLineId", "quantity", "unitPrice", "discount"];

/** Concurrent invoices of one order wait for each other. */
async function lockOrder(context: Pick<ModelContext, "tx">, orderId: string) {
  await context.tx.$queryRaw`SELECT "id" FROM "purchase_order" WHERE "id" = ${orderId} FOR UPDATE`;
}

/** The order as Compras keeps it, read with the actor's permissions. */
async function invoiceOrder(values: Values, context: Context) {
  const order = values.orderId ? await context.env.PurchaseOrder.read(String(values.orderId), ["companyId", "state", "supplierId", "applyTaxes", "paymentTerms", "paymentDays"]) : null;
  if (!context.company || !order || order.companyId !== context.company.id || values.companyId !== context.company.id) {
    throw new ModelValidationError("Revisa la orden de compra.", { orderId: "Selecciona una orden de la sucursal activa." });
  }
  if (!invoiceableStates.includes(String(order.state))) throw new ModelValidationError("Revisa la orden de compra.", { orderId: "Sólo se factura una orden con recepciones." });
  return order;
}

async function orderLines(context: Context, orderId: string): Promise<Map<string, OrderLine>> {
  const rows = await context.env.PurchaseOrderline.search(d => d.eq("orderId", orderId), {
    fields: ["productId", "uomId", "unitPrice", "discount", "packagingQuantity", "taxDetail", "receivedQuantity"], limit: 50,
  }) as unknown as OrderLine[];
  return new Map(rows.map(row => [row.id, row]));
}

/** Quantities of other invoices that are not cancelled, by order line. */
async function invoicedElsewhere(context: Pick<ModelContext, "tx">, orderLineIds: readonly string[], invoiceId: string | null | undefined) {
  if (!orderLineIds.length) return new Map<string, string>();
  const rows = await context.tx.invoicingSupplierinvoiceline.groupBy({
    by: ["orderLineId"], _sum: { quantity: true },
    where: { orderLineId: { in: [...orderLineIds] }, invoice: { state: { not: "cancelled" }, ...(invoiceId ? { id: { not: invoiceId } } : {}) } },
  });
  return new Map(rows.map(row => [row.orderLineId, row._sum.quantity?.toFixed(6) ?? "0"]));
}

/** Amounts of one line in the product's unit, with the order's taxes. */
export function lineValues(row: Values, line: OrderLine, applyTaxes: boolean) {
  const amounts = computeLine({
    quantity: String(row.quantity), packagingQuantity: "1", unitPrice: String(row.unitPrice), discount: String(row.discount ?? "0"),
    taxes: parseTaxes(line.taxDetail), applyTaxes,
  });
  return { productId: line.productId, uomId: line.uomId, taxDetail: line.taxDetail, ...Object.fromEntries(lineAmounts.map(field => [field, amounts[field]])) };
}

/** Each order line once, never more than was received and not yet invoiced. */
/** `invoiceId` is passed apart: an action's context does not carry the record's ID. */
async function checkLines(rows: readonly Values[], orderId: string, applyTaxes: boolean, context: Context, invoiceId: string | null | undefined) {
  const source = await orderLines(context, orderId);
  const invoiced = await invoicedElsewhere(context, [...source.keys()], invoiceId);
  const steps = new Map<string, string>(), seen = new Set<string>(), lines: Record<string, unknown>[] = [];
  for (const [index, row] of rows.entries()) {
    const fail = (field: string, message: string) => new ModelValidationError("Revisa los productos de la factura.", { [`lineIds.${index}.${field}`]: message });
    const line = source.get(String(row.orderLineId));
    if (!line) throw fail("orderLineId", "Esta línea no pertenece a la orden.");
    if (seen.has(line.id)) throw fail("orderLineId", "Cada producto de la orden va una sola vez.");
    seen.add(line.id);
    const available = invoiceable(line.receivedQuantity, invoiced.get(line.id));
    if (!isPositive(row.quantity)) throw fail("quantity", "Debe ser mayor que cero.");
    if (exceeds(row.quantity, available)) throw fail("quantity", `Sólo quedan ${formatSignificant(available)} recibidos sin facturar.`);
    if (!steps.has(line.uomId)) steps.set(line.uomId, String((await context.env.ProductUom.read(line.uomId, ["quantityStep"]))?.quantityStep ?? "0.000001"));
    if (!isStepMultiple(sumQuantities([row.quantity]), steps.get(line.uomId)!)) throw fail("quantity", "Respeta la fracción mínima de la unidad.");
    try { lines.push({ ...row, ...lineValues(row, line, applyTaxes) }); }
    catch { throw fail("unitPrice", "Revisa el precio y el descuento."); }
  }
  return lines;
}

/** Totals and the difference against what the supplier's paper says. */
function totals(lines: readonly Values[], supplierTotal: unknown) {
  const sum = sumLines(lines as never);
  return { ...sum, difference: difference(supplierTotal, sum.total) };
}

async function checkUnique(values: Values, supplierId: string, context: Context) {
  const others = { state: { not: "cancelled" as const }, ...(context.id ? { id: { not: context.id } } : {}) };
  // Existence only: another branch's invoice is never revealed.
  if (await context.tx.invoicingSupplierinvoice.findFirst({ where: { ...others, supplierId, supplierFolio: String(values.supplierFolio) }, select: { id: true } })) {
    throw new ModelValidationError("Esta factura ya está registrada.", { supplierFolio: "El proveedor ya tiene una factura vigente con este folio." });
  }
  if (values.uuid && await context.tx.invoicingSupplierinvoice.findFirst({ where: { ...others, uuid: String(values.uuid) }, select: { id: true } })) {
    throw new ModelValidationError("Esta factura ya está registrada.", { uuid: "Ya hay una factura vigente con este folio fiscal." });
  }
}

export async function prepareInvoice(values: Record<string, unknown>, context: ModelContext): Promise<Record<string, unknown>> {
  // The patch of an authorized action was built by the server from the saved document.
  if (context.action) return values;
  const previous = context.previous as Values | null;
  // A new invoice starts with the defaults; later, only actions and payments change these fields.
  if (!previous) values = { ...values, ...actionDefaults };
  else if (actionFields.some(field => changed(values[field], previous[field]))) {
    throw new ModelValidationError("El estado y el saldo de la factura cambian sólo con sus acciones y pagos.");
  }
  if (previous && previous.state !== "draft") {
    if (Object.keys(values).some(field => field !== "notes" && field !== "lineIds" && changed(values[field], previous[field]))) {
      throw new ModelValidationError("La factura ya no está en Borrador; sólo se editan sus notas.");
    }
    return values;
  }
  if (previous && changed(values.orderId, previous.orderId) && ((values.lineIds ?? []) as Values[]).length) {
    throw new ModelValidationError("Quita los productos antes de cambiar de orden.", { orderId: "Los productos pertenecen a la otra orden." });
  }
  await lockOrder(context, String(values.orderId));
  const order = await invoiceOrder(values, context);
  await checkUnique(values, String(order.supplierId), context);
  const lineIds = await checkLines((values.lineIds ?? []) as Values[], String(values.orderId), order.applyTaxes === true, context, context.id);
  return { ...values, ...Object.fromEntries(orderCopies.map(field => [field, order[field] ?? null])), ...totals(lineIds, values.supplierTotal), lineIds };
}

/** «Traer lo recibido»: every line with something received and not yet invoiced, at the order's price. */
export async function receivedLines(record: Values, context: ActionContext) {
  if (record.state !== "draft") throw new ModelValidationError("Sólo se traen productos a una factura en Borrador.");
  // Dynamic import avoids a model/registry initialization cycle.
  const { getModuleModel } = await import("@/lib/modules/registry");
  const defaults = () => {
    const row: Record<string, unknown> = { ...getModuleModel("invoicing.supplierinvoiceline")!.entry.contract.createDefaults() };
    delete row.invoiceId;
    return row;
  };
  await lockOrder(context, String(record.orderId));
  const order = await invoiceOrder(record, context);
  const source = await orderLines(context, String(record.orderId));
  const invoiced = await invoicedElsewhere(context, [...source.keys()], String(record.id));
  const rows = [...source.values()].flatMap(line => {
    const quantity = invoiceable(line.receivedQuantity, invoiced.get(line.id));
    return isPositive(quantity) ? [{ ...defaults(), orderLineId: line.id, quantity, unitPrice: pricePerUnit(line.unitPrice, line.packagingQuantity), discount: line.discount }] : [];
  });
  if (!rows.length) throw new ModelValidationError("Todo lo recibido de esta orden ya está en otras facturas.");
  const lineIds = await checkLines(rows, String(record.orderId), order.applyTaxes === true, context, String(record.id));
  return { ...Object.fromEntries(orderCopies.map(field => [field, order[field] ?? null])), ...totals(lineIds, record.supplierTotal), lineIds };
}

/** The supplier's debt starts here: due date from the invoice date and the order's credit days. */
export async function confirmInvoice(record: Values, context: ActionContext) {
  if (record.state !== "draft") throw new ModelValidationError("La factura ya fue confirmada o cancelada.");
  const lines = (record.lineIds ?? []) as Values[];
  if (!lines.length) throw new ModelValidationError("Agrega los productos facturados.", { lineIds: "La factura no tiene productos." });
  if (!record.invoiceDate) throw new ModelValidationError("Completa la factura.", { invoiceDate: "Indica la fecha de la factura." });
  await lockOrder(context, String(record.orderId));
  const order = await invoiceOrder(record, context);
  // Another invoice may have been confirmed since this draft was saved.
  await checkLines(lines, String(record.orderId), order.applyTaxes === true, context, String(record.id));
  if (record.difference !== "0.00" && !String(record.differenceReason ?? "").trim()) {
    throw new ModelValidationError("El total no coincide con la factura del proveedor.", { differenceReason: "Corrige los productos o explica la diferencia." });
  }
  // The debt is what the supplier's invoice says; a difference was explained above.
  return {
    state: "confirmed", confirmedAt: new Date().toISOString(), dueDate: addDays(String(record.invoiceDate), Number(record.paymentDays ?? 0)),
    paidAmount: "0", balance: record.supplierTotal, paymentState: isPositive(record.supplierTotal) ? "pending" : "paid",
  };
}

/** Independent line saves keep the same limit: what all live invoices hold never exceeds what was received. */
export async function prepareInvoiceLine(values: Record<string, unknown>, context: ModelContext) {
  const owner = await context.env.InvoicingSupplierinvoice.read(String(values.invoiceId), ["state", "orderId", "applyTaxes"]);
  if (!owner) throw new ModelValidationError("La factura no está disponible en la sucursal activa.");
  const previous = context.previous as Values | null;
  // Actions other than «Traer lo recibido» keep the lines exactly as they were saved.
  if ((context.action && context.action !== "traerRecibido") || owner.state !== "draft") {
    if (!previous || lineCaptured.some(field => changed(values[field], previous[field]))) throw new ModelValidationError("La factura ya no está en Borrador; sus productos no se modifican.");
    return { ...values, ...Object.fromEntries([...lineCopies, ...lineAmounts].map(field => [field, previous[field]])) };
  }
  const line = (await orderLines(context, String(owner.orderId))).get(String(values.orderLineId));
  if (!line) throw new ModelValidationError("Revisa el producto.", { orderLineId: "Esta línea no pertenece a la orden." });
  const others = await context.tx.invoicingSupplierinvoiceline.aggregate({
    // Lines of this same invoice are checked together by the invoice's own save.
    where: { orderLineId: line.id, invoice: { state: { not: "cancelled" }, id: { not: String(values.invoiceId) } } }, _sum: { quantity: true },
  });
  if (exceeds(values.quantity, invoiceable(line.receivedQuantity, others._sum.quantity?.toFixed(6)))) {
    throw new ModelValidationError("Revisa la cantidad.", { quantity: "Supera lo recibido sin facturar." });
  }
  return { ...values, ...lineValues(values, line, owner.applyTaxes === true) };
}
