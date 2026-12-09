"use server";
import { requireUser } from "@/lib/auth/access";
import { prisma } from "@/lib/prisma";
import { actorCompany } from "@/lib/company/context";
import { authorizeModel, authorizeModelEntry, readActorElementPolicies } from "@/lib/access/engine";
import type { Prisma } from "@/generated/prisma/client";
import { AccessError } from "@/lib/auth/policy";

export async function transferRoutingOptions() {
  try {
    const actor = await requireUser();
    const data = await prisma.$transaction(async tx => {
      await authorizeModelEntry(tx, actor, "inventory.branchtransfer");
      await authorizeModel(tx, actor, "inventory.branchtransfer", "read");
      const company = await actorCompany(tx, actor);
      if (!company?.parentId) throw new AccessError("DENIED");
      try { await authorizeModel(tx, actor, "inventory.branchtransfer", "create"); }
      catch (error) {
        if (error instanceof AccessError && error.code === "DENIED") return { companyId: company.id, types: [], locations: [], destinations: [] };
        throw error;
      }
      const typeScope = await authorizeModel(tx, actor, "inventory.operationtype", "read");
      const locationScope = await authorizeModel(tx, actor, "inventory.location", "read");
      const policies = await readActorElementPolicies(tx, actor);
      for (const model of ["inventory.operationtype", "inventory.location"]) for (const field of ["name", "warehouseId"]) if (policies.fieldAccess[model]?.[field]?.noRead) throw new AccessError("DENIED");
      const types = await tx.inventoryOperationtype.findMany({ where: { AND: [{ companyId: company.id, type: "transfer", active: true, warehouse: { active: true } }, (typeScope ?? {}) as Prisma.InventoryOperationtypeWhereInput] }, select: { id: true, name: true, warehouseId: true }, orderBy: { name: "asc" }, take: 201 });
      const locations = await tx.inventoryLocation.findMany({ where: { AND: [{ companyId: company.id, type: "internal", active: true, warehouse: { active: true } }, (locationScope ?? {}) as Prisma.InventoryLocationWhereInput] }, select: { id: true, name: true, warehouseId: true }, orderBy: { name: "asc" }, take: 201 });
      // This selector is the sole cross-branch catalogue projection; no balances or full records.
      const destinations = await tx.inventoryWarehouse.findMany({ where: { active: true, companyId: { not: company.id }, company: { parentId: company.parentId, active: true } }, select: { id: true, name: true, company: { select: { name: true } } }, orderBy: { name: "asc" }, take: 201 });
      if ([types, locations, destinations].some(rows => rows.length > 200)) throw new Error("routing-limit");
      return { companyId: company.id, types, locations, destinations: destinations.map(row => ({ id: row.id, name: `${row.company.name} · ${row.name}` })) };
    }, { isolationLevel: "RepeatableRead" });
    return { ok: true as const, data };
  } catch (error) { return { ok: false as const, error: error instanceof AccessError ? error.message : "No se pudieron cargar los destinos y ubicaciones (máximo 200 por selector). Reintenta o revisa la configuración." }; }
}
