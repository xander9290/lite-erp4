-- Prepared for review; do not apply to the ERP database without approval.
BEGIN;
-- CreateEnum
CREATE TYPE "inventory_transitresolution_type" AS ENUM ('loss', 'recovery', 'rejection');

-- CreateEnum
CREATE TYPE "inventory_transitresolution_state" AS ENUM ('draft', 'scheduled', 'confirmed', 'cancelled');

-- CreateEnum
CREATE TYPE "inventory_transitresolution_bucket" AS ENUM ('receive', 'return');

-- AlterTable
ALTER TABLE "inventory_branchtransferline" ADD COLUMN     "lost_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
ADD COLUMN     "recovered_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
ADD COLUMN     "rejected_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
ADD COLUMN     "return_lost_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
ADD COLUMN     "return_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
ADD COLUMN     "return_recovered_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
ADD COLUMN     "returned_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000;

-- AlterTable
ALTER TABLE "inventory_operation" ADD COLUMN     "transit_resolution_id" TEXT;

-- CreateTable
CREATE TABLE "inventory_transitresolution" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "inventory_transitresolution_type" NOT NULL DEFAULT 'loss',
    "state" "inventory_transitresolution_state" NOT NULL DEFAULT 'draft',
    "transfer_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "uom_id" TEXT NOT NULL,
    "quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
    "bucket" "inventory_transitresolution_bucket" NOT NULL DEFAULT 'receive',
    "loss_id" TEXT,
    "return_id" TEXT,
    "reason" VARCHAR(500),
    "scheduled_date" TIMESTAMPTZ(3),
    "confirmed_at" TIMESTAMPTZ(3),
    "returned_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
    "recovered_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
    "pending_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
    "company_id" TEXT NOT NULL DEFAULT 'pending',
    "destination_company_id" TEXT NOT NULL DEFAULT 'pending',
    "matrix_id" TEXT NOT NULL DEFAULT 'pending',
    "owner_company_id" TEXT NOT NULL DEFAULT 'pending',
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventory_transitresolution_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "inventory_transitresolution_name_key" ON "inventory_transitresolution"("name");

-- CreateIndex
CREATE INDEX "inventory_transitresolution_transfer_id_idx" ON "inventory_transitresolution"("transfer_id");

-- CreateIndex
CREATE INDEX "inventory_transitresolution_product_id_idx" ON "inventory_transitresolution"("product_id");

-- CreateIndex
CREATE INDEX "inventory_transitresolution_uom_id_idx" ON "inventory_transitresolution"("uom_id");

-- CreateIndex
CREATE INDEX "inventory_transitresolution_loss_id_idx" ON "inventory_transitresolution"("loss_id");

-- CreateIndex
CREATE INDEX "inventory_transitresolution_return_id_idx" ON "inventory_transitresolution"("return_id");

-- CreateIndex
CREATE INDEX "inventory_transitresolution_create_by_idx" ON "inventory_transitresolution"("create_by");

-- CreateIndex
CREATE INDEX "inventory_operation_transit_resolution_id_idx" ON "inventory_operation"("transit_resolution_id");

-- AddForeignKey
ALTER TABLE "inventory_transitresolution" ADD CONSTRAINT "inventory_transitresolution_transfer_id_fkey" FOREIGN KEY ("transfer_id") REFERENCES "inventory_branchtransfer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_transitresolution" ADD CONSTRAINT "inventory_transitresolution_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_transitresolution" ADD CONSTRAINT "inventory_transitresolution_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "product_uom"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_transitresolution" ADD CONSTRAINT "inventory_transitresolution_loss_id_fkey" FOREIGN KEY ("loss_id") REFERENCES "inventory_transitresolution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_transitresolution" ADD CONSTRAINT "inventory_transitresolution_return_id_fkey" FOREIGN KEY ("return_id") REFERENCES "inventory_transitresolution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_transitresolution" ADD CONSTRAINT "inventory_transitresolution_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_operation" ADD CONSTRAINT "inventory_operation_transit_resolution_id_fkey" FOREIGN KEY ("transit_resolution_id") REFERENCES "inventory_transitresolution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Resolution consistency checks:
-- Replace the earlier sent-minus-received check with two disjoint remainders.
ALTER TABLE "inventory_branchtransferline" DROP CONSTRAINT "inventory_branchtransferline_amounts_check";
ALTER TABLE "inventory_branchtransferline" ADD CONSTRAINT "inventory_branchtransferline_amounts_check"
  CHECK ("planned_quantity" >= 0 AND "send_quantity" >= 0 AND "sent_quantity" >= 0
    AND "received_quantity" >= 0 AND "cancelled_quantity" >= 0
    AND "rejected_quantity" >= 0 AND "returned_quantity" >= 0
    AND "lost_quantity" >= 0 AND "recovered_quantity" >= 0
    AND "return_lost_quantity" >= 0 AND "return_recovered_quantity" >= 0
    AND "recovered_quantity" <= "lost_quantity" AND "return_recovered_quantity" <= "return_lost_quantity"
    AND "send_quantity" <= "planned_quantity" AND "sent_quantity" + "cancelled_quantity" <= "planned_quantity"
    AND "sent_quantity" - "received_quantity" - "rejected_quantity" - "lost_quantity" + "recovered_quantity" >= 0
    AND "return_quantity" = "rejected_quantity" - "returned_quantity" - "return_lost_quantity" + "return_recovered_quantity"
    AND "return_quantity" >= 0
    AND "incoming_quantity" >= 0
    AND "incoming_quantity" <= "planned_quantity" - "cancelled_quantity" - "received_quantity" - "rejected_quantity" - "lost_quantity" + "recovered_quantity"
    AND "transit_quantity" = "sent_quantity" - "received_quantity" - "returned_quantity" - "lost_quantity" + "recovered_quantity" - "return_lost_quantity" + "return_recovered_quantity"
    AND "transit_quantity" >= 0);

ALTER TABLE "inventory_transitresolution" ADD CONSTRAINT "inventory_transitresolution_consistency_check"
  CHECK ("quantity" >= 0 AND "returned_quantity" >= 0 AND "recovered_quantity" >= 0 AND "pending_quantity" >= 0
    AND "company_id" <> "destination_company_id"
    AND "owner_company_id" = CASE WHEN "type" = 'rejection' THEN "destination_company_id" ELSE "company_id" END
    AND ("loss_id" IS NULL OR "loss_id" <> "id") AND ("return_id" IS NULL OR "return_id" <> "id")
    AND ("type" = 'recovery') = ("loss_id" IS NOT NULL)
    AND ("bucket" = 'return') = ("return_id" IS NOT NULL)
    AND ("type" <> 'rejection' OR "bucket" = 'receive')
    AND ("state" <> 'scheduled' OR "type" = 'rejection')
    AND ("state" IN ('scheduled', 'confirmed')) = ("confirmed_at" IS NOT NULL)
    AND ("state" NOT IN ('scheduled', 'confirmed') OR ("quantity" > 0 AND length(btrim("reason")) > 0 AND "reason" IS NOT NULL))
    AND ("state" NOT IN ('draft', 'cancelled') OR ("returned_quantity" = 0 AND "recovered_quantity" = 0 AND "pending_quantity" = 0))
    AND ("type" = 'rejection' OR ("returned_quantity" = 0 AND "scheduled_date" IS NULL))
    AND ("type" <> 'recovery' OR ("recovered_quantity" = 0 AND "pending_quantity" = 0))
    AND ("type" <> 'loss' OR ("recovered_quantity" <= "quantity" AND ("state" <> 'confirmed' OR "pending_quantity" = "quantity" - "recovered_quantity")))
    AND ("type" <> 'rejection' OR ("returned_quantity" + "pending_quantity" <= "quantity" AND "recovered_quantity" = 0
      AND ("state" NOT IN ('scheduled', 'confirmed') OR ("scheduled_date" IS NOT NULL AND ("state" = 'scheduled') = ("pending_quantity" > 0))))));

ALTER TABLE "inventory_operation" DROP CONSTRAINT "inventory_operation_branch_transfer_check";
ALTER TABLE "inventory_operation" ADD CONSTRAINT "inventory_operation_branch_transfer_check"
  CHECK (("branch_transfer_key" IS NULL AND "transfer_stage" IS NULL AND "branch_transfer_name" IS NULL AND "remote_location_name" IS NULL AND "transit_resolution_id" IS NULL AND "type" NOT IN ('loss', 'recovery'))
    OR ("branch_transfer_key" IS NOT NULL AND "transfer_stage" IS NOT NULL AND "branch_transfer_name" IS NOT NULL
      AND "remote_location_name" IS NOT NULL AND "state" = 'confirmed' AND "confirmed_at" IS NOT NULL
      AND (("transfer_stage" IN ('send', 'receive') AND "type" = 'transfer' AND "transit_resolution_id" IS NULL)
        OR ("transfer_stage" = 'return' AND "type" = 'transfer' AND "transit_resolution_id" IS NOT NULL)
        OR ("transfer_stage" = 'loss' AND "type" = 'loss' AND "transit_resolution_id" IS NOT NULL)
        OR ("transfer_stage" = 'recovery' AND "type" = 'recovery' AND "transit_resolution_id" IS NOT NULL))));

COMMIT;

