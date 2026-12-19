-- Prepared for review; do not apply to the ERP database without approval.
BEGIN;
ALTER TYPE "inventory_operation_type" ADD VALUE 'customer_return';
ALTER TYPE "inventory_operation_type" ADD VALUE 'supplier_return';
ALTER TYPE "inventory_movement_type" ADD VALUE 'customer_return';
ALTER TYPE "inventory_movement_type" ADD VALUE 'supplier_return';
COMMIT;
