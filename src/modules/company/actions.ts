"use server";

import { requireUser } from "@/lib/auth/access";
import { prisma } from "@/lib/prisma";
import { companySession } from "@/lib/company/context";
import { updateSession } from "@/auth";
import { revalidatePath } from "next/cache";

export async function changeCompany(companyId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const user = await requireUser();
    if (typeof companyId !== "string" || !companyId.trim() || companyId.length > 100) return { ok: false, error: "Selecciona una sucursal válida." };
    const state = await prisma.$transaction(tx => companySession(tx, user.id, companyId), { isolationLevel: "RepeatableRead" });
    if (state.company?.id !== companyId) return { ok: false, error: "La sucursal no está activa o ya no está asignada a tu usuario." };
    const updated = await updateSession({ companyId });
    if (updated?.user.company?.id !== companyId) return { ok: false, error: "La asignación cambió. Recarga la página y selecciona nuevamente." };
    revalidatePath("/erp", "layout");
    return { ok: true };
  } catch {
    return { ok: false, error: "No se pudo cambiar de empresa. Recarga la página e intenta nuevamente." };
  }
}
