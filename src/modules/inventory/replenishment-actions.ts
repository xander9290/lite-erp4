"use server";
import { requireUser } from "@/lib/auth/access";
import { prisma } from "@/lib/prisma";
import { withActor } from "@/lib/modules/registry";
import { ModelValidationError } from "@/lib/orm/context";
import { replenishmentRequestSnapshot, prepareReplenishmentRequest, prepareReplenishmentSource } from "./lib/replenishment-requests";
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

/** Draft of a supplying module (Compras): the server recalculates the quantity and revalidates the choice. */
export async function createFromReplenishmentSource(id: string, source: string, choiceId: string) {
  if ([id, choiceId].some(value => typeof value !== "string" || !value || value.length > 128) || typeof source !== "string" || !/^[a-z]{1,32}$/.test(source)) return { ok: false as const, error: "Selecciona una regla y una opción válidas." };
  try {
    const actor = await requireUser();
    const data = await prepareReplenishmentSource(prisma, actor, id, source, choiceId);
    return { ok: true as const, data };
  } catch (error) {
    // Business messages name what to fix; permission and integrity errors reveal nothing.
    if (error instanceof ModelValidationError) return { ok: false as const, error: error.message };
  }
  return { ok: false as const, error: "No se pudo preparar el borrador. Actualiza la sugerencia y revisa tus permisos." };
}
