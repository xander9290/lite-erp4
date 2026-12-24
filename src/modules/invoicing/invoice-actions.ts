"use server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/access";
import { authorizeModel } from "@/lib/access/engine";
import { AccessError } from "@/lib/auth/policy";
import { prisma } from "@/lib/prisma";
import { modelService, withActor } from "@/lib/modules/registry";
import { ModelValidationError } from "@/lib/orm";
import { MAX_XML_LENGTH } from "./lib/cfdi";
import { invoiceFromXml } from "./lib/invoice-xml";
import { orderInvoices } from "./lib/order-invoices";
import {
  cancellationReceipt, paymentReceipt, paymentXml, printableCfdi, printablePayment, stampInvoice, stampPayment, stampedXml, syncCancellation, syncPaymentCancellation,
} from "./lib/stamping";
import { SwError, swBalance } from "./lib/sw-sapien";

type InvoiceKind = "supplier" | "customer";

/** Access is decided by the server; without it, `data` is null. */
async function invoicesOf(orderId: unknown, kind: InvoiceKind) {
  try {
    const actor = await requireUser();
    const id = z.string().trim().min(1).max(100).parse(orderId);
    const data = await withActor(actor, () => prisma.$transaction(async tx => {
      await tx.$executeRaw`SET TRANSACTION READ ONLY`;
      return orderInvoices(tx, actor, id, kind);
    }, { isolationLevel: "RepeatableRead" }));
    return { ok: true as const, data };
  } catch (error) {
    if (error instanceof AccessError && error.code === "DENIED") return { ok: true as const, data: null };
    return { ok: false as const, error: "No se pudieron consultar las facturas. Intenta nuevamente." };
  }
}
export type InvoiceResult = Awaited<ReturnType<typeof invoicesOf>>;

/** Invoices of one purchase or sales order, for the order's form. */
export async function loadOrderInvoices(orderId: string) { return invoicesOf(orderId, "supplier"); }
export async function loadSaleInvoices(orderId: string) { return invoicesOf(orderId, "customer"); }

/** Checks the saved stamping configuration against the provider. It only reads the account; nothing is stamped. */
export async function testStamping(input: unknown) {
  try {
    const actor = await requireUser();
    const id = z.string().trim().min(1).max(100).parse(input);
    const config = await withActor(actor, () => prisma.$transaction(async tx => {
      await tx.$executeRaw`SET TRANSACTION READ ONLY`;
      await authorizeModel(tx, actor, "invoicing.stamping", "write");
      return modelService("invoicing.stamping").environment(tx, actor).read(id, ["environment"]);
    }, { isolationLevel: "RepeatableRead" }));
    if (!config) return { ok: false as const, error: "La configuración no está disponible." };
    // Outside the transaction: the provider may take seconds to answer.
    return { ok: true as const, data: await swBalance(config.environment === "production" ? "production" : "test") };
  } catch (error) {
    if (error instanceof SwError) return { ok: false as const, error: error.message };
    if (error instanceof AccessError) return { ok: false as const, error: "Sólo un Administrador prueba la conexión." };
    return { ok: false as const, error: "No se pudo probar la conexión. Intenta nuevamente." };
  }
}

const xmlRequest = z.strictObject({ orderId: z.string().trim().min(1).max(100), xml: z.string().min(1).max(MAX_XML_LENGTH) });

/** Proposes the invoice's data from the supplier's XML. Nothing is saved here. */
export async function readInvoiceXml(input: unknown) {
  try {
    const actor = await requireUser();
    const request = xmlRequest.safeParse(input);
    if (!request.success) return { ok: false as const, error: "Selecciona la orden y un archivo XML de hasta 900 KB." };
    const data = await withActor(actor, () => prisma.$transaction(async tx => {
      await tx.$executeRaw`SET TRANSACTION READ ONLY`;
      return invoiceFromXml(tx, actor, request.data.orderId, request.data.xml);
    }, { isolationLevel: "RepeatableRead" }));
    return { ok: true as const, data };
  } catch (error) {
    if (error instanceof ModelValidationError) return { ok: false as const, error: error.message };
    if (error instanceof AccessError) return { ok: false as const, error: "No tienes permiso para registrar facturas." };
    return { ok: false as const, error: "No se pudo leer el XML. Intenta nuevamente." };
  }
}

const recordId = z.string().trim().min(1).max(100);
/** Stamps a confirmed document; an attempt without an answer is repeated, never duplicated. */
async function stampWith(stamp: typeof stampInvoice, input: unknown) {
  try {
    const actor = await requireUser(), id = recordId.parse(input);
    const result = await withActor(actor, () => stamp(prisma, actor, id));
    return { ok: result.stamped, message: result.message };
  } catch (error) {
    if (error instanceof SwError || error instanceof ModelValidationError) return { ok: false, message: error.message };
    if (error instanceof AccessError) return { ok: false, message: "No tienes permiso para timbrar." };
    return { ok: false, message: "No se pudo completar el timbrado. Inténtalo de nuevo: no se duplica." };
  }
}
export async function stampCustomerInvoice(id: string) { return stampWith(stampInvoice, id); }
export async function stampCustomerPayment(id: string) { return stampWith(stampPayment, id); }

/** Sends or follows a cancellation that an Administrador already requested. */
async function syncWith(sync: typeof syncCancellation, input: unknown): Promise<{ status: "cancelled" | "pending" | "refused" | "error"; message: string }> {
  try {
    const actor = await requireUser(), id = recordId.parse(input);
    return await withActor(actor, () => sync(prisma, actor, id));
  } catch (error) {
    if (error instanceof SwError || error instanceof ModelValidationError) return { status: "error", message: error.message };
    if (error instanceof AccessError) return { status: "error", message: "No tienes permiso para este documento." };
    return { status: "error", message: "No se pudo consultar la cancelación. Pulsa «Consultar SAT» de nuevo." };
  }
}
export async function syncInvoiceCancellation(id: string) { return syncWith(syncCancellation, id); }
export async function syncComplementCancellation(id: string) { return syncWith(syncPaymentCancellation, id); }

/** Reads something of a stamped document; without access to its amounts there is nothing to return. */
async function stamped<T>(input: unknown, read: (tx: Parameters<typeof stampedXml>[0], actor: Awaited<ReturnType<typeof requireUser>>, id: string) => Promise<T | null>) {
  try {
    const actor = await requireUser(), id = recordId.parse(input);
    const data = await withActor(actor, () => prisma.$transaction(async tx => {
      await tx.$executeRaw`SET TRANSACTION READ ONLY`;
      return read(tx, actor, id);
    }, { isolationLevel: "RepeatableRead" }));
    return data ? { ok: true as const, data } : { ok: false as const, error: "No está disponible para este documento." };
  } catch { return { ok: false as const, error: "No se pudo consultar el documento timbrado. Intenta nuevamente." }; }
}
export async function customerInvoiceXml(id: string) { return stamped(id, stampedXml); }
export async function customerInvoiceDocument(id: string) { return stamped(id, printableCfdi); }
export async function customerInvoiceReceipt(id: string) { return stamped(id, cancellationReceipt); }
export async function customerPaymentXml(id: string) { return stamped(id, paymentXml); }
export async function customerPaymentDocument(id: string) { return stamped(id, printablePayment); }
export async function customerPaymentReceipt(id: string) { return stamped(id, paymentReceipt); }
