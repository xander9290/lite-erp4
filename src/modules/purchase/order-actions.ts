"use server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/access";
import { ModelValidationError } from "@/lib/orm/context";
import { prisma } from "@/lib/prisma";
import { quoteLine } from "./lib/quote";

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
