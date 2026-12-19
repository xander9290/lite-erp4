import "server-only";
import { ModelValidationError, type ModelContext } from "@/lib/orm";
import { nestedWrite } from "@/lib/orm/environment";

/** Called only by authorized postings, after matrix/product (and transfer) locks. */
export async function quarantineLocation(context: Pick<ModelContext, "tx" | "actor" | "company" | "env">, warehouseId: string, create: boolean) {
  const warehouse = await context.env.InventoryWarehouse.read(warehouseId, ["name", "code", "active", "companyId"]);
  if (!warehouse?.active || warehouse.companyId !== context.company?.id) throw new ModelValidationError("Selecciona un almacén activo de la sucursal.");
  // This warehouse lock serializes first ingress even for different products.
  const snapshot = await context.tx.inventoryWarehouse.findUniqueOrThrow({ where: { id: warehouseId }, select: { updatedAt: true } });
  await context.tx.inventoryWarehouse.update({ where: { id: warehouseId }, data: { updatedAt: snapshot.updatedAt } });
  const current = await context.tx.inventoryLocation.findFirst({ where: { warehouseId, type: "quarantine" } });
  if (current) {
    const allowed = await context.env.InventoryLocation.read(current.id, ["active", "companyId", "warehouseId", "type", "name"]);
    if (!allowed || allowed.companyId !== context.company.id || allowed.warehouseId !== warehouseId || allowed.type !== "quarantine") throw new ModelValidationError("La cuarentena del almacén no está disponible con tus permisos.");
    if (!allowed.active) throw new ModelValidationError("Reactiva la cuarentena existente del almacén; no se creará otra.");
    return allowed;
  }
  if (!create) throw new ModelValidationError("El almacén todavía no tiene una cuarentena con mercancía para liberar.");
  const { modelService, getModuleModel } = await import("@/lib/modules/registry");
  // Keep create/field policies, hooks, scope and audit. Only the trusted server action
  // marker distinguishes automatic provisioning from a manual catalogue insertion.
  const saved = await nestedWrite(context.tx, "InventoryLocation", () => modelService("inventory.location").transaction.persist(context.tx, context.actor, {
    ...getModuleModel("inventory.location")!.entry.contract.createDefaults(),
    name: `Cuarentena · ${warehouse.code}`, type: "quarantine", companyId: context.company!.id, warehouseId, active: true,
  }, "Cuarentena creada por ingreso autorizado", { action: "crearCuarentena" }));
  const location = await context.env.InventoryLocation.read(String(saved.id), ["active", "companyId", "warehouseId", "type", "name"]);
  if (!location) throw new ModelValidationError("No se pudo acceder a la cuarentena creada.");
  return location;
}
