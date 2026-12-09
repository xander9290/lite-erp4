-- Commit new enum values before CHECKs reference them in the next migration.
ALTER TYPE "inventory_operationtype_type" ADD VALUE 'count';
ALTER TYPE "inventory_operation_type" ADD VALUE 'count';
ALTER TYPE "inventory_movement_type" ADD VALUE 'count';
ALTER TYPE "inventory_operation_state" ADD VALUE 'counting';
