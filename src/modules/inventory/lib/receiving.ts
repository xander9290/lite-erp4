import "server-only";
import { ModelValidationError, type ActionContext } from "@/lib/orm";
import type { ReadOnlyModelEnvironment } from "@/lib/orm/environment";
import { nestedWrite } from "@/lib/orm/environment";

export const receivingRequired = "El almacén destino debe tener una ubicación de recepción activa.";
type Reader = { company?: ActionContext["company"]; env: ReadOnlyModelEnvironment };

/** Never creates a receiving location or substitutes a general internal location. */
export async function receivingLocation(warehouseId: string, context: Reader, required = true) {
  const warehouse = await context.env.InventoryWarehouse.read(warehouseId, ["active", "companyId"]);
  if (!warehouse?.active || warehouse.companyId !== context.company?.id) { if (!required) return null; throw new ModelValidationError("El almacén receptor no está disponible en esta sucursal."); }
  const rows = await context.env.InventoryLocation.search(d => d.all(d.eq("warehouseId", warehouseId), d.eq("companyId", context.company!.id), d.eq("type", "receiving"), d.eq("active", true)), { fields: ["name", "warehouseId", "companyId", "type", "active"], limit: 2 });
  if (rows.length === 1) return rows[0];
  if (required) throw new ModelValidationError(receivingRequired);
  return null;
}

/** Technical local document type. Catalog policies/hooks/audit remain enforced. */
export async function receivingOperationType(location: { id: string; warehouseId: string | null }, context: ActionContext) {
  if (!location.warehouseId) throw new ModelValidationError(receivingRequired);
  const snapshot = await context.tx.inventoryWarehouse.findUniqueOrThrow({ where: { id: location.warehouseId }, select: { updatedAt: true } });
  await context.tx.inventoryWarehouse.update({ where: { id: location.warehouseId }, data: { updatedAt: snapshot.updatedAt } });
  const existing = await context.env.InventoryOperationtype.search(d => d.all(d.eq("warehouseId", location.warehouseId!), d.eq("code", "ERP-RCV")), { fields: ["active", "type", "companyId", "destinationLocationId"], limit: 1 });
  if (existing.length) {
    const type = existing[0];
    if (!type.active || type.type !== "transfer" || type.companyId !== context.company?.id || type.destinationLocationId !== location.id) throw new ModelValidationError("El tipo interno ERP-RCV no está disponible para esta recepción. Revisa su estado y la ubicación de Recepción.");
    return type.id;
  }
  const { modelService, getModuleModel } = await import("@/lib/modules/registry");
  const saved = await nestedWrite(context.tx, "InventoryOperationtype", () => modelService("inventory.operationtype").transaction.persist(context.tx, context.actor, {
    ...getModuleModel("inventory.operationtype")!.entry.contract.createDefaults(), name: "Recepción de traslados", code: "ERP-RCV", type: "transfer", companyId: context.company!.id,
    warehouseId: location.warehouseId, sourceLocationId: null, destinationLocationId: location.id, backorderPolicy: "never", active: true,
  }, "Tipo interno creado para recibir traslados", { action: "crearTipoRecepcion" }));
  return String(saved.id);
}
