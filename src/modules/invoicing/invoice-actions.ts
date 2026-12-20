"use server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/access";
import { AccessError } from "@/lib/auth/policy";
import { prisma } from "@/lib/prisma";
import { withActor } from "@/lib/modules/registry";
import { ModelValidationError } from "@/lib/orm";
import { MAX_XML_LENGTH } from "./lib/cfdi";
import { invoiceFromXml } from "./lib/invoice-xml";
import { orderInvoices } from "./lib/order-invoices";

/** Invoices of one purchase order, for the order's form. Access is decided by the server. */
export async function loadOrderInvoices(orderId: unknown) {
  try {
    const actor = await requireUser();
    const id = z.string().trim().min(1).max(100).parse(orderId);
    const data = await withActor(actor, () => prisma.$transaction(async tx => {
      await tx.$executeRaw`SET TRANSACTION READ ONLY`;
      return orderInvoices(tx, actor, id);
    }, { isolationLevel: "RepeatableRead" }));
    return { ok: true as const, data };
  } catch (error) {
    if (error instanceof AccessError && error.code === "DENIED") return { ok: true as const, data: null };
    return { ok: false as const, error: "No se pudieron consultar las facturas. Intenta nuevamente." };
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
