-- Prepared for review; do not apply to the ERP database without approval.
BEGIN;
-- CreateEnum
CREATE TYPE "inventory_valueadjustment_state" AS ENUM ('draft', 'confirmed', 'cancelled');

-- AlterTable
ALTER TABLE "inventory_operation" ADD COLUMN     "physical_presence_confirmed" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "inventory_operationline" ADD COLUMN     "recovery_of_movement_id" TEXT;

-- CreateTable
CREATE TABLE "inventory_valueadjustment" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "state" "inventory_valueadjustment_state" NOT NULL DEFAULT 'draft',
    "original_movement_id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "delta" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
    "reason" VARCHAR(500),
    "confirmed_at" TIMESTAMPTZ(3),
    "inventory_delta" DECIMAL(38,12),
    "outside_inventory_delta" DECIMAL(38,12),
    "previous_average_cost" DECIMAL(38,12),
    "resulting_average_cost" DECIMAL(38,12),
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventory_valueadjustment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "inventory_valueadjustment_name_key" ON "inventory_valueadjustment"("name");

-- CreateIndex
CREATE INDEX "inventory_valueadjustment_original_movement_id_idx" ON "inventory_valueadjustment"("original_movement_id");

-- CreateIndex
CREATE INDEX "inventory_valueadjustment_company_id_idx" ON "inventory_valueadjustment"("company_id");

-- CreateIndex
CREATE INDEX "inventory_valueadjustment_product_id_idx" ON "inventory_valueadjustment"("product_id");

-- CreateIndex
CREATE INDEX "inventory_valueadjustment_create_by_idx" ON "inventory_valueadjustment"("create_by");

-- CreateIndex
CREATE INDEX "inventory_operationline_recovery_of_movement_id_idx" ON "inventory_operationline"("recovery_of_movement_id");

-- AddForeignKey
ALTER TABLE "inventory_valueadjustment" ADD CONSTRAINT "inventory_valueadjustment_original_movement_id_fkey" FOREIGN KEY ("original_movement_id") REFERENCES "inventory_movement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_valueadjustment" ADD CONSTRAINT "inventory_valueadjustment_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "company_company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_valueadjustment" ADD CONSTRAINT "inventory_valueadjustment_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_valueadjustment" ADD CONSTRAINT "inventory_valueadjustment_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_operationline" ADD CONSTRAINT "inventory_operationline_recovery_of_movement_id_fkey" FOREIGN KEY ("recovery_of_movement_id") REFERENCES "inventory_movement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Completion consistency checks:
ALTER TABLE inventory_operation ADD CONSTRAINT inventory_operation_scrap_check
  CHECK (type NOT IN ('scrap', 'scrap_recovery') OR
    (state NOT IN ('scheduled', 'counting') AND backorder_of_id IS NULL AND branch_transfer_key IS NULL AND
      (state <> 'confirmed' OR (source_location_id IS NOT NULL AND destination_location_id IS NOT NULL
        AND quarantine_reason IS NOT NULL AND length(btrim(quarantine_reason)) > 0
        AND (type <> 'scrap_recovery' OR physical_presence_confirmed)))));
ALTER TABLE inventory_valueadjustment ADD CONSTRAINT inventory_valueadjustment_state_check
  CHECK ((state = 'confirmed') = (confirmed_at IS NOT NULL));
ALTER TABLE inventory_valueadjustment ADD CONSTRAINT inventory_valueadjustment_results_check
  CHECK ((state <> 'confirmed' AND inventory_delta IS NULL AND outside_inventory_delta IS NULL
      AND previous_average_cost IS NULL AND resulting_average_cost IS NULL) OR
    (state = 'confirmed' AND delta <> 0 AND reason IS NOT NULL AND length(btrim(reason)) > 0
      AND inventory_delta IS NOT NULL AND outside_inventory_delta IS NOT NULL
      AND previous_average_cost IS NOT NULL AND previous_average_cost >= 0
      AND resulting_average_cost IS NOT NULL AND resulting_average_cost >= 0
      AND inventory_delta + outside_inventory_delta = delta
      AND (outside_inventory_delta = 0 OR (inventory_delta = 0 AND previous_average_cost = 0 AND resulting_average_cost = 0))));
COMMIT;
