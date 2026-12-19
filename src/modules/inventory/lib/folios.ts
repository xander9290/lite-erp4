import "server-only";
import { ModelValidationError, type ReactionContext } from "@/lib/orm";

type Reader = Pick<ReactionContext, "env" | "company">;
/** Codes are snapshots in the folio; reusing the same codes continues the same series. */
export async function inventoryFolioPrefix(warehouseId: string, context: Reader) {
  const warehouse = await context.env.InventoryWarehouse.read(warehouseId, ["code", "companyId"]);
  if (!warehouse || !context.company || warehouse.companyId !== context.company.id) throw new ModelValidationError("El almacén del folio debe pertenecer a la sucursal activa.");
  const company = await context.env.CompanyCompany.read(warehouse.companyId, ["code"]);
  const codes = [company?.code, warehouse.code];
  if (codes.some(code => typeof code !== "string" || !code.trim() || /[/\\{}\x00-\x1f\x7f]/.test(code))) throw new ModelValidationError("Los códigos de sucursal y almacén del folio son obligatorios y no admiten barras, llaves o caracteres de control.");
  return `${codes[0]}/${codes[1]}/`;
}

export async function operationFolioScope(values: Readonly<Record<string, unknown>>, context: Reader) {
  const type = values.operationTypeId ? await context.env.InventoryOperationtype.read(String(values.operationTypeId), ["companyId", "warehouseId"]) : null;
  if (!type || type.companyId !== context.company?.id) throw new ModelValidationError("Selecciona el tipo de operación de la sucursal para asignar su folio.");
  return inventoryFolioPrefix(type.warehouseId, context);
}

export async function transferFolioScope(values: Readonly<Record<string, unknown>>, context: Reader) {
  return operationFolioScope({ operationTypeId: values.operationTypeKey }, context);
}

export async function movementFolioScope(values: Readonly<Record<string, unknown>>, context: Reader) {
  const movement = values.originalMovementId ? await context.env.InventoryMovement.read(String(values.originalMovementId), ["operationId", "companyId"]) : null;
  const operation = movement && movement.companyId === context.company?.id ? await context.env.InventoryOperation.read(movement.operationId, ["warehouseId"]) : null;
  if (!operation) throw new ModelValidationError("Selecciona un movimiento original de la sucursal para asignar su folio.");
  return inventoryFolioPrefix(operation.warehouseId, context);
}

export async function resolutionFolioScope(values: Readonly<Record<string, unknown>>, context: Reader) {
  const transfer = values.transferId ? await context.env.InventoryBranchtransfer.read(String(values.transferId), ["companyId", "destinationCompanyId", "warehouseKey", "destinationWarehouseKey"]) : null;
  const rejecting = values.type === "rejection";
  if (!transfer || (rejecting ? transfer.destinationCompanyId : transfer.companyId) !== context.company?.id) throw new ModelValidationError("El folio de la resolución corresponde a la sucursal que la prepara.");
  const warehouseId = rejecting ? transfer.destinationWarehouseKey : transfer.warehouseKey;
  if (!warehouseId) throw new ModelValidationError("El traslado debe tener almacén antes de generar una resolución.");
  return inventoryFolioPrefix(warehouseId, context);
}
