"use server";
import { requireUser } from "@/lib/auth/access";
import { prisma } from "@/lib/prisma";
import { requestRouting } from "./lib/request-routing";
export async function transferRequestRoutingOptions() {
  try {
    const actor = await requireUser();
    const data = await prisma.$transaction(tx => requestRouting(tx, actor), { isolationLevel: "RepeatableRead" });
    return { ok: true as const, data };
  } catch { return { ok: false as const, error: "No se pudieron consultar las sucursales y rutas autorizadas (máximo 200 por selector)." }; }
}
