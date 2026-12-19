import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { ModelActor } from "@/lib/orm/context";
import { AccessError } from "@/lib/auth/policy";
export async function requestRouting(tx: Prisma.TransactionClient, actor: ModelActor) {
  const { authorizeModel, authorizeModelEntry, readActorElementPolicies, readAccessCapabilities } = await import("@/lib/access/engine");
  const { actorCompany } = await import("@/lib/company/context");
  await authorizeModelEntry(tx, actor, "inventory.transferrequest");
  await authorizeModel(tx, actor, "inventory.transferrequest", "read");
  const company = await actorCompany(tx, actor);
  if (!company?.parentId) throw new AccessError("DENIED");
  const access = await readAccessCapabilities(tx, actor);
  const administrator = access.isAdmin || access.groups.has("inventory.admin");
  try { await authorizeModel(tx, actor, "inventory.transferrequest", "create"); }
  catch (error) { if (error instanceof AccessError && error.code === "DENIED") return { companyId: company.id, administrator, warehouses: [], suppliers: [], types: [], locations: [] }; throw error; }
  const policies = await readActorElementPolicies(tx, actor);
  for (const [model, fields] of Object.entries({ "inventory.transferrequest": ["companyId", "supplierCompanyId", "warehouseKey"], "inventory.warehouse": ["name", "companyId"], "company.company": ["name", "parentId"], "inventory.operationtype": ["name", "warehouseId"], "inventory.location": ["name", "warehouseId"] })) if (fields.some(field => policies.fieldAccess[model]?.[field]?.noRead)) throw new AccessError("DENIED");
  const warehouseScope = await authorizeModel(tx, actor, "inventory.warehouse", "read");
  await authorizeModel(tx, actor, "company.company", "read");
  const typeScope = await authorizeModel(tx, actor, "inventory.operationtype", "read");
  const locationScope = await authorizeModel(tx, actor, "inventory.location", "read");
  const warehouses = await tx.inventoryWarehouse.findMany({ where: { AND: [{ companyId: company.id, active: true }, (warehouseScope ?? {}) as Prisma.InventoryWarehouseWhereInput] }, select: { id: true, name: true }, orderBy: { name: "asc" }, take: 201 });
  // Only ID/name of possible participants; no remote warehouses, balances or document counts.
  const suppliers = await tx.companyCompany.findMany({ where: { parentId: company.parentId, active: true, id: { not: company.id } }, select: { id: true, name: true }, orderBy: { name: "asc" }, take: 201 });
  const types = await tx.inventoryOperationtype.findMany({ where: { AND: [{ companyId: company.id, active: true, type: "transfer", warehouse: { active: true } }, (typeScope ?? {}) as Prisma.InventoryOperationtypeWhereInput] }, select: { id: true, name: true, warehouseId: true }, orderBy: { name: "asc" }, take: 201 });
  const locations = await tx.inventoryLocation.findMany({ where: { AND: [{ companyId: company.id, active: true, type: "internal", warehouse: { active: true } }, (locationScope ?? {}) as Prisma.InventoryLocationWhereInput] }, select: { id: true, name: true, warehouseId: true }, orderBy: { name: "asc" }, take: 201 });
  if ([warehouses, suppliers, types, locations].some(rows => rows.length > 200)) throw new Error("routing-limit");
  return { companyId: company.id, administrator, warehouses, suppliers, types, locations };
}
