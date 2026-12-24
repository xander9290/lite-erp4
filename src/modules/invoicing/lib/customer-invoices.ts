import "server-only";
import { ModelValidationError, type ActionContext, type ModelContext } from "@/lib/orm";
import { formatSignificant } from "@/lib/orm/decimal";
import { computeLine, parseTaxes, sumLines } from "@/modules/product/lib/amounts";
import { isStepMultiple } from "@/modules/product/lib/packaging";
import { addDays } from "@/modules/sales/lib/dates";
import { exceeds, invoiceable, isPositive, pricePerUnit, sumQuantities } from "./quantities";

type Values = Readonly<Record<string, unknown>>;
type Context = Pick<ModelContext, "env" | "tx" | "company">;
type OrderLine = { id: string; productId: string; uomId: string; unitPrice: string; discount: string; packagingQuantity: string; taxDetail: string | null; deliveredQuantity: string };

const changed = (a: unknown, b: unknown) => String(a ?? "") !== String(b ?? "");
/** State, dates and balances belong to the actions; nobody types them. */
const actionDefaults: Readonly<Record<string, unknown>> = { state: "draft", confirmedAt: null, dueDate: null, cancelReason: null, paidAmount: "0", balance: "0", paymentState: "pending", stampState: "none", stampedAt: null, satStatus: null };
/** Copies of the order: the server writes them on every draft save. */
const orderCopies = ["customerId", "applyTaxes", "paymentMode", "paymentTerms", "paymentDays"] as const;
const lineAmounts = ["subtotal", "taxAmount", "withheldAmount", "total"] as const;
const lineCopies = ["productId", "uomId", "unitPrice", "discount", "taxDetail"] as const;
/** The fiscal folio is known after stamping, which happens once the invoice is confirmed. */
const followUpFields = ["notes", "uuid", "paymentForm"];

/** Concurrent invoices of one order wait for each other. */
async function lockOrder(context: Pick<ModelContext, "tx">, orderId: string) {
  await context.tx.$queryRaw`SELECT "id" FROM "sales_order" WHERE "id" = ${orderId} FOR UPDATE`;
}

/** The order as Ventas keeps it, read with the actor's permissions. */
async function invoiceOrder(values: Values, context: Context) {
  const order = values.orderId ? await context.env.SalesOrder.read(String(values.orderId), ["companyId", "state", ...orderCopies]) : null;
  if (!context.company || !order || order.companyId !== context.company.id || values.companyId !== context.company.id) {
    throw new ModelValidationError("Revisa el pedido de venta.", { orderId: "Selecciona un pedido de la sucursal activa." });
  }
  if (!["partial", "delivered"].includes(String(order.state))) throw new ModelValidationError("Revisa el pedido de venta.", { orderId: "Sólo se factura un pedido con entregas." });
  return order;
}
const copies = (order: Values) => Object.fromEntries(orderCopies.map(field => [field, order[field] ?? null]));

async function orderLines(context: Context, orderId: string): Promise<Map<string, OrderLine>> {
  const rows = await context.env.SalesOrderline.search(d => d.eq("orderId", orderId), {
    fields: ["productId", "uomId", "unitPrice", "discount", "packagingQuantity", "taxDetail", "deliveredQuantity"], limit: 50,
  }) as unknown as OrderLine[];
  return new Map(rows.map(row => [row.id, row]));
}

/** Quantities of other invoices that are not cancelled, by order line. The one being replaced gives its quantities to its substitute. */
async function invoicedElsewhere(context: Pick<ModelContext, "tx">, orderLineIds: readonly string[], invoiceId: string | null | undefined, replacesId?: unknown) {
  if (!orderLineIds.length) return new Map<string, string>();
  const excluded = [invoiceId, replacesId].flatMap(id => id ? [String(id)] : []);
  const rows = await context.tx.invoicingCustomerinvoiceline.groupBy({
    by: ["orderLineId"], _sum: { quantity: true },
    where: { orderLineId: { in: [...orderLineIds] }, invoice: { state: { not: "cancelled" }, id: { notIn: excluded } } },
  });
  return new Map(rows.map(row => [row.orderLineId, row._sum.quantity?.toFixed(6) ?? "0"]));
}

/** Price, discount and taxes are the ones agreed in the order, per unit. */
function lineValues(quantity: unknown, line: OrderLine, applyTaxes: boolean) {
  const unitPrice = pricePerUnit(line.unitPrice, line.packagingQuantity);
  const amounts = computeLine({ quantity: String(quantity), packagingQuantity: "1", unitPrice, discount: line.discount, taxes: parseTaxes(line.taxDetail), applyTaxes });
  return { productId: line.productId, uomId: line.uomId, unitPrice, discount: line.discount, taxDetail: line.taxDetail, ...Object.fromEntries(lineAmounts.map(field => [field, amounts[field]])) };
}

/** Each order line once, never more than was delivered and not yet invoiced. */
async function checkLines(rows: readonly Values[], orderId: string, applyTaxes: boolean, context: Context, invoiceId: string | null | undefined, replacesId: unknown) {
  const source = await orderLines(context, orderId);
  const invoiced = await invoicedElsewhere(context, [...source.keys()], invoiceId, replacesId);
  const steps = new Map<string, string>(), seen = new Set<string>(), lines: Record<string, unknown>[] = [];
  for (const [index, row] of rows.entries()) {
    const fail = (field: string, message: string) => new ModelValidationError("Revisa los productos de la factura.", { [`lineIds.${index}.${field}`]: message });
    const line = source.get(String(row.orderLineId));
    if (!line) throw fail("orderLineId", "Esta línea no pertenece al pedido.");
    if (seen.has(line.id)) throw fail("orderLineId", "Cada producto del pedido va una sola vez.");
    seen.add(line.id);
    const available = invoiceable(line.deliveredQuantity, invoiced.get(line.id));
    if (!isPositive(row.quantity)) throw fail("quantity", "Debe ser mayor que cero.");
    if (exceeds(row.quantity, available)) throw fail("quantity", `Sólo quedan ${formatSignificant(available)} entregados sin facturar.`);
    if (!steps.has(line.uomId)) steps.set(line.uomId, String((await context.env.ProductUom.read(line.uomId, ["quantityStep"]))?.quantityStep ?? "0.000001"));
    if (!isStepMultiple(sumQuantities([row.quantity]), steps.get(line.uomId)!)) throw fail("quantity", "Respeta la fracción mínima de la unidad.");
    lines.push({ ...row, ...lineValues(row.quantity, line, applyTaxes) });
  }
  return lines;
}

/** Existence only: another branch's invoice is never revealed. */
async function checkUuid(values: Values, context: ModelContext) {
  if (values.uuid && await context.tx.invoicingCustomerinvoice.findFirst({ where: { uuid: String(values.uuid), state: { not: "cancelled" }, ...(context.id ? { id: { not: context.id } } : {}) }, select: { id: true } })) {
    throw new ModelValidationError("Revisa el folio fiscal.", { uuid: "Ya hay una factura vigente con este folio fiscal." });
  }
}

/** Only a stamped invoice of the same order that is still valid is replaced. */
async function checkReplaced(values: Values, context: Context) {
  if (!values.replacesId) return;
  const replaced = await context.env.InvoicingCustomerinvoice.read(String(values.replacesId), ["orderId", "state", "stampState"]);
  if (!replaced || replaced.orderId !== values.orderId || replaced.state !== "confirmed" || replaced.stampState !== "stamped") {
    throw new ModelValidationError("Revisa la factura que sustituye.", { replacesId: "Debe ser una factura timbrada y vigente del mismo pedido." });
  }
}

export async function prepareCustomerInvoice(values: Record<string, unknown>, context: ModelContext): Promise<Record<string, unknown>> {
  // The patch of an authorized action was built by the server from the saved document.
  if (context.action) return values;
  const previous = context.previous as Values | null;
  if (!previous) values = { ...values, ...actionDefaults };
  else if (Object.keys(actionDefaults).some(field => changed(values[field], previous[field]))) {
    throw new ModelValidationError("El estado y el saldo de la factura cambian sólo con sus acciones y cobros.");
  }
  if (previous && previous.state !== "draft") {
    const editable = previous.state === "confirmed" && previous.stampState === "none" ? followUpFields : ["notes"];
    if (Object.keys(values).some(field => field !== "lineIds" && !editable.includes(field) && changed(values[field], previous[field]))) {
      throw new ModelValidationError("La factura ya no está en Borrador; sólo se editan sus notas y, antes de timbrar, la forma de pago y el folio fiscal.");
    }
    if (previous.state === "confirmed") await checkUuid(values, context);
    return values;
  }
  if (previous && changed(values.orderId, previous.orderId) && ((values.lineIds ?? []) as Values[]).length) {
    throw new ModelValidationError("Quita los productos antes de cambiar de pedido.", { orderId: "Los productos pertenecen al otro pedido." });
  }
  await lockOrder(context, String(values.orderId));
  const order = await invoiceOrder(values, context);
  await checkUuid(values, context);
  await checkReplaced(values, context);
  const lineIds = await checkLines((values.lineIds ?? []) as Values[], String(values.orderId), order.applyTaxes === true, context, context.id, values.replacesId);
  return { ...values, ...copies(order), ...sumLines(lineIds as never), lineIds };
}

/** «Traer lo entregado»: every line with something delivered and not yet invoiced. */
export async function deliveredLines(record: Values, context: ActionContext) {
  if (record.state !== "draft") throw new ModelValidationError("Sólo se traen productos a una factura en Borrador.");
  // Dynamic import avoids a model/registry initialization cycle.
  const { getModuleModel } = await import("@/lib/modules/registry");
  const blank = () => {
    const row: Record<string, unknown> = { ...getModuleModel("invoicing.customerinvoiceline")!.entry.contract.createDefaults() };
    delete row.invoiceId;
    return row;
  };
  await lockOrder(context, String(record.orderId));
  const order = await invoiceOrder(record, context);
  const source = await orderLines(context, String(record.orderId));
  const invoiced = await invoicedElsewhere(context, [...source.keys()], String(record.id), record.replacesId);
  const rows = [...source.values()].flatMap(line => {
    const quantity = invoiceable(line.deliveredQuantity, invoiced.get(line.id));
    return isPositive(quantity) ? [{ ...blank(), orderLineId: line.id, quantity }] : [];
  });
  if (!rows.length) throw new ModelValidationError("Todo lo entregado de este pedido ya está en otras facturas.");
  const lineIds = await checkLines(rows, String(record.orderId), order.applyTaxes === true, context, String(record.id), record.replacesId);
  return { ...copies(order), ...sumLines(lineIds as never), lineIds };
}

/** The customer's debt starts here: due date from the invoice date and the order's credit days. */
export async function confirmCustomerInvoice(record: Values, context: ActionContext) {
  if (record.state !== "draft") throw new ModelValidationError("La factura ya fue confirmada o cancelada.");
  const lines = (record.lineIds ?? []) as Values[];
  if (!lines.length) throw new ModelValidationError("Agrega los productos facturados.", { lineIds: "La factura no tiene productos. Usa «Traer lo entregado»." });
  await lockOrder(context, String(record.orderId));
  const order = await invoiceOrder(record, context);
  // Another invoice may have been confirmed since this draft was saved.
  await checkReplaced(record, context);
  await checkLines(lines, String(record.orderId), order.applyTaxes === true, context, String(record.id), record.replacesId);
  return {
    state: "confirmed", confirmedAt: new Date().toISOString(), dueDate: addDays(String(record.invoiceDate), Number(record.paymentDays ?? 0)),
    paidAmount: "0", balance: record.total, paymentState: isPositive(record.total) ? "pending" : "paid",
  };
}

/** Independent line saves keep the same limit: what all live invoices hold never exceeds what was delivered. */
export async function prepareCustomerInvoiceLine(values: Record<string, unknown>, context: ModelContext) {
  const owner = await context.env.InvoicingCustomerinvoice.read(String(values.invoiceId), ["state", "orderId", "applyTaxes", "replacesId"]);
  if (!owner) throw new ModelValidationError("La factura no está disponible en la sucursal activa.");
  const previous = context.previous as Values | null;
  if ((context.action && context.action !== "traerEntregado") || owner.state !== "draft") {
    if (!previous || ["orderLineId", "quantity"].some(field => changed(values[field], previous[field]))) throw new ModelValidationError("La factura ya no está en Borrador; sus productos no se modifican.");
    return { ...values, ...Object.fromEntries([...lineCopies, ...lineAmounts].map(field => [field, previous[field]])) };
  }
  const line = (await orderLines(context, String(owner.orderId))).get(String(values.orderLineId));
  if (!line) throw new ModelValidationError("Revisa el producto.", { orderLineId: "Esta línea no pertenece al pedido." });
  const invoiced = (await invoicedElsewhere(context, [line.id], String(values.invoiceId), owner.replacesId)).get(line.id);
  if (exceeds(values.quantity, invoiceable(line.deliveredQuantity, invoiced))) throw new ModelValidationError("Revisa la cantidad.", { quantity: "Supera lo entregado sin facturar." });
  return { ...values, ...lineValues(values.quantity, line, owner.applyTaxes === true) };
}
