import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { ModelValidationError, type ActionContext, type DomainBuilder, type ModelContext } from "@/lib/orm";
import { nestedWrite } from "@/lib/orm/environment";
import { addMoney, compareMoney, isPositive, minMoney, paymentStateOf, subtractMoney, sumMoney } from "./quantities";

type Values = Readonly<Record<string, unknown>>;
type Invoice = Values & { id: string; name: string; companyId: string; state: string; balance: string; paidAmount: string; dueDate: string | null };
type Env = Record<string, {
  read(id: string, fields: readonly string[]): Promise<Values | null>;
  readMany(ids: readonly string[], fields: readonly string[]): Promise<unknown>;
  search(domain: (d: DomainBuilder) => unknown, options: { fields: readonly string[]; limit: number }): Promise<unknown>;
}>;

/** Paying suppliers and collecting from customers follow the same rules; only models and words differ. */
type Side = Readonly<{
  party: "supplierId" | "customerId"; profile: "isSupplier" | "isCustomer"; invoice: string; payment: string; invoiceId: string; lineId: string; table: string; applyAction: string;
  /** What only the server's actions change, with its value in a new draft. */
  actionDefaults: Readonly<Record<string, unknown>>;
  /** What can still be completed after confirming. */
  editable?: (previous: Values) => readonly string[];
  words: Readonly<{ party: string; document: string; settled: string; open: string; missing: string }>;
}>;

const changed = (a: unknown, b: unknown) => String(a ?? "") !== String(b ?? "");
const actionDefaults = { state: "draft", confirmedAt: null, cancelReason: null };
/** What the line copies from its invoice for reference. */
const lineCopies = ["dueDate", "invoiceBalance"] as const;
const fail = (message: string, fieldErrors?: Record<string, string>) => new ModelValidationError(message, fieldErrors);

function paymentRules(side: Side) {
  const { words, actionDefaults } = side;
  const invoiceFields = ["name", "companyId", side.party, "state", "balance", "paidAmount", "dueDate"];
  // The model names are fixed below; the environment still applies the actor's permissions.
  const env = (context: Pick<ModelContext, "env">) => context.env as unknown as Env;

  async function invoices(context: Pick<ModelContext, "env">, ids: readonly string[]) {
    const rows = ids.length ? await env(context)[side.invoice].readMany([...new Set(ids)], [...invoiceFields]) as unknown as Invoice[] : [];
    return new Map(rows.map(row => [row.id, row]));
  }

  /** Payments of one invoice wait for each other; the order of the IDs avoids deadlocks. */
  async function lockInvoices(context: Pick<ModelContext, "tx">, ids: readonly string[]) {
    const sorted = [...new Set(ids)].sort();
    if (sorted.length) await context.tx.$queryRaw`SELECT "id" FROM ${Prisma.raw(`"${side.table}"`)} WHERE "id" IN (${Prisma.join(sorted)}) ORDER BY "id" FOR UPDATE`;
  }

  /** Only confirmed invoices of the payment's supplier and branch, each once, never above its balance. */
  function checkLines(rows: readonly Values[], partyId: string, found: Map<string, Invoice>, context: Pick<ModelContext, "company">): Record<string, unknown>[] {
    const seen = new Set<string>();
    return rows.map((row, index) => {
      const error = (field: string, message: string) => fail(`Revisa las facturas del ${words.document}.`, { [`lineIds.${index}.${field}`]: message });
      const invoice = found.get(String(row.invoiceId));
      if (!invoice || invoice.companyId !== context.company?.id) throw error("invoiceId", "La factura no está disponible en la sucursal activa.");
      if (invoice[side.party] !== partyId) throw error("invoiceId", `La factura es de otro ${words.party}.`);
      if (invoice.state !== "confirmed") throw error("invoiceId", `Sólo se ${words.settled} facturas confirmadas.`);
      if (seen.has(invoice.id)) throw error("invoiceId", "Cada factura va una sola vez.");
      seen.add(invoice.id);
      if (!isPositive(row.amount)) throw error("amount", "Debe ser mayor que cero.");
      if (compareMoney(row.amount, invoice.balance) > 0) throw error("amount", `El saldo de la factura es ${invoice.balance}.`);
      return { ...row, dueDate: invoice.dueDate, invoiceBalance: invoice.balance };
    });
  }

  /** Existence only: Directory's data is not published. */
  async function checkParty(context: Pick<ModelContext, "tx">, partyId: unknown) {
    const partner = partyId ? await context.tx.directoryPartner.findUnique({ where: { id: String(partyId) }, select: { isSupplier: true, isCustomer: true } }) : null;
    if (!partner?.[side.profile]) throw fail(`Revisa el ${words.party}.`, { [side.party]: `Selecciona un contacto marcado como ${words.party}.` });
  }

  async function preparePayment(values: Record<string, unknown>, context: ModelContext): Promise<Record<string, unknown>> {
    // An authorized action's patch was built by the server from the saved document.
    if (context.action) return values;
    const previous = context.previous as Values | null;
    if (!previous) values = { ...values, ...actionDefaults };
    else if (Object.keys(actionDefaults).some(field => changed(values[field], previous[field]))) throw fail(`El estado del ${words.document} cambia sólo con sus acciones.`);
    if (previous && previous.state !== "draft") {
      const editable = ["notes", "lineIds", ...side.editable?.(previous) ?? []];
      if (Object.keys(values).some(field => !editable.includes(field) && changed(values[field], previous[field]))) {
        throw fail(`El ${words.document} ya no está en Borrador; sólo se editan sus notas${editable.length > 2 ? ", la forma de pago y el folio fiscal" : ""}.`);
      }
      return values;
    }
    if (!context.company || values.companyId !== context.company.id) throw fail("Revisa la sucursal.", { companyId: `Los ${words.document}s son de la sucursal activa.` });
    await checkParty(context, values[side.party]);
    const rows = (values.lineIds ?? []) as Values[];
    if (previous && changed(values[side.party], previous[side.party]) && rows.length) {
      throw fail(`Quita las facturas antes de cambiar de ${words.party}.`, { [side.party]: `Las facturas son del otro ${words.party}.` });
    }
    const lineIds = checkLines(rows, String(values[side.party]), await invoices(context, rows.map(row => String(row.invoiceId))), context);
    return { ...values, allocatedTotal: sumMoney(lineIds.map(row => row.amount)), lineIds };
  }

  /** «Traer facturas pendientes»: oldest due first. With an amount, it is spread up to it; without one, everything is paid. */
  async function pendingInvoices(record: Values, context: ActionContext) {
    if (record.state !== "draft") throw fail(`Sólo se traen facturas a un ${words.document} en Borrador.`);
    if (!record[side.party]) throw fail(`Selecciona el ${words.party}.`, { [side.party]: words.missing });
    // Copied before sorting: the environment returns a frozen list.
    const open = [...await env(context)[side.invoice].search(d => d.all(
      d.eq("companyId", context.company!.id), d.eq(side.party, String(record[side.party])), d.eq("state", "confirmed"), d.neq("paymentState", "paid"),
    ), { fields: [...invoiceFields], limit: 50 }) as unknown as Invoice[]];
    open.sort((a, b) => String(a.dueDate ?? "").localeCompare(String(b.dueDate ?? "")) || a.name.localeCompare(b.name));
    if (!open.length) throw fail(`El ${words.party} no tiene facturas confirmadas por ${words.open} en la sucursal activa.`);
    const { getModuleModel } = await import("@/lib/modules/registry");
    const blank = () => { const row: Record<string, unknown> = { ...getModuleModel(side.lineId)!.entry.contract.createDefaults() }; delete row.paymentId; return row; };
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
  async function applyToInvoices(record: Values, context: Pick<ActionContext, "tx" | "actor">, sign: 1 | -1) {
    const rows = (record.lineIds ?? []) as Values[];
    const { modelService } = await import("@/lib/modules/registry");
    const service = modelService(side.invoiceId).transaction;
    for (const row of rows) {
      const document = await service.snapshot(context.tx, context.actor, String(row.invoiceId), "write");
      if (!document) throw fail(`Una factura del ${words.document} ya no está disponible.`);
      if (sign > 0 && document.stampState === "cancelling") throw fail(`La factura ${String(document.name)} está en proceso de cancelación ante el SAT; quítala del ${words.document}.`);
      const paidAmount = sign > 0 ? addMoney(document.paidAmount, row.amount) : subtractMoney(document.paidAmount, row.amount);
      const balance = sign > 0 ? subtractMoney(document.balance, row.amount) : addMoney(document.balance, row.amount);
      if (compareMoney(paidAmount, "0") < 0 || compareMoney(balance, "0") < 0) throw fail(`El ${words.document} no coincide con el saldo de la factura. Recárgalo.`);
      await nestedWrite(context.tx, side.invoice, () => service.persist(context.tx, context.actor, {
        ...document, paidAmount, balance, paymentState: paymentStateOf(paidAmount, balance),
      }, `${words.document === "pago" ? "Pago" : "Cobro"}${sign > 0 ? "" : " cancelado"} ${String(record.name)}: ${String(row.amount)}`, { system: true, action: side.applyAction }));
    }
  }

  async function confirmPayment(record: Values, context: ActionContext) {
    if (record.state !== "draft") throw fail(`El ${words.document} ya fue confirmado o cancelado.`);
    const rows = (record.lineIds ?? []) as Values[];
    if (!rows.length) throw fail(`Agrega las facturas que se ${words.settled}.`, { lineIds: `El ${words.document} no tiene facturas.` });
    await lockInvoices(context, rows.map(row => String(row.invoiceId)));
    // Another payment may have been confirmed since this draft was saved.
    checkLines(rows, String(record[side.party]), await invoices(context, rows.map(row => String(row.invoiceId))), context);
    const allocated = sumMoney(rows.map(row => row.amount));
    if (compareMoney(allocated, record.amount) !== 0) {
      throw fail(`El importe del ${words.document} debe ser igual a lo aplicado a las facturas.`, { amount: `Lo aplicado suma ${allocated}.` });
    }
    await applyToInvoices(record, context, 1);
    return { state: "confirmed", confirmedAt: new Date().toISOString(), allocatedTotal: allocated };
  }

  async function cancelConfirmedPayment(record: Values, context: Pick<ActionContext, "tx" | "actor">, reason: string) {
    if (record.state !== "confirmed") throw fail(`Sólo se cancela un ${words.document} confirmado.`);
    await lockInvoices(context, ((record.lineIds ?? []) as Values[]).map(row => String(row.invoiceId)));
    await applyToInvoices(record, context, -1);
    return { state: "cancelled", cancelReason: reason };
  }

  /** Lines keep what the payment's own save decided; a confirmed or cancelled payment keeps them fixed. */
  async function preparePaymentLine(values: Record<string, unknown>, context: ModelContext) {
    const owner = await env(context)[side.payment].read(String(values.paymentId), ["state"]);
    if (!owner) throw fail(`El ${words.document} no está disponible en la sucursal activa.`);
    const previous = context.previous as Values | null;
    if ((context.action && context.action !== "traerPendientes") || owner.state !== "draft") {
      if (!previous || ["invoiceId", "amount"].some(field => changed(values[field], previous[field]))) throw fail(`El ${words.document} ya no está en Borrador; sus facturas no se modifican.`);
      return { ...values, ...Object.fromEntries(lineCopies.map(field => [field, previous[field]])) };
    }
    const invoice = (await invoices(context, [String(values.invoiceId)])).get(String(values.invoiceId));
    if (!invoice) throw fail("Revisa la factura.", { invoiceId: "La factura no está disponible." });
    return { ...values, dueDate: invoice.dueDate, invoiceBalance: invoice.balance };
  }

  return { prepare: preparePayment, prepareLine: preparePaymentLine, pending: pendingInvoices, confirm: confirmPayment, cancelConfirmed: cancelConfirmedPayment };
}

export const supplierPayments = paymentRules({
  party: "supplierId", profile: "isSupplier", invoice: "InvoicingSupplierinvoice", payment: "InvoicingSupplierpayment", invoiceId: "invoicing.supplierinvoice", lineId: "invoicing.supplierpaymentline",
  table: "invoicing_supplierinvoice", applyAction: "aplicarPago", actionDefaults, words: { party: "proveedor", document: "pago", settled: "pagan", open: "pagar", missing: "Indica a quién se paga." },
});
export const customerPayments = paymentRules({
  party: "customerId", profile: "isCustomer", invoice: "InvoicingCustomerinvoice", payment: "InvoicingCustomerpayment", invoiceId: "invoicing.customerinvoice", lineId: "invoicing.customerpaymentline",
  table: "invoicing_customerinvoice", applyAction: "aplicarCobro",
  actionDefaults: { ...actionDefaults, stampState: "none", uuid: null, stampedAt: null, satStatus: null },
  editable: previous => previous.state === "confirmed" && previous.stampState === "none" ? ["paymentForm", "method", "uuid"] : [],
  words: { party: "cliente", document: "cobro", settled: "cobran", open: "cobrar", missing: "Indica quién paga." },
});
