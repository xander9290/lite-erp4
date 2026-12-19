import "server-only";
import { ModelValidationError, type ModelContext } from "@/lib/orm";
import type { RemoveContext } from "@/lib/orm/context";
import { quantity } from "./arithmetic";
import type { Prisma } from "@/generated/prisma/client";

// A confirmed zero-difference count has no movement but still owns an immutable history.
const protectedOperation = { OR: [{ state: "scheduled" as const }, { type: "count" as const, state: { in: ["counting" as const, "confirmed" as const] } }] };

/** Routing keys intentionally do not publish general relations across branches.
 * Every catalogue deletion still protects those keys, including unpublished drafts.
 */
export async function protectTransferReference(kind: "location" | "warehouse" | "type" | "company", context: RemoveContext) {
  const id = context.id;
  if ((kind === "location" && await context.tx.inventoryTransferrequest.count({ where: { sourceLocationKey: id } })) || (kind === "type" && await context.tx.inventoryTransferrequest.count({ where: { operationTypeKey: id } }))) throw new ModelValidationError("Esta referencia participa en una solicitud; consérvala e inactívala si corresponde.");
  if ((kind === "warehouse" && await context.tx.inventoryTransferrequest.count({ where: { warehouseKey: id } })) || (kind === "company" && await context.tx.inventoryTransferrequest.count({ where: { OR: [{ companyId: id }, { supplierCompanyId: id }, { matrixId: id }] } }))) throw new ModelValidationError("Este registro participa en una solicitud de traspaso; conserva su referencia.");
  const where = kind === "location" ? { sourceLocationKey: id }
    : kind === "warehouse" ? { OR: [{ warehouseKey: id }, { destinationWarehouseKey: id }] }
    : kind === "type" ? { operationTypeKey: id }
    : { OR: [{ companyId: id }, { destinationCompanyId: id }, { matrixId: id }] };
  if (await context.tx.inventoryBranchtransfer.count({ where })) throw new ModelValidationError("Este registro participa en un traslado entre sucursales; conserva su referencia e inactívalo si corresponde.");
}

export async function protectLocation(values: Record<string, unknown>, context: ModelContext) {
  if (!context.id || !context.previous || !["type", "companyId", "warehouseId"].some(field => values[field] !== context.previous?.[field])) return;
  if (await context.tx.inventoryTransferrequest.count({ where: { sourceLocationKey: context.id } })) throw new ModelValidationError("La ubicación participa en solicitudes; conserva su tipo, sucursal y almacén.");
  const reference = { OR: [{ sourceLocationId: context.id }, { destinationLocationId: context.id }] };
  if (await context.tx.inventoryBranchtransfer.count({ where: { sourceLocationKey: context.id, state: { in: ["scheduled", "transit", "completed"] } } })) throw new ModelValidationError("La ubicación participa en un traslado publicado; conserva su identidad.");
  if (await context.tx.inventoryMovement.count({ where: reference }) || await context.tx.inventoryOperation.count({ where: { AND: [reference, protectedOperation] } })) throw new ModelValidationError("La ubicación tiene movimientos, planificación o conteos; conserva su tipo, empresa y almacén.");
}
export async function protectWarehouse(values: Record<string, unknown>, context: ModelContext) {
  if (!context.id || !context.previous || values.companyId === context.previous.companyId) return;
  if (await context.tx.inventoryTransferrequest.count({ where: { warehouseKey: context.id } })) throw new ModelValidationError("El almacén participa en solicitudes y debe conservar su sucursal.");
  if (await context.tx.inventoryBranchtransfer.count({ where: { OR: [{ warehouseKey: context.id }, { destinationWarehouseKey: context.id }], state: { in: ["scheduled", "transit", "completed"] } } })) throw new ModelValidationError("El almacén participa en traslados publicados y no puede cambiar de empresa.");
  if (await context.tx.inventoryMovement.count({ where: { OR: [{ sourceLocation: { warehouseId: context.id } }, { destinationLocation: { warehouseId: context.id } }] } }) || await context.tx.inventoryOperation.count({ where: { warehouseId: context.id, ...protectedOperation } })) throw new ModelValidationError("El almacén tiene historial, planificación o conteos y no puede cambiar de empresa.");
}
export async function protectProduct(values: Record<string, unknown>, context: ModelContext) {
  if (!context.id || !context.previous || !["type", "uomId"].some(field => values[field] !== context.previous?.[field])) return;
  if (await context.tx.inventoryTransferrequestline.count({ where: { productId: context.id, request: { state: { not: "draft" } } } })) throw new ModelValidationError("El producto tiene solicitudes publicadas; conserva su tipo y UdM.");
  if (await context.tx.inventoryBranchtransferline.count({ where: { productId: context.id, transfer: { state: { in: ["scheduled", "transit", "completed"] } } } })) throw new ModelValidationError("El producto participa en traslados publicados; conserva su tipo y UdM.");
  if (await context.tx.inventoryMovement.count({ where: { productId: context.id } }) || await context.tx.inventoryOperationline.count({ where: { productId: context.id, operation: protectedOperation } })) throw new ModelValidationError("El producto tiene movimientos, planificación o conteos; conserva su tipo y unidad de medida.");
}
/** Every posting requires an active product and unit, so switching them off with goods or
 * work in progress would strand both. The catalogue is shared: the check covers all branches
 * and the message never says which one. Drafts do not block; they are rejected on schedule.
 */
async function productsInOperation(product: Prisma.ProductProductWhereInput, context: ModelContext): Promise<"stock" | "documents" | null> {
  if (await context.tx.inventoryStock.findFirst({ where: { product, OR: [{ quantity: { gt: 0 } }, { incoming: { gt: 0 } }, { outgoing: { gt: 0 } }] }, select: { id: true } })) return "stock";
  if (await context.tx.inventoryOperationline.findFirst({ where: { product, operation: { state: { in: ["scheduled", "counting"] } } }, select: { id: true } })
    || await context.tx.inventoryBranchtransferline.findFirst({ where: { product, transfer: { state: { in: ["scheduled", "transit"] } } }, select: { id: true } })
    || await context.tx.inventoryTransitresolution.findFirst({ where: { product, state: "scheduled" }, select: { id: true } })
    || await context.tx.inventoryTransferrequestline.findFirst({ where: { product, request: { state: { in: ["requested", "approved", "attending"] } } }, select: { id: true } })) return "documents";
  return null;
}
const deactivating = (values: Record<string, unknown>, context: ModelContext) => Boolean(context.id && context.previous?.active && values.active === false);
export async function protectProductDeactivation(values: Record<string, unknown>, context: ModelContext) {
  if (!deactivating(values, context)) return;
  const usage = await productsInOperation({ id: context.id }, context);
  if (usage) throw new ModelValidationError("No se puede inactivar el producto.", { active: usage === "stock" ? "Tiene existencias o movimientos previstos en alguna sucursal. Para dejar de comprarlo, desactiva «Se puede comprar» y agota lo que queda." : "Participa en operaciones, traslados o solicitudes en curso. Termínalos o cancélalos antes de inactivarlo." });
}
export async function protectUnitDeactivation(values: Record<string, unknown>, context: ModelContext) {
  if (!deactivating(values, context)) return;
  const usage = await productsInOperation({ uomId: context.id }, context);
  if (usage) throw new ModelValidationError("No se puede inactivar la unidad de medida.", { active: usage === "stock" ? "Hay productos con esta unidad que tienen existencias o movimientos previstos en alguna sucursal." : "Hay productos con esta unidad en operaciones, traslados o solicitudes en curso." });
}
export async function protectUnit(values: Record<string, unknown>, context: ModelContext) {
  if (!context.id || !context.previous || values.quantityStep === context.previous.quantityStep) return;
  const oldStep = quantity(String(context.previous.quantityStep)), newStep = quantity(String(values.quantityStep));
  if (newStep > 0n && oldStep % newStep === 0n) return;
  if (await context.tx.inventoryTransferrequestline.count({ where: { uomId: context.id, request: { state: { not: "draft" } } } })) throw new ModelValidationError("Una UdM con solicitudes publicadas sólo admite refinamientos exactos.");
  if (await context.tx.inventoryBranchtransferline.count({ where: { uomId: context.id, transfer: { state: { in: ["scheduled", "transit", "completed"] } } } })) throw new ModelValidationError("Una UdM con traslados publicados sólo admite refinamientos exactos.");
  if (await context.tx.inventoryMovement.count({ where: { uomId: context.id } }) || await context.tx.inventoryOperationline.count({ where: { uomId: context.id, operation: protectedOperation } })) throw new ModelValidationError("Una unidad con historial, planificación o conteos sólo admite fracciones más finas que conserven los múltiplos anteriores.");
}
export async function protectCompany(values: Record<string, unknown>, context: ModelContext) {
  if (!context.id || !context.previous || values.parentId === context.previous.parentId) return;
  if (await context.tx.inventoryTransferrequest.count({ where: { OR: [{ companyId: context.id }, { supplierCompanyId: context.id }], state: { not: "draft" } } })) throw new ModelValidationError("La sucursal tiene solicitudes publicadas y debe conservar su matriz.");
  if (await context.tx.inventoryBranchtransfer.count({ where: { OR: [{ companyId: context.id }, { destinationCompanyId: context.id }], state: { in: ["scheduled", "transit", "completed"] } } })) throw new ModelValidationError("La sucursal participa en traslados publicados y debe conservar su matriz.");
  if (await context.tx.inventoryMovement.count({ where: { companyId: context.id } }) || await context.tx.inventoryOperation.count({ where: { companyId: context.id, ...protectedOperation } })) throw new ModelValidationError("La sucursal tiene movimientos, planificación o conteos y no puede cambiar de matriz.");
}
