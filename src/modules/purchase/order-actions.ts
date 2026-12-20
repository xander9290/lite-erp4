"use server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/access";
import { ModelValidationError } from "@/lib/orm/context";
import { prisma } from "@/lib/prisma";
import { quoteLine } from "./lib/quote";
import { orderDocument } from "./lib/print";
import { scanCode } from "./lib/scan";

const id = z.string().trim().min(1).max(100);
const schema = z.strictObject({ supplierId: id.nullable(), productId: id, packagingId: id.nullable() });

export async function purchaseLineQuote(input: unknown) {
  try {
    const actor = await requireUser();
    const request = schema.parse(input);
    const data = await prisma.$transaction(tx => quoteLine(tx, actor, request), { isolationLevel: "RepeatableRead" });
    return { ok: true as const, data };
  } catch (error) {
    return { ok: false as const, error: error instanceof ModelValidationError ? Object.values(error.fieldErrors ?? {})[0] ?? error.message : "No se pudieron consultar los datos del producto. Vuelve a seleccionarlo." };
  }
}

const scanSchema = z.strictObject({ supplierId: id.nullable(), code: z.string().max(200) });

/** Product and packaging of a scanned code, with the same proposal as choosing them in a line. */
export async function purchaseScan(input: unknown) {
  try {
    const actor = await requireUser();
    const request = scanSchema.parse(input);
    const data = await prisma.$transaction(tx => scanCode(tx, actor, request.supplierId, request.code), { isolationLevel: "RepeatableRead" });
    return { ok: true as const, data };
  } catch (error) {
    return { ok: false as const, error: error instanceof ModelValidationError ? error.message : "No se pudo buscar el código. Intenta nuevamente." };
  }
}

/** The saved order, ready to print. Access and hidden prices are decided by the server. */
export async function purchaseOrderDocument(orderId: unknown) {
  try {
    const actor = await requireUser();
    const data = await orderDocument(prisma, actor, id.parse(orderId));
    return data ? { ok: true as const, data } : { ok: false as const, error: "La orden no está disponible." };
  } catch {
    return { ok: false as const, error: "No se pudo preparar la impresión. Revisa tus permisos e intenta nuevamente." };
  }
}
