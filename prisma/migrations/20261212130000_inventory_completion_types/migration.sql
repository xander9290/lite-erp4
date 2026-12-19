-- Prepared for review; do not apply to the ERP database without approval.
BEGIN;
ALTER TYPE "inventory_operationtype_type" ADD VALUE 'scrap';
ALTER TYPE "inventory_operationtype_type" ADD VALUE 'scrap_recovery';
ALTER TYPE "inventory_operation_type" ADD VALUE 'scrap';
ALTER TYPE "inventory_operation_type" ADD VALUE 'scrap_recovery';
ALTER TYPE "inventory_movement_type" ADD VALUE 'scrap';
ALTER TYPE "inventory_movement_type" ADD VALUE 'scrap_recovery';
COMMIT;
