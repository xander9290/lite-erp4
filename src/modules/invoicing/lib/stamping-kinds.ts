import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { ModelValidationError, type ModelActor } from "@/lib/orm";
import { satKey } from "@/modules/directory/lib/sat-catalogs";
import { buildCfdi, issueTime, type CfdiPayload } from "./cfdi-build";
import { buildPaymentCfdi, paymentOf, type PaymentPayload } from "./payment-cfdi";
import { customerPayments } from "./payments";
import { isPositive, subtractMoney, sumMoney } from "./quantities";
import { formOfMethod, timeZones } from "./sat-catalogs";

export type Tx = Prisma.TransactionClient;
export type Values = Readonly<Record<string, unknown>>;
export type Voucher = CfdiPayload | PaymentPayload;
type Config = NonNullable<Awaited<ReturnType<typeof stampingConfig>>>;
type Request = Readonly<{ satReason: string; reason: string }>;

/** What differs between stamping an invoice and stamping a collection; `stamping.ts` holds everything else. */
export type StampKind = Readonly<{
  model: "invoicing.customerinvoice" | "invoicing.customerpayment"; table: string; owner: "invoiceId" | "paymentId";
  /** Field that Consulta cannot read; without it there is no voucher to show. */
  amount: "total" | "amount";
  /** Both tables have the same columns except their owner. */
  attempts: (tx: Tx) => Tx["invoicingCustomerstamp"];
  voucher: (tx: Tx, document: Values, config: Config, now: Date) => Promise<Voucher>;
  /** Checks a cancellation before asking for it; returns the voucher that replaces this one. */
  checkCancel: (tx: Tx, document: Values, request: Request) => Promise<string | null>;
  /** The SAT cancelled it: what changes in the ERP. */
  cancelled: (tx: Tx, actor: ModelActor, document: Values, reason: string) => Promise<Values>;
  words: Readonly<Record<"the" | "stamped" | "valid" | "done", string>>;
}>;

export async function stampingConfig(tx: Tx, companyId: string) {
  const branch = await tx.companyCompany.findUnique({ where: { id: companyId }, select: { parentId: true } });
  return branch?.parentId ? tx.invoicingStamping.findFirst({ where: { matrixId: branch.parentId } }) : null;
}

/** Fiscal data is read by the server: Auxiliar stamps without opening the issuer's configuration. */
async function parties(tx: Tx, document: Values, config: Config, now: Date) {
  const customer = await tx.directoryPartner.findUniqueOrThrow({ where: { id: String(document.customerId) }, select: { name: true, fiscalName: true, vat: true, zipNumber: true, fiscalRegime: true, cfdiUse: true } });
  const branch = await tx.companyCompany.findUniqueOrThrow({ where: { id: String(document.companyId) }, select: { zipNumber: true } });
  const zone = timeZones.find(item => item.value === config.timeZone) ?? timeZones[0];
  return {
    issuedAt: issueTime(now, zone.zone), placeZip: branch.zipNumber || config.zipCode,
    issuer: { rfc: config.rfc, name: config.legalName, regime: config.fiscalRegime },
    receiver: { rfc: customer.vat, name: customer.fiscalName || customer.name.toUpperCase(), zip: customer.zipNumber, regime: customer.fiscalRegime && satKey(customer.fiscalRegime), use: customer.cfdiUse },
  };
}
const missingData = (missing: readonly string[]) => new ModelValidationError(`Para timbrar falta: ${missing.join("; ")}.`);

export const invoiceStamping: StampKind = {
  model: "invoicing.customerinvoice", table: "invoicing_customerinvoice", owner: "invoiceId", amount: "total", attempts: tx => tx.invoicingCustomerstamp,
  words: { the: "La factura", stamped: "Factura timbrada", valid: "la factura sigue vigente", done: "La factura ya no se debe y sus productos se pueden facturar de nuevo." },
  async voucher(tx, invoice, config, now) {
    const lines = invoice.lineIds as Values[];
    const products = new Map((await tx.productProduct.findMany({ where: { id: { in: lines.map(line => String(line.productId)) } }, select: { id: true, name: true, sku: true, satCode: true } })).map(row => [row.id, row]));
    const units = new Map((await tx.productUom.findMany({ where: { id: { in: lines.map(line => String(line.uomId)) } }, select: { id: true, name: true, satCode: true } })).map(row => [row.id, row]));
    const replaced = invoice.replacesId ? await tx.invoicingCustomerinvoice.findUniqueOrThrow({ where: { id: String(invoice.replacesId) }, select: { uuid: true } }) : null;
    const result = buildCfdi({
      ...await parties(tx, invoice, config, now),
      folio: String(invoice.name), credit: invoice.paymentMode === "credit", paymentForm: invoice.paymentForm ? satKey(String(invoice.paymentForm)) : null,
      applyTaxes: invoice.applyTaxes === true, total: String(invoice.total), replacedUuid: replaced?.uuid,
      lines: lines.map(line => {
        const product = products.get(String(line.productId)), unit = units.get(String(line.uomId));
        return {
          sku: product?.sku, product: product?.name ?? "", satCode: product?.satCode, unitCode: unit?.satCode, unit: unit?.name, quantity: String(line.quantity), unitPrice: String(line.unitPrice),
          subtotal: String(line.subtotal), taxAmount: String(line.taxAmount), withheldAmount: String(line.withheldAmount), total: String(line.total), taxDetail: line.taxDetail,
        };
      }),
    });
    if (!result.ok) throw missingData(result.missing);
    return result.payload;
  },
  async checkCancel(tx, invoice, { satReason }) {
    if (isPositive(invoice.paidAmount)) throw new ModelValidationError("La factura tiene cobros confirmados; cancélalos primero.");
    const substitute = await tx.invoicingCustomerinvoice.findFirst({ where: { replacesId: String(invoice.id), state: "confirmed", stampState: "stamped" }, select: { name: true, uuid: true } });
    if (satReason === "s01" && !substitute) throw new ModelValidationError("Para el motivo 01, primero crea la factura correcta con «Sustituir» y tímbrala.");
    if (satReason !== "s01" && substitute) throw new ModelValidationError(`La sustituye ${substitute.name}: usa el motivo 01.`);
    return substitute?.uuid ?? null;
  },
  async cancelled(_tx, _actor, invoice, reason) {
    if (isPositive(invoice.paidAmount)) throw new ModelValidationError("El SAT ya canceló la factura, pero tiene cobros confirmados. Cancélalos y pulsa «Consultar SAT».");
    return { state: "cancelled", cancelReason: reason, balance: "0" };
  },
};

/** The collection's credit invoices, with what each one owed before it according to the stamped complements. */
async function paidDocuments(tx: Tx, payment: Values, environment: string) {
  const lines = payment.lineIds as Values[], id = String(payment.id);
  const invoices = await tx.invoicingCustomerinvoice.findMany({
    where: { id: { in: lines.map(line => String(line.invoiceId)) }, paymentMode: "credit" }, select: { id: true, name: true, uuid: true, stampState: true, total: true }, orderBy: { name: "asc" },
  });
  if (!invoices.length) throw new ModelValidationError("El cobro no tiene facturas a crédito: no requiere complemento de pago.");
  for (const invoice of invoices.filter(item => item.stampState !== "stamped")) {
    throw new ModelValidationError(invoice.uuid && invoice.stampState === "none" ? `${invoice.name} no se timbró desde el ERP: emite su complemento donde la timbraste y captura aquí el folio fiscal.` : `Primero timbra la factura ${invoice.name}.`);
  }
  const ids = invoices.map(invoice => invoice.id);
  const stamps = new Map((await tx.invoicingCustomerstamp.findMany({ where: { invoiceId: { in: ids }, state: "stamped" }, select: { invoiceId: true, payload: true, environment: true } })).map(row => [row.invoiceId, row]));
  const others = await tx.invoicingCustomerpaymentline.findMany({
    where: { invoiceId: { in: ids }, paymentId: { not: id }, payment: { state: "confirmed" } },
    select: { invoiceId: true, amount: true, payment: { select: { id: true, name: true, uuid: true, confirmedAt: true } } }, orderBy: { payment: { confirmedAt: "asc" } },
  });
  const confirmedAt = new Date(String(payment.confirmedAt)).getTime();
  const skipped = others.find(row => !row.payment.uuid && (row.payment.confirmedAt?.getTime() ?? 0) < confirmedAt);
  if (skipped) throw new ModelValidationError(`Primero timbra el complemento de ${skipped.payment.name}, que se cobró antes: el SAT lleva el saldo en orden.`);
  const earlier = others.filter(row => row.payment.uuid);
  const complements = (await tx.invoicingCustomerpaymentstamp.findMany({ where: { paymentId: { in: earlier.map(row => row.payment.id) }, state: "stamped" }, select: { payload: true } }))
    .flatMap(row => paymentOf(JSON.parse(row.payload) as PaymentPayload).Pago[0].DoctoRelacionado);
  return invoices.map(invoice => {
    const stamp = stamps.get(invoice.id);
    if (!stamp || stamp.environment !== environment) throw new ModelValidationError(`${invoice.name} se timbró en otro ambiente; su complemento debe timbrarse en el mismo.`);
    const paidBefore = earlier.filter(row => row.invoiceId === invoice.id);
    // After a cancellation, a number already used by a valid complement is not repeated.
    const last = Math.max(paidBefore.length, ...complements.filter(row => row.IdDocumento === invoice.uuid).map(row => Number(row.NumParcialidad)));
    return {
      uuid: invoice.uuid!, voucher: JSON.parse(stamp.payload) as CfdiPayload, installment: last + 1,
      previousBalance: subtractMoney(invoice.total.toFixed(2), sumMoney(paidBefore.map(row => row.amount.toFixed(2)))),
      paid: sumMoney(lines.filter(line => line.invoiceId === invoice.id).map(line => line.amount)),
    };
  });
}

export const paymentStamping: StampKind = {
  model: "invoicing.customerpayment", table: "invoicing_customerpayment", owner: "paymentId", amount: "amount",
  attempts: tx => tx.invoicingCustomerpaymentstamp as unknown as Tx["invoicingCustomerstamp"],
  words: { the: "El complemento", stamped: "Complemento de pago timbrado", valid: "el complemento sigue vigente", done: "El cobro quedó cancelado y sus facturas recuperaron el saldo." },
  async voucher(tx, payment, config, now) {
    const form = payment.paymentForm ?? formOfMethod(String(payment.method));
    const result = buildPaymentCfdi({
      ...await parties(tx, payment, config, now), folio: String(payment.name), paymentDate: String(payment.paymentDate), paymentForm: form ? satKey(String(form)) : null,
      reference: payment.reference as string | null, documents: await paidDocuments(tx, payment, config.environment),
    });
    if (!result.ok) throw missingData(result.missing);
    return result.payload;
  },
  async checkCancel(_tx, _payment, { satReason }) {
    if (satReason === "s01") throw new ModelValidationError("Un complemento de pago se cancela con motivo 02 o 03.");
    return null;
  },
  /** Same as cancelling the collection: each invoice owes again. */
  cancelled: (tx, actor, payment, reason) => customerPayments.cancelConfirmed(payment, { tx, actor }, reason),
};

/** Whether a collection being confirmed needs a complement: only credit invoices do. */
export async function complementState(tx: Tx, lines: readonly Values[]) {
  const credit = await tx.invoicingCustomerinvoice.count({ where: { id: { in: lines.map(line => String(line.invoiceId)) }, paymentMode: "credit" } });
  return credit ? "none" : "unneeded";
}
