-- Keep enum additions in a separate migration: PostgreSQL must commit them
-- before a CHECK or partial index may reference the new enum value.
ALTER TYPE "inventory_operationtype_type" ADD VALUE 'opening';
ALTER TYPE "inventory_operation_type" ADD VALUE 'opening';
ALTER TYPE "inventory_movement_type" ADD VALUE 'opening';
