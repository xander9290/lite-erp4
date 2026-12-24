import "server-only";
import { randomUUID } from "node:crypto";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { ModelValidationError, type ActionContext, type ModelActor } from "@/lib/orm";
import { satKey } from "@/modules/directory/lib/sat-catalogs";
import { buildCfdi, issueTime, type CfdiPayload } from "./cfdi-build";
import { timeZones } from "./sat-catalogs";
import { swStamp, swToken, type StampData, type StampOutcome, type SwEnvironment, type SwOptions } from "./sw-sapien";

type Tx = Prisma.TransactionClient;
type Values = Readonly<Record<string, unknown>>;
/** SW recognizes a repeated voucher for 72 hours; later it could stamp it again. */
const REPEAT_HOURS = 70;
const tooOld = (sentAt: Date) => Date.now() - sentAt.getTime() > REPEAT_HOURS * 3_600_000;
const plain = (value: { toFixed(): string }) => value.toFixed();

/** Two people stamping at once are serialized; the loser repeats with the saved state. */
async function serializable<T>(prisma: PrismaClient, run: (tx: Tx) => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try { return await prisma.$transaction(run, { isolationLevel: "Serializable", timeout: 15000 }); }
    catch (error) {
      const conflict = (error as { code?: unknown })?.code === "P2034" || /\b40001\b|could not serialize/.test(String((error as Error)?.message));
      if (!conflict || attempt === 3) throw error;
    }
  }
}

/** The invoice with the actor's own permission to modify it, locked. */
async function invoiceForUpdate(tx: Tx, actor: ModelActor, id: string) {
  const { modelService } = await import("@/lib/modules/registry");
  await tx.$queryRaw`SELECT "id" FROM "invoicing_customerinvoice" WHERE "id" = ${id} FOR UPDATE`;
  const service = modelService("invoicing.customerinvoice").transaction;
  const document = await service.snapshot(tx, actor, id, "write");
  if (!document) throw new ModelValidationError("La factura no está disponible en la sucursal activa.");
  const save = (values: Values, label: string) => service.persist(tx, actor, { ...document, ...values }, label, { system: true, action: "timbrar" });
  return { document: document as Values, save };
}

/** Fiscal data is read by the server: Auxiliar stamps without opening the issuer's configuration. */
async function voucher(tx: Tx, invoice: Values, config: NonNullable<Awaited<ReturnType<typeof stampingConfig>>>, now: Date): Promise<CfdiPayload> {
  const lines = invoice.lineIds as Values[];
  const customer = await tx.directoryPartner.findUniqueOrThrow({ where: { id: String(invoice.customerId) }, select: { name: true, fiscalName: true, vat: true, zipNumber: true, fiscalRegime: true, cfdiUse: true } });
  const branch = await tx.companyCompany.findUniqueOrThrow({ where: { id: String(invoice.companyId) }, select: { zipNumber: true } });
  const products = new Map((await tx.productProduct.findMany({ where: { id: { in: lines.map(line => String(line.productId)) } }, select: { id: true, name: true, sku: true, satCode: true } })).map(row => [row.id, row]));
  const units = new Map((await tx.productUom.findMany({ where: { id: { in: lines.map(line => String(line.uomId)) } }, select: { id: true, name: true, satCode: true } })).map(row => [row.id, row]));
  const zone = timeZones.find(item => item.value === config.timeZone) ?? timeZones[0];
  const result = buildCfdi({
    folio: String(invoice.name), issuedAt: issueTime(now, zone.zone), credit: invoice.paymentMode === "credit", paymentForm: invoice.paymentForm ? satKey(String(invoice.paymentForm)) : null,
    applyTaxes: invoice.applyTaxes === true, total: String(invoice.total), placeZip: branch.zipNumber || config.zipCode,
    issuer: { rfc: config.rfc, name: config.legalName, regime: config.fiscalRegime },
    receiver: { rfc: customer.vat, name: customer.fiscalName || customer.name.toUpperCase(), zip: customer.zipNumber, regime: customer.fiscalRegime && satKey(customer.fiscalRegime), use: customer.cfdiUse },
    lines: lines.map(line => {
      const product = products.get(String(line.productId)), unit = units.get(String(line.uomId));
      return {
        sku: product?.sku, product: product?.name ?? "", satCode: product?.satCode, unitCode: unit?.satCode, unit: unit?.name, quantity: String(line.quantity), unitPrice: String(line.unitPrice),
        subtotal: String(line.subtotal), taxAmount: String(line.taxAmount), withheldAmount: String(line.withheldAmount), total: String(line.total), taxDetail: line.taxDetail,
      };
    }),
  });
  if (!result.ok) throw new ModelValidationError(`Para timbrar falta: ${result.missing.join("; ")}.`);
  return result.payload;
}

async function stampingConfig(tx: Tx, companyId: string) {
  const branch = await tx.companyCompany.findUnique({ where: { id: companyId }, select: { parentId: true } });
  return branch?.parentId ? tx.invoicingStamping.findFirst({ where: { matrixId: branch.parentId } }) : null;
}

/** Keeps what will be sent before sending it. An attempt without an answer is returned as it was. */
async function prepareStamp(tx: Tx, actor: ModelActor, id: string, options: SwOptions) {
  const { document, save } = await invoiceForUpdate(tx, actor, id);
  if (document.state !== "confirmed") throw new ModelValidationError("Sólo se timbra una factura confirmada.");
  if (document.stampState === "stamped" || document.uuid) throw new ModelValidationError("La factura ya tiene folio fiscal.");
  const open = await tx.invoicingCustomerstamp.findFirst({ where: { invoiceId: id, state: "sent" } });
  if (open) {
    if (tooOld(open.sentAt)) throw new ModelValidationError("SW sapien ya no reconoce el envío anterior. Un Administrador debe buscar la factura en el portal de SW: si está timbrada, descarta el intento y captura su folio fiscal; si no, sólo descártalo y timbra de nuevo.");
    swToken(open.environment, options.env);
    return { stampId: open.id, environment: open.environment as SwEnvironment, payload: open.payload, customId: open.customId, repeated: true };
  }
  const config = await stampingConfig(tx, String(document.companyId));
  if (!config) throw new ModelValidationError("Un Administrador debe crear antes la configuración en Timbrado (SW sapien).");
  swToken(config.environment, options.env);
  const now = new Date(), payload = JSON.stringify(await voucher(tx, document, config, now));
  const stamp = await tx.invoicingCustomerstamp.create({ data: {
    name: String(document.name), invoiceId: id, companyId: String(document.companyId), environment: config.environment, customId: `erp-${randomUUID()}`, sentAt: now, payload, createBy: actor.id,
  } });
  await save({ stampState: "pending" }, "Enviada a timbrar");
  return { stampId: stamp.id, environment: config.environment as SwEnvironment, payload, customId: stamp.customId, repeated: false };
}

async function finishStamp(tx: Tx, actor: ModelActor, id: string, stampId: string, outcome: Exclude<StampOutcome, { status: "unknown" }>) {
  const { document, save } = await invoiceForUpdate(tx, actor, id);
  const stamp = await tx.invoicingCustomerstamp.findUniqueOrThrow({ where: { id: stampId }, select: { state: true, xml: true, environment: true } });
  // Another person's identical request may have finished first.
  if (stamp.state === "stamped") return;
  if (outcome.status === "rejected") {
    if (stamp.state !== "sent") return;
    await tx.invoicingCustomerstamp.update({ where: { id: stampId }, data: { state: "rejected", message: outcome.message } });
    if (document.stampState === "pending") await save({ stampState: "none" }, "Timbrado rechazado");
    return;
  }
  await tx.invoicingCustomerstamp.update({ where: { id: stampId }, data: { state: "stamped", uuid: outcome.uuid, xml: outcome.xml, stampData: JSON.stringify(outcome.data), message: null } });
  await save({ stampState: "stamped", uuid: outcome.uuid, stampedAt: new Date().toISOString() }, stamp.environment === "test" ? "Timbrada en pruebas" : "Timbrada");
}

/** Stamps a confirmed invoice. The provider is called between two short transactions, never inside one. */
export async function stampInvoice(prisma: PrismaClient, actor: ModelActor, id: string, options: SwOptions = {}): Promise<{ stamped: boolean; message: string }> {
  const attempt = await serializable(prisma, tx => prepareStamp(tx, actor, id, options));
  const outcome = await swStamp(attempt.environment, attempt.payload, attempt.customId, options);
  // A refused token says nothing about an earlier, unanswered attempt.
  if (outcome.status === "unknown" || (outcome.status === "rejected" && outcome.credentials && attempt.repeated)) return { stamped: false, message: outcome.message };
  await serializable(prisma, tx => finishStamp(tx, actor, id, attempt.stampId, outcome));
  if (outcome.status === "rejected") return { stamped: false, message: `No se timbró. ${outcome.message}` };
  return { stamped: true, message: outcome.xml ? "Factura timbrada." : "Factura timbrada, pero SW sapien no devolvió el XML. Descárgalo de su portal." };
}

/** Last resort, once repeating is no longer safe: someone looked for the voucher in the provider's portal. */
export async function discardStamp(record: Values & { id?: string }, context: ActionContext, reason: string) {
  const open = record.stampState === "pending" ? await context.tx.invoicingCustomerstamp.findFirst({ where: { invoiceId: String(record.id), state: "sent" }, select: { id: true, sentAt: true } }) : null;
  if (!open) throw new ModelValidationError("La factura no tiene un timbrado sin confirmar.");
  if (!tooOld(open.sentAt)) throw new ModelValidationError("Todavía se puede consultar el resultado: pulsa «Timbrar».");
  await context.tx.invoicingCustomerstamp.update({ where: { id: open.id }, data: { state: "discarded", message: reason } });
  return { stampState: "none" };
}

/** The stamped voucher for whoever reads the invoice with its amounts; null otherwise. */
async function stampedVoucher(tx: Tx, actor: ModelActor, id: string) {
  const { modelService } = await import("@/lib/modules/registry");
  const { readActorElementPolicies } = await import("@/lib/access/engine");
  const invoice = await modelService("invoicing.customerinvoice").environment(tx, actor).read(id, ["name", "stampState"]);
  const access = (await readActorElementPolicies(tx, actor)).fieldAccess;
  if (invoice?.stampState !== "stamped" || access["invoicing.customerinvoice"]?.total?.noRead) return null;
  return tx.invoicingCustomerstamp.findFirst({ where: { invoiceId: id, state: "stamped" }, select: { name: true, uuid: true, xml: true, payload: true, stampData: true, environment: true } });
}

export async function stampedXml(tx: Tx, actor: ModelActor, id: string) {
  const stamp = await stampedVoucher(tx, actor, id);
  return stamp?.xml ? { fileName: `${stamp.name}_${stamp.uuid}.xml`, xml: stamp.xml } : null;
}

/** What was stamped, not today's contact or product: the paper always matches the XML. */
export async function printableCfdi(tx: Tx, actor: ModelActor, id: string) {
  const stamp = await stampedVoucher(tx, actor, id);
  if (!stamp) return null;
  const invoice = await tx.invoicingCustomerinvoice.findUniqueOrThrow({ where: { id }, select: { dueDate: true, taxTotal: true, withheldTotal: true } });
  return {
    name: stamp.name, uuid: stamp.uuid ?? "", test: stamp.environment === "test", voucher: JSON.parse(stamp.payload) as CfdiPayload, stamp: JSON.parse(stamp.stampData || "{}") as StampData,
    dueDate: invoice.dueDate?.toISOString().slice(0, 10) ?? "", taxTotal: plain(invoice.taxTotal), withheldTotal: plain(invoice.withheldTotal),
  };
}
export type PrintableCfdi = NonNullable<Awaited<ReturnType<typeof printableCfdi>>>;
