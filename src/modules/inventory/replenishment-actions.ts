"use server";
import { requireUser } from "@/lib/auth/access";
import { prisma } from "@/lib/prisma";
import { withActor } from "@/lib/modules/registry";
import { replenishmentRequestSnapshot, prepareReplenishmentRequest } from "./lib/replenishment-requests";
export async function loadReplenishmentSuggestion(id: string) {
  if (typeof id !== "string" || !id || id.length > 128) return { ok: false as const, error: "La regla no está disponible." };
  try {
    const actor = await requireUser();
    const data = await withActor(actor, () => prisma.$transaction(async tx => {
      await tx.$executeRaw`SET TRANSACTION READ ONLY`;
      return replenishmentRequestSnapshot(tx, actor, id);
    }, { isolationLevel: "RepeatableRead" }));
    return { ok: true as const, data };

  } catch { return { ok: false as const, error: "No se pudo consultar la sugerencia. Intenta nuevamente." }; }
}

export async function createRequestFromReplenishment(id: string, supplierCompanyId: string) {
  if ([id, supplierCompanyId].some(value => typeof value !== "string" || !value || value.length > 128)) return { ok: false as const, error: "Selecciona una regla y sucursal abastecedora válidas." };
  try {
    const actor = await requireUser();
    const data = await prepareReplenishmentRequest(prisma, actor, id, supplierCompanyId);
    return { ok: true as const, data };
  } catch { /* Permission and integrity errors must not expose hidden data. */ }
  return { ok: false as const, error: "No se pudo preparar la solicitud. Actualiza la sugerencia y revisa tus permisos y la sucursal abastecedora." };
}
