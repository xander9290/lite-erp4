-- Prepared for review; do not apply to the ERP database without approval.
BEGIN;
-- CreateEnum
CREATE TYPE "inventory_operationline_destination_kind" AS ENUM ('internal', 'quarantine');

-- AlterTable
ALTER TABLE "inventory_operation" ADD COLUMN     "quarantine_reason" VARCHAR(500);

-- AlterTable
ALTER TABLE "inventory_operationline" ADD COLUMN     "destination_kind" "inventory_operationline_destination_kind" NOT NULL DEFAULT 'internal';

-- Quarantine consistency checks:
CREATE UNIQUE INDEX "inventory_location_one_quarantine_per_warehouse"
  ON "inventory_location" ("warehouse_id") WHERE "type" = 'quarantine';
ALTER TABLE "inventory_location" ADD CONSTRAINT "inventory_location_quarantine_warehouse_check"
  CHECK ("type" <> 'quarantine' OR "warehouse_id" IS NOT NULL);
ALTER TABLE "inventory_operation" ADD CONSTRAINT "inventory_operation_quarantine_check"
  CHECK ("type" NOT IN ('quarantine', 'release') OR
    ("state" NOT IN ('scheduled', 'counting') AND "backorder_of_id" IS NULL
      AND "count_started_at" IS NULL AND "branch_transfer_key" IS NULL
      AND ("state" <> 'confirmed' OR
        ("source_location_id" IS NOT NULL AND "destination_location_id" IS NOT NULL
          AND "quarantine_reason" IS NOT NULL AND length(btrim("quarantine_reason")) > 0))));

COMMIT;

