import "server-only";
import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";
import { ModelValidationError, type ActionContext, type ModelActor } from "@/lib/orm";
import { satKey } from "@/modules/directory/lib/sat-catalogs";
import type { CfdiPayload } from "./cfdi-build";
import type { PaymentPayload } from "./payment-cfdi";
import { invoiceStamping, paymentStamping, stampingConfig, type StampKind, type Tx, type Values, type Voucher } from "./stamping-kinds";
import { satStatus, swCancel, swStamp, swToken, type StampData, type StampOutcome, type SwEnvironment, type SwOptions } from "./sw-sapien";

/** SW recognizes a repeated voucher for 72 hours; later it could stamp it again. */
const REPEAT_HOURS = 70;
const tooOld = (sentAt: Date) => Date.now() - sentAt.getTime() > REPEAT_HOURS * 3_600_000;
const plain = (value: { toFixed(): string }) => value.toFixed();
/** The customer may answer days later; an answer older than this request must not close it. */
const SETTLE_MINUTES = 10, LOST_HOURS = 24;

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

/** Invoices and payment complements are stamped and cancelled with the same steps. */
function stampingOf(kind: StampKind) {
  const { words } = kind;
  // The key is the kind's own column; both tables share the rest.
  const owned = (id: string) => ({ [kind.owner]: id }) as unknown as { invoiceId: string };

  /** The document with the actor's own permission to modify it, locked. */
  async function documentForUpdate(tx: Tx, actor: ModelActor, id: string) {
    const { modelService } = await import("@/lib/modules/registry");
    await tx.$queryRawUnsafe(`SELECT "id" FROM "${kind.table}" WHERE "id" = $1 FOR UPDATE`, id);
    const service = modelService(kind.model).transaction;
    const document = await service.snapshot(tx, actor, id, "write");
    if (!document) throw new ModelValidationError("El documento no está disponible en la sucursal activa.");
    const save = (values: Values, label: string) => service.persist(tx, actor, { ...document, ...values }, label, { system: true, action: "timbrar" });
    return { document: { ...document, id } as Values, save };
  }

  /** Keeps what will be sent before sending it. An attempt without an answer is returned as it was. */
  async function prepare(tx: Tx, actor: ModelActor, id: string, options: SwOptions) {
    const { document, save } = await documentForUpdate(tx, actor, id);
    if (document.state !== "confirmed") throw new ModelValidationError("Sólo se timbra un documento confirmado.");
    if (document.stampState === "stamped" || document.uuid) throw new ModelValidationError(`${words.the} ya tiene folio fiscal.`);
    const open = await kind.attempts(tx).findFirst({ where: { ...owned(id), state: "sent" } });
    if (open) {
      if (tooOld(open.sentAt)) throw new ModelValidationError("SW sapien ya no reconoce el envío anterior. Un Administrador debe buscarlo en el portal de SW: si está timbrado, descarta el intento y captura su folio fiscal; si no, sólo descártalo y timbra de nuevo.");
      swToken(open.environment, options.env);
      return { stampId: open.id, environment: open.environment as SwEnvironment, payload: open.payload, customId: open.customId, repeated: true };
    }
    const config = await stampingConfig(tx, String(document.companyId));
    if (!config) throw new ModelValidationError("Un Administrador debe crear antes la configuración en Timbrado (SW sapien).");
    swToken(config.environment, options.env);
    const now = new Date(), payload = JSON.stringify(await kind.voucher(tx, document, config, now));
    const stamp = await kind.attempts(tx).create({ data: {
      name: String(document.name), ...owned(id), companyId: String(document.companyId), environment: config.environment, customId: `erp-${randomUUID()}`, sentAt: now, payload, createBy: actor.id,
    } });
    await save({ stampState: "pending" }, "Enviado a timbrar");
    return { stampId: stamp.id, environment: config.environment as SwEnvironment, payload, customId: stamp.customId, repeated: false };
  }

  async function finish(tx: Tx, actor: ModelActor, id: string, stampId: string, outcome: Exclude<StampOutcome, { status: "unknown" }>) {
    const { document, save } = await documentForUpdate(tx, actor, id);
    const stamp = await kind.attempts(tx).findUniqueOrThrow({ where: { id: stampId }, select: { state: true, xml: true, environment: true } });
    // Another person's identical request may have finished first.
    if (stamp.state === "stamped") return;
    if (outcome.status === "rejected") {
      if (stamp.state !== "sent") return;
      await kind.attempts(tx).update({ where: { id: stampId }, data: { state: "rejected", message: outcome.message } });
      if (document.stampState === "pending") await save({ stampState: "none" }, "Timbrado rechazado");
      return;
    }
    await kind.attempts(tx).update({ where: { id: stampId }, data: { state: "stamped", uuid: outcome.uuid, xml: outcome.xml, stampData: JSON.stringify(outcome.data), message: null } });
    await save({ stampState: "stamped", uuid: outcome.uuid, stampedAt: new Date().toISOString() }, stamp.environment === "test" ? "Timbrado en pruebas" : "Timbrado");
  }

  /** Stamps a confirmed document. The provider is called between two short transactions, never inside one. */
  async function stamp(prisma: PrismaClient, actor: ModelActor, id: string, options: SwOptions = {}): Promise<{ stamped: boolean; message: string }> {
    const attempt = await serializable(prisma, tx => prepare(tx, actor, id, options));
    const outcome = await swStamp(attempt.environment, attempt.payload, attempt.customId, options);
    // A refused token says nothing about an earlier, unanswered attempt.
    if (outcome.status === "unknown" || (outcome.status === "rejected" && outcome.credentials && attempt.repeated)) return { stamped: false, message: outcome.message };
    await serializable(prisma, tx => finish(tx, actor, id, attempt.stampId, outcome));
    if (outcome.status === "rejected") return { stamped: false, message: `No se timbró. ${outcome.message}` };
    return { stamped: true, message: outcome.xml ? `${words.stamped}.` : `${words.stamped}, pero SW sapien no devolvió el XML. Descárgalo de su portal.` };
  }

  /** Last resort, once repeating is no longer safe: someone looked for the voucher in the provider's portal. */
  async function discard(record: Values & { id?: string }, context: ActionContext, reason: string) {
    const attempts = kind.attempts(context.tx);
    const open = record.stampState === "pending" ? await attempts.findFirst({ where: { ...owned(String(record.id)), state: "sent" }, select: { id: true, sentAt: true } }) : null;
    if (!open) throw new ModelValidationError("No hay un timbrado sin confirmar.");
    if (!tooOld(open.sentAt)) throw new ModelValidationError("Todavía se puede consultar el resultado: pulsa «Timbrar».");
    await attempts.update({ where: { id: open.id }, data: { state: "discarded", message: reason } });
    return { stampState: "none" };
  }

  /** First step of a cancellation: checks it and keeps what will be asked. `sync` sends it. */
  async function request(record: Values & { id?: string }, context: ActionContext, params: Readonly<{ satReason: string; reason: string }>) {
    if (record.state !== "confirmed" || record.stampState !== "stamped") throw new ModelValidationError("Sólo se cancela ante el SAT un documento timbrado y vigente.");
    const substituteUuid = await kind.checkCancel(context.tx, record, params);
    const { count } = await kind.attempts(context.tx).updateMany({
      where: { ...owned(String(record.id)), state: "stamped" },
      data: { satReason: params.satReason as "s02", cancelNote: params.reason, substituteUuid, cancelAcceptedAt: null, cancelReceipt: null },
    });
    if (count !== 1) throw new ModelValidationError(`${words.the} no se timbró desde el ERP; cancélalo en el portal del SAT.`);
    return { stampState: "cancelling", satStatus: "Solicitud por enviar." };
  }

  /**
   * Sends the request if the SAT does not have it yet, then asks the SAT for the result. The document is
   * cancelled here only when the SAT says «Cancelado». Repeating it is always safe.
   */
  async function sync(prisma: PrismaClient, actor: ModelActor, id: string, options: SwOptions = {}): Promise<{ status: "cancelled" | "pending" | "refused"; message: string }> {
    const saved = await serializable(prisma, async tx => {
      const { document } = await documentForUpdate(tx, actor, id);
      if (document.stampState !== "cancelling") throw new ModelValidationError(`${words.the} no tiene una cancelación en proceso.`);
      return kind.attempts(tx).findFirstOrThrow({ where: { ...owned(id), state: "stamped" } });
    });
    swToken(saved.environment, options.env);
    const voucher = JSON.parse(saved.payload) as Voucher, seal = (JSON.parse(saved.stampData || "{}") as StampData).selloCFDI ?? "", uuid = saved.uuid ?? "";
    /** Applies an outcome unless another person already closed the request. */
    const close = (outcome: (tx: Tx, document: Values) => Values | Promise<Values>, label: string) => serializable(prisma, async tx => {
      const { document, save } = await documentForUpdate(tx, actor, id);
      if (document.stampState !== "cancelling") return;
      const values = await outcome(tx, document);
      if (Object.entries(values).some(([field, value]) => document[field] !== value)) await save(values, label);
    });
    const cancelled = async () => {
      await close(async (tx, document) => ({ ...await kind.cancelled(tx, actor, document, saved.cancelNote ?? "Cancelado ante el SAT"), stampState: "cancelled", satStatus: "Cancelado ante el SAT." }), "Cancelado ante el SAT");
      return { status: "cancelled" as const, message: `El SAT confirmó la cancelación. ${words.done}` };
    };
    const refused = async (message: string) => {
      await close(() => ({ stampState: "stamped", satStatus: message }), "Cancelación no realizada");
      return { status: "refused" as const, message };
    };
    let acceptedAt = saved.cancelAcceptedAt;
    // Without the seal the SAT cannot be asked; the provider's «already cancelled» is the only answer.
    if (!acceptedAt || !seal) {
      const outcome = await swCancel(saved.environment, { rfc: voucher.Emisor.Rfc, uuid, reason: satKey(saved.satReason ?? "s02"), substitute: saved.substituteUuid }, options);
      if (outcome.status === "unknown") return { status: "pending", message: outcome.message };
      if (outcome.status === "rejected") return refused(`No se canceló. ${outcome.message}`);
      acceptedAt ??= new Date();
      await serializable(prisma, tx => kind.attempts(tx).updateMany({ where: { id: saved.id, cancelAcceptedAt: null }, data: { cancelAcceptedAt: acceptedAt, cancelReceipt: outcome.receipt } }));
      if (!seal && outcome.previous) return cancelled();
    }
    const status = seal ? await satStatus(saved.environment, { issuer: voucher.Emisor.Rfc, receiver: voucher.Receptor.Rfc, total: voucher.Total, uuid, seal }, options) : null;
    if (status?.state === "Cancelado") return cancelled();
    const minutes = (Date.now() - acceptedAt.getTime()) / 60_000;
    if (status && /rechazada/i.test(status.cancellation) && minutes > SETTLE_MINUTES) return refused(`El cliente rechazó la cancelación; ${words.valid}.`);
    // From the second request on, the customer's silence counts as a refusal.
    if (status && /vencido/i.test(status.cancellation) && minutes > SETTLE_MINUTES) return refused(`El cliente no respondió a tiempo una solicitud repetida; ${words.valid}. Pídele que acepte y solicítala de nuevo.`);
    if (status && !status.cancellation && minutes > LOST_HOURS * 60) return refused(`El SAT no tiene una cancelación en curso; ${words.valid}. Puedes solicitarla de nuevo.`);
    const message = !status ? "El SAT recibió la solicitud, pero todavía no informa el resultado."
      : /proceso/i.test(status.cancellation) ? "En proceso: el cliente tiene 3 días hábiles para aceptarla en su Buzón Tributario. Sin respuesta, la primera solicitud se cancela sola."
        : "El SAT recibió la solicitud; el comprobante todavía aparece vigente.";
    await close(() => ({ satStatus: message }), "Consulta de cancelación");
    return { status: "pending", message };
  }

  /** The stamped voucher for whoever reads the document with its amounts; null otherwise. */
  async function stamped(tx: Tx, actor: ModelActor, id: string) {
    const { modelService } = await import("@/lib/modules/registry");
    const { readActorElementPolicies } = await import("@/lib/access/engine");
    const document = await modelService(kind.model).environment(tx, actor).read(id, ["name", "stampState"]);
    const access = (await readActorElementPolicies(tx, actor)).fieldAccess;
    if (!["stamped", "cancelling", "cancelled"].includes(String(document?.stampState)) || access[kind.model]?.[kind.amount]?.noRead) return null;
    const row = await kind.attempts(tx).findFirst({ where: { ...owned(id), state: "stamped" }, select: { name: true, uuid: true, xml: true, payload: true, stampData: true, environment: true, cancelReceipt: true } });
    return row && { ...row, cancelled: document?.stampState === "cancelled" };
  }

  async function xml(tx: Tx, actor: ModelActor, id: string) {
    const row = await stamped(tx, actor, id);
    return row?.xml ? { fileName: `${row.name}_${row.uuid}.xml`, xml: row.xml } : null;
  }

  /** The SAT's receipt of the cancellation request; by itself it does not prove the cancellation. */
  async function receipt(tx: Tx, actor: ModelActor, id: string) {
    const row = await stamped(tx, actor, id);
    return row?.cancelReceipt ? { fileName: `${row.name}_${row.uuid}_acuse.xml`, xml: row.cancelReceipt } : null;
  }

  /** What was stamped, not today's contact or product: the paper always matches the XML. */
  async function printable<V extends Voucher>(tx: Tx, actor: ModelActor, id: string) {
    const row = await stamped(tx, actor, id);
    return row && { name: row.name, uuid: row.uuid ?? "", test: row.environment === "test", cancelled: row.cancelled, voucher: JSON.parse(row.payload) as V, stamp: JSON.parse(row.stampData || "{}") as StampData };
  }

  return { stamp, discard, request, sync, xml, receipt, printable };
}

const invoices = stampingOf(invoiceStamping), payments = stampingOf(paymentStamping);
export const { stamp: stampInvoice, discard: discardStamp, request: requestCancellation, sync: syncCancellation, xml: stampedXml, receipt: cancellationReceipt } = invoices;
export const { stamp: stampPayment, discard: discardPaymentStamp, request: requestPaymentCancellation, sync: syncPaymentCancellation, xml: paymentXml, receipt: paymentReceipt } = payments;

export async function printableCfdi(tx: Tx, actor: ModelActor, id: string) {
  const document = await invoices.printable<CfdiPayload>(tx, actor, id);
  if (!document) return null;
  const invoice = await tx.invoicingCustomerinvoice.findUniqueOrThrow({ where: { id }, select: { dueDate: true, taxTotal: true, withheldTotal: true } });
  return { ...document, dueDate: invoice.dueDate?.toISOString().slice(0, 10) ?? "", taxTotal: plain(invoice.taxTotal), withheldTotal: plain(invoice.withheldTotal) };
}
export type PrintableCfdi = NonNullable<Awaited<ReturnType<typeof printableCfdi>>>;
export const printablePayment = (tx: Tx, actor: ModelActor, id: string) => payments.printable<PaymentPayload>(tx, actor, id);
export type PrintablePayment = NonNullable<Awaited<ReturnType<typeof printablePayment>>>;
