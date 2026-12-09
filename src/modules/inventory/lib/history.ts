import "server-only";
import { ModelValidationError, type ModelContext } from "@/lib/orm";
import { quantity } from "./arithmetic";

// A confirmed zero-difference count has no movement but still owns an immutable history.
const protectedOperation = { OR: [{ state: "scheduled" as const }, { type: "count" as const, state: { in: ["counting" as const, "confirmed" as const] } }] };

export async function protectLocation(values: Record<string, unknown>, context: ModelContext) {
  if (!context.id || !context.previous || !["type", "companyId", "warehouseId"].some(field => values[field] !== context.previous?.[field])) return;
  const reference = { OR: [{ sourceLocationId: context.id }, { destinationLocationId: context.id }] };
  if (await context.tx.inventoryMovement.count({ where: reference }) || await context.tx.inventoryOperation.count({ where: { AND: [reference, protectedOperation] } })) throw new ModelValidationError("La ubicación tiene movimientos, planificación o conteos; conserva su tipo, empresa y almacén.");
}
export async function protectWarehouse(values: Record<string, unknown>, context: ModelContext) {
  if (!context.id || !context.previous || values.companyId === context.previous.companyId) return;
  if (await context.tx.inventoryMovement.count({ where: { OR: [{ sourceLocation: { warehouseId: context.id } }, { destinationLocation: { warehouseId: context.id } }] } }) || await context.tx.inventoryOperation.count({ where: { warehouseId: context.id, ...protectedOperation } })) throw new ModelValidationError("El almacén tiene historial, planificación o conteos y no puede cambiar de empresa.");
}
export async function protectProduct(values: Record<string, unknown>, context: ModelContext) {
  if (!context.id || !context.previous || !["type", "uomId"].some(field => values[field] !== context.previous?.[field])) return;
  if (await context.tx.inventoryMovement.count({ where: { productId: context.id } }) || await context.tx.inventoryOperationline.count({ where: { productId: context.id, operation: protectedOperation } })) throw new ModelValidationError("El producto tiene movimientos, planificación o conteos; conserva su tipo y unidad de medida.");
}
export async function protectUnit(values: Record<string, unknown>, context: ModelContext) {
  if (!context.id || !context.previous || values.quantityStep === context.previous.quantityStep) return;
  const oldStep = quantity(String(context.previous.quantityStep)), newStep = quantity(String(values.quantityStep));
  if (newStep > 0n && oldStep % newStep === 0n) return;
  if (await context.tx.inventoryMovement.count({ where: { uomId: context.id } }) || await context.tx.inventoryOperationline.count({ where: { uomId: context.id, operation: protectedOperation } })) throw new ModelValidationError("Una unidad con historial, planificación o conteos sólo admite fracciones más finas que conserven los múltiplos anteriores.");
}
export async function protectCompany(values: Record<string, unknown>, context: ModelContext) {
  if (!context.id || !context.previous || values.parentId === context.previous.parentId) return;
  if (await context.tx.inventoryMovement.count({ where: { companyId: context.id } }) || await context.tx.inventoryOperation.count({ where: { companyId: context.id, ...protectedOperation } })) throw new ModelValidationError("La sucursal tiene movimientos, planificación o conteos y no puede cambiar de matriz.");
}
