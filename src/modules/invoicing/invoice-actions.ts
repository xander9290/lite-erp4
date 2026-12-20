"use server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/access";
import { AccessError } from "@/lib/auth/policy";
import { prisma } from "@/lib/prisma";
import { withActor } from "@/lib/modules/registry";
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
