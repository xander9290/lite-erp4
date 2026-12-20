import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { ModelValidationError, type ActionContext, type ModelContext } from "@/lib/orm";
import { nestedWrite } from "@/lib/orm/environment";
import { addMoney, compareMoney, isPositive, minMoney, paymentStateOf, subtractMoney, sumMoney } from "./quantities";

type Values = Readonly<Record<string, unknown>>;
type Context = Pick<ModelContext, "env" | "tx" | "company" | "id" | "actor">;
type Invoice = { id: string; name: string; companyId: string; supplierId: string; state: string; balance: string; paidAmount: string; dueDate: string | null };

const changed = (a: unknown, b: unknown) => String(a ?? "") !== String(b ?? "");
const actionDefaults: Readonly<Record<string, unknown>> = { state: "draft", confirmedAt: null, cancelReason: null };
const invoiceFields = ["name", "companyId", "supplierId", "state", "balance", "paidAmount", "dueDate"] as const;
/** What the line copies from its invoice for reference. */
export const lineCopies = ["dueDate", "invoiceBalance"] as const;
const fail = (message: string, fieldErrors?: Record<string, string>) => new ModelValidationError(message, fieldErrors);

async function invoices(context: Pick<ModelContext, "env">, ids: readonly string[]) {
  const rows = ids.length ? await context.env.InvoicingSupplierinvoice.readMany([...new Set(ids)], [...invoiceFields]) as unknown as Invoice[] : [];
  return new Map(rows.map(row => [row.id, row]));
}

/** Payments of one invoice wait for each other; the order of the IDs avoids deadlocks. */
async function lockInvoices(context: Pick<ModelContext, "tx">, ids: readonly string[]) {
  const sorted = [...new Set(ids)].sort();
  if (sorted.length) await context.tx.$queryRaw`SELECT "id" FROM "invoicing_supplierinvoice" WHERE "id" IN (${Prisma.join(sorted)}) ORDER BY "id" FOR UPDATE`;
}

/** Only confirmed invoices of the payment's supplier and branch, each once, never above its balance. */
function checkLines(rows: readonly Values[], supplierId: string, found: Map<string, Invoice>, context: Pick<ModelContext, "company">): Record<string, unknown>[] {
  const seen = new Set<string>();
  return rows.map((row, index) => {
    const error = (field: string, message: string) => fail("Revisa las facturas del pago.", { [`lineIds.${index}.${field}`]: message });
    const invoice = found.get(String(row.invoiceId));
    if (!invoice || invoice.companyId !== context.company?.id) throw error("invoiceId", "La factura no está disponible en la sucursal activa.");
    if (invoice.supplierId !== supplierId) throw error("invoiceId", "La factura es de otro proveedor.");
    if (invoice.state !== "confirmed") throw error("invoiceId", "Sólo se pagan facturas confirmadas.");
    if (seen.has(invoice.id)) throw error("invoiceId", "Cada factura va una sola vez.");
    seen.add(invoice.id);
    if (!isPositive(row.amount)) throw error("amount", "Debe ser mayor que cero.");
    if (compareMoney(row.amount, invoice.balance) > 0) throw error("amount", `El saldo de la factura es ${invoice.balance}.`);
    return { ...row, dueDate: invoice.dueDate, invoiceBalance: invoice.balance };
  });
}

/** Existence only: Directory's data is not published. */
async function checkSupplier(context: Pick<ModelContext, "tx">, supplierId: unknown) {
  const partner = supplierId ? await context.tx.directoryPartner.findUnique({ where: { id: String(supplierId) }, select: { isSupplier: true } }) : null;
  if (!partner?.isSupplier) throw fail("Revisa el proveedor.", { supplierId: "Selecciona un contacto marcado como proveedor." });
}

export async function preparePayment(values: Record<string, unknown>, context: ModelContext): Promise<Record<string, unknown>> {
  // An authorized action's patch was built by the server from the saved document.
  if (context.action) return values;
  const previous = context.previous as Values | null;
  if (!previous) values = { ...values, ...actionDefaults };
  else if (Object.keys(actionDefaults).some(field => changed(values[field], previous[field]))) throw fail("El estado del pago cambia sólo con sus acciones.");
  if (previous && previous.state !== "draft") {
    if (Object.keys(values).some(field => field !== "notes" && field !== "lineIds" && changed(values[field], previous[field]))) {
      throw fail("El pago ya no está en Borrador; sólo se editan sus notas.");
    }
    return values;
  }
  if (!context.company || values.companyId !== context.company.id) throw fail("Revisa la sucursal.", { companyId: "Los pagos son de la sucursal activa." });
  await checkSupplier(context, values.supplierId);
  const rows = (values.lineIds ?? []) as Values[];
  if (previous && changed(values.supplierId, previous.supplierId) && rows.length) {
    throw fail("Quita las facturas antes de cambiar de proveedor.", { supplierId: "Las facturas son del otro proveedor." });
  }
  const lineIds = checkLines(rows, String(values.supplierId), await invoices(context, rows.map(row => String(row.invoiceId))), context);
  return { ...values, allocatedTotal: sumMoney(lineIds.map(row => row.amount)), lineIds };
}

/** «Traer facturas pendientes»: oldest due first. With an amount, it is spread up to it; without one, everything is paid. */
export async function pendingInvoices(record: Values, context: ActionContext) {
  if (record.state !== "draft") throw fail("Sólo se traen facturas a un pago en Borrador.");
  if (!record.supplierId) throw fail("Selecciona el proveedor.", { supplierId: "Indica a quién se paga." });
  const open = await context.env.InvoicingSupplierinvoice.search(d => d.all(
    d.eq("companyId", context.company!.id), d.eq("supplierId", String(record.supplierId)), d.eq("state", "confirmed"), d.neq("paymentState", "paid"),
  ), { fields: [...invoiceFields], limit: 50 }) as unknown as Invoice[];
  open.sort((a, b) => String(a.dueDate ?? "").localeCompare(String(b.dueDate ?? "")) || a.name.localeCompare(b.name));
  if (!open.length) throw fail("El proveedor no tiene facturas confirmadas por pagar en la sucursal activa.");
  const { getModuleModel } = await import("@/lib/modules/registry");
  const blank = () => { const row: Record<string, unknown> = { ...getModuleModel("invoicing.supplierpaymentline")!.entry.contract.createDefaults() }; delete row.paymentId; return row; };
  let left = isPositive(record.amount) ? String(record.amount) : null;
  const lineIds: Record<string, unknown>[] = [];
  for (const invoice of open) {
    const amount = left === null ? invoice.balance : minMoney(left, invoice.balance);
    if (!isPositive(amount)) break;
    lineIds.push({ ...blank(), invoiceId: invoice.id, amount, dueDate: invoice.dueDate, invoiceBalance: invoice.balance });
    if (left !== null) left = subtractMoney(left, amount);
  }
  const allocatedTotal = sumMoney(lineIds.map(row => row.amount));
  return { lineIds, allocatedTotal, ...(left === null ? { amount: allocatedTotal } : {}) };
}

/** Adds (or, when cancelling, takes back) what the payment applied to each invoice, through the invoice's service. */
async function applyToInvoices(record: Values, context: ActionContext, sign: 1 | -1) {
  const rows = (record.lineIds ?? []) as Values[];
  const { modelService } = await import("@/lib/modules/registry");
  const service = modelService("invoicing.supplierinvoice").transaction;
  for (const row of rows) {
    const document = await service.snapshot(context.tx, context.actor, String(row.invoiceId), "write");
    if (!document) throw fail("Una factura del pago ya no está disponible.");
    const paidAmount = sign > 0 ? addMoney(document.paidAmount, row.amount) : subtractMoney(document.paidAmount, row.amount);
    const balance = sign > 0 ? subtractMoney(document.balance, row.amount) : addMoney(document.balance, row.amount);
    if (compareMoney(paidAmount, "0") < 0 || compareMoney(balance, "0") < 0) throw fail("El pago no coincide con el saldo de la factura. Recarga el pago.");
    await nestedWrite(context.tx, "InvoicingSupplierinvoice", () => service.persist(context.tx, context.actor, {
      ...document, paidAmount, balance, paymentState: paymentStateOf(paidAmount, balance),
    }, `${sign > 0 ? "Pago" : "Pago cancelado"} ${String(record.name)}: ${String(row.amount)}`, { system: true, action: "aplicarPago" }));
  }
}

export async function confirmPayment(record: Values, context: ActionContext) {
  if (record.state !== "draft") throw fail("El pago ya fue confirmado o cancelado.");
  const rows = (record.lineIds ?? []) as Values[];
  if (!rows.length) throw fail("Agrega las facturas que se pagan.", { lineIds: "El pago no tiene facturas." });
  await lockInvoices(context, rows.map(row => String(row.invoiceId)));
  // Another payment may have been confirmed since this draft was saved.
  checkLines(rows, String(record.supplierId), await invoices(context, rows.map(row => String(row.invoiceId))), context);
  const allocated = sumMoney(rows.map(row => row.amount));
  if (compareMoney(allocated, record.amount) !== 0) {
    throw fail("El importe del pago debe ser igual a lo aplicado a las facturas.", { amount: `Lo aplicado suma ${allocated}.` });
  }
  await applyToInvoices(record, context, 1);
  return { state: "confirmed", confirmedAt: new Date().toISOString(), allocatedTotal: allocated };
}

export async function cancelConfirmedPayment(record: Values, context: ActionContext, reason: string) {
  if (record.state !== "confirmed") throw fail("Sólo se cancela un pago confirmado.");
  await lockInvoices(context, ((record.lineIds ?? []) as Values[]).map(row => String(row.invoiceId)));
  await applyToInvoices(record, context, -1);
  return { state: "cancelled", cancelReason: reason };
}

/** Lines keep what the payment's own save decided; a confirmed or cancelled payment keeps them fixed. */
export async function preparePaymentLine(values: Record<string, unknown>, context: ModelContext) {
  const owner = await context.env.InvoicingSupplierpayment.read(String(values.paymentId), ["state"]);
  if (!owner) throw fail("El pago no está disponible en la sucursal activa.");
  const previous = context.previous as Values | null;
  if ((context.action && context.action !== "traerPendientes") || owner.state !== "draft") {
    if (!previous || ["invoiceId", "amount"].some(field => changed(values[field], previous[field]))) throw fail("El pago ya no está en Borrador; sus facturas no se modifican.");
    return { ...values, ...Object.fromEntries(lineCopies.map(field => [field, previous[field]])) };
  }
  const invoice = (await invoices(context, [String(values.invoiceId)])).get(String(values.invoiceId));
  if (!invoice) throw fail("Revisa la factura.", { invoiceId: "La factura no está disponible." });
  return { ...values, dueDate: invoice.dueDate, invoiceBalance: invoice.balance };
}
