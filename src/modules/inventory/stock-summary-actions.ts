"use server";
import { requireUser } from "@/lib/auth/access";
import { prisma } from "@/lib/prisma";
import { withActor, modelService } from "@/lib/modules/registry";
import { AccessError } from "@/lib/auth/policy";
import { ModelValidationError } from "@/lib/orm/context";
import { stockHierarchyPage, stockHierarchyScope } from "./lib/stock-hierarchy";
import type { ModelLookupRequest } from "@/lib/many2one/model-lookup";

export async function loadStockHierarchy(input: unknown) {
  try {
    const actor = await requireUser();
    const data = await withActor(actor, () => prisma.$transaction(tx => stockHierarchyPage(tx, actor, input), { isolationLevel: "RepeatableRead" }));
    return { ok: true as const, data };
  } catch (error) { return { ok: false as const, error: error instanceof AccessError || error instanceof ModelValidationError ? error.message : "No se pudo consultar el resumen de existencias. Revisa los filtros e intenta nuevamente." }; }
}

export async function stockHierarchyLocationLookup(warehouseId: string, request: ModelLookupRequest) {
  try {
    if (typeof warehouseId !== "string" || !warehouseId || warehouseId.length > 128) throw new AccessError("DENIED");
    const actor = await requireUser();
    return await withActor(actor, () => prisma.$transaction(async tx => {
      const scope = await stockHierarchyScope(tx, actor, warehouseId);
      return modelService("inventory.location").lookupInTransaction(tx, actor, request, { warehouseId: scope.warehouse.id, companyId: scope.companyId, type: { in: ["grouping", "internal", "receiving", "quarantine"] } });
    }, { isolationLevel: "RepeatableRead" }));
  } catch { return { ok: false as const, error: "No se pudieron consultar las ubicaciones de este almacén." }; }
}
