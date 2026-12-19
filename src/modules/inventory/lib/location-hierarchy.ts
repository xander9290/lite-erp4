import "server-only";
import { ModelValidationError, type ModelContext } from "@/lib/orm";
import type { Prisma } from "@/generated/prisma/client";

export const LOCATION_LEVELS = 4;
const locatedTypes = ["grouping", "internal", "receiving", "quarantine"];
function fail(message: string): never { throw new ModelValidationError("Revisa la ubicación principal.", { parentId: message }); }

/** Structural changes never move stock; same-warehouse reparenting remains possible with history. */
export async function validateLocationHierarchy(values: Record<string, unknown>, context: ModelContext) {
  const parentId = typeof values.parentId === "string" ? values.parentId : null;
  const warehouseId = typeof values.warehouseId === "string" ? values.warehouseId : null;
  if ((parentId || values.type === "grouping") && !warehouseId) throw new ModelValidationError("Selecciona el almacén de la ubicación.", { warehouseId: "La jerarquía pertenece a un almacén." });
  if (parentId && !locatedTypes.includes(String(values.type))) fail("Sólo Agrupación, Interna, Recepción y Cuarentena admiten ubicación principal.");
  const seen = new Set(context.id ? [context.id] : []);
  let next = parentId, depth = 0;
  while (next) {
    if (seen.has(next)) fail("Una ubicación no puede depender de sí misma ni de sus descendientes.");
    seen.add(next);
    if (++depth >= LOCATION_LEVELS) fail("Se permiten como máximo cuatro niveles de ubicaciones.");
    const node = await context.env.InventoryLocation.read(next, ["parentId", "type", "companyId", "warehouseId", "active"]);
    if (!node || node.type !== "grouping" || node.companyId !== values.companyId || node.warehouseId !== warehouseId) fail("La ubicación principal debe ser una Agrupación del mismo almacén y sucursal.");
    if (next === parentId && !node.active && parentId !== context.previous?.parentId) fail("Selecciona una ubicación principal activa.");
    next = node.parentId;
  }
  if (!context.id) return;
  if (values.type !== "grouping" && await context.tx.inventoryLocation.count({ where: { parentId: context.id } })) fail("Una ubicación con sububicaciones debe conservar el tipo Agrupación.");
  if (await context.tx.inventoryLocation.count({ where: { parentId: context.id, OR: [{ companyId: { not: String(values.companyId) } }, { warehouseId: { not: warehouseId } }] } })) fail("Reubica primero las sububicaciones: toda la rama debe conservar almacén y sucursal.");
  let forbidden: Prisma.InventoryLocationWhereInput = { id: context.id };
  for (let step = 0; step < LOCATION_LEVELS - depth; step++) forbidden = { parent: { is: forbidden } };
  if (await context.tx.inventoryLocation.findFirst({ where: forbidden, select: { id: true } })) fail("Este cambio dejaría una sububicación por debajo del cuarto nivel.");
  if (values.type === "grouping") {
    const reference = { OR: [{ sourceLocationId: context.id }, { destinationLocationId: context.id }] };
    if (await context.tx.inventoryStock.count({ where: { locationId: context.id } }) || await context.tx.inventoryMovement.count({ where: reference }) || await context.tx.inventoryOperation.count({ where: reference }) || await context.tx.inventoryOperationtype.count({ where: reference })) fail("Agrupación no admite saldos, movimientos ni documentos propios. Crea una agrupación nueva y coloca dentro las ubicaciones existentes.");
  }
}

/** Bounded subtree predicate; four levels including root, no flattened stock copies. */
export function locationSubtree(rootId: string): Prisma.InventoryLocationWhereInput {
  const paths: Prisma.InventoryLocationWhereInput[] = [{ id: rootId }];
  let branch: Prisma.InventoryLocationWhereInput = { id: rootId };
  for (let depth = 1; depth < LOCATION_LEVELS; depth++) { branch = { parent: { is: branch } }; paths.push(branch); }
  return { OR: paths };
}
