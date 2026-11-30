-- Reviewed removal: Warehouse no longer classifies inventory locations or operations.
-- The development preflight found no warehouses. Stop if that changes before apply.
BEGIN;
SET LOCAL lock_timeout = '5s';
LOCK TABLE "inventory_warehouse" IN ACCESS EXCLUSIVE MODE;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "inventory_warehouse") THEN
    RAISE EXCEPTION 'Warehouse.type removal requires an empty warehouse table; review existing type values before applying.';
  END IF;
END $$;

ALTER TABLE "inventory_warehouse" DROP COLUMN "type";
DROP TYPE "inventory_warehouse_type";
COMMIT;
