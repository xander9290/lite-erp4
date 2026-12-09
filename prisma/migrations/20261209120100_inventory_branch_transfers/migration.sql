-- Prepared for review. Do not apply to the ERP database without approval.
BEGIN;
-- CreateEnum
CREATE TYPE "inventory_branchtransfer_state" AS ENUM ('draft', 'scheduled', 'transit', 'completed', 'cancelled');

-- CreateEnum
CREATE TYPE "inventory_branchtransfer_backorder_policy" AS ENUM ('ask', 'always', 'never');

-- CreateEnum
CREATE TYPE "inventory_operation_transfer_stage" AS ENUM ('send', 'receive');


-- AlterTable
ALTER TABLE "inventory_operation" ADD COLUMN     "branch_transfer_key" TEXT,
ADD COLUMN     "branch_transfer_name" TEXT,
ADD COLUMN     "remote_location_name" TEXT,
ADD COLUMN     "transfer_stage" "inventory_operation_transfer_stage";

-- AlterTable
ALTER TABLE "inventory_operationline" ADD COLUMN     "branch_transfer_line_key" TEXT;

-- AlterTable
ALTER TABLE "inventory_movement" ADD COLUMN     "branch_transfer_key" TEXT,
ADD COLUMN     "destination_name" TEXT,
ADD COLUMN     "source_name" TEXT;

-- CreateTable
CREATE TABLE "inventory_branchtransfer" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "state" "inventory_branchtransfer_state" NOT NULL DEFAULT 'draft',
    "company_id" TEXT NOT NULL DEFAULT 'pending',
    "matrix_id" TEXT NOT NULL DEFAULT 'pending',
    "origin_name" TEXT,
    "operation_type_key" TEXT NOT NULL,
    "warehouse_key" TEXT,
    "source_location_key" TEXT NOT NULL,
    "source_name" TEXT,
    "destination_warehouse_key" TEXT NOT NULL,
    "destination_company_id" TEXT,
    "destination_name" TEXT,
    "scheduled_date" TIMESTAMPTZ(3),
    "arrival_date" TIMESTAMPTZ(3),
    "reference" VARCHAR(120),
    "backorder_policy" "inventory_branchtransfer_backorder_policy" NOT NULL DEFAULT 'ask',
    "backorder_key" TEXT,
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventory_branchtransfer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inventory_branchtransferline" (
    "id" TEXT NOT NULL,
    "transfer_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "uom_id" TEXT NOT NULL,
    "planned_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
    "send_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
    "sent_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
    "received_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
    "cancelled_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
    "incoming_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
    "transit_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventory_branchtransferline_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "inventory_branchtransfer_name_key" ON "inventory_branchtransfer"("name");

-- CreateIndex
CREATE INDEX "inventory_branchtransfer_create_by_idx" ON "inventory_branchtransfer"("create_by");

-- CreateIndex
CREATE INDEX "inventory_branchtransferline_transfer_id_idx" ON "inventory_branchtransferline"("transfer_id");

-- CreateIndex
CREATE INDEX "inventory_branchtransferline_product_id_idx" ON "inventory_branchtransferline"("product_id");

-- CreateIndex
CREATE INDEX "inventory_branchtransferline_uom_id_idx" ON "inventory_branchtransferline"("uom_id");

-- CreateIndex
CREATE INDEX "inventory_branchtransferline_create_by_idx" ON "inventory_branchtransferline"("create_by");

-- CreateIndex
CREATE UNIQUE INDEX "inventory_branchtransferline_transfer_id_product_id_key" ON "inventory_branchtransferline"("transfer_id", "product_id");

-- AddForeignKey
ALTER TABLE "inventory_branchtransfer" ADD CONSTRAINT "inventory_branchtransfer_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_branchtransferline" ADD CONSTRAINT "inventory_branchtransferline_transfer_id_fkey" FOREIGN KEY ("transfer_id") REFERENCES "inventory_branchtransfer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_branchtransferline" ADD CONSTRAINT "inventory_branchtransferline_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_branchtransferline" ADD CONSTRAINT "inventory_branchtransferline_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "product_uom"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_branchtransferline" ADD CONSTRAINT "inventory_branchtransferline_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "inventory_operation_branch_transfer_key_idx" ON "inventory_operation"("branch_transfer_key");
CREATE INDEX "inventory_operationline_branch_transfer_line_key_idx" ON "inventory_operationline"("branch_transfer_line_key");
CREATE INDEX "inventory_movement_branch_transfer_key_idx" ON "inventory_movement"("branch_transfer_key");
ALTER TABLE "inventory_operation" ADD CONSTRAINT "inventory_operation_branch_transfer_key_fkey" FOREIGN KEY ("branch_transfer_key") REFERENCES "inventory_branchtransfer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "inventory_operationline" ADD CONSTRAINT "inventory_operationline_branch_transfer_line_key_fkey" FOREIGN KEY ("branch_transfer_line_key") REFERENCES "inventory_branchtransferline"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "inventory_movement" ADD CONSTRAINT "inventory_movement_branch_transfer_key_fkey" FOREIGN KEY ("branch_transfer_key") REFERENCES "inventory_branchtransfer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Transfer consistency checks: shared physical transit, independent document remainders.
CREATE UNIQUE INDEX "inventory_location_one_transit_per_company"
  ON "inventory_location" ("company_id") WHERE "type" = 'transit';
ALTER TABLE "inventory_location" ADD CONSTRAINT "inventory_location_transit_warehouse_check"
  CHECK ("type" <> 'transit' OR "warehouse_id" IS NULL);
ALTER TABLE "inventory_branchtransferline" ADD CONSTRAINT "inventory_branchtransferline_amounts_check"
  CHECK ("planned_quantity" >= 0 AND "send_quantity" >= 0 AND "sent_quantity" >= 0
    AND "received_quantity" >= 0 AND "cancelled_quantity" >= 0
    AND "send_quantity" <= "planned_quantity" AND "received_quantity" <= "sent_quantity"
    AND "sent_quantity" + "cancelled_quantity" <= "planned_quantity"
    AND "incoming_quantity" >= 0 AND "incoming_quantity" <= "planned_quantity" - "cancelled_quantity" - "received_quantity"
    AND "transit_quantity" = "sent_quantity" - "received_quantity");
ALTER TABLE "inventory_branchtransfer" ADD CONSTRAINT "inventory_branchtransfer_identity_check"
  CHECK ("company_id" <> "destination_company_id"
    AND ("state" NOT IN ('scheduled', 'transit', 'completed') OR ("scheduled_date" IS NOT NULL AND "arrival_date" IS NOT NULL
      AND "arrival_date" >= "scheduled_date" AND "destination_company_id" IS NOT NULL)));
ALTER TABLE "inventory_operation" ADD CONSTRAINT "inventory_operation_branch_transfer_check"
  CHECK (("branch_transfer_key" IS NULL AND "transfer_stage" IS NULL AND "branch_transfer_name" IS NULL AND "remote_location_name" IS NULL)
    OR ("branch_transfer_key" IS NOT NULL AND "transfer_stage" IS NOT NULL AND "branch_transfer_name" IS NOT NULL
      AND "remote_location_name" IS NOT NULL AND "type" = 'transfer' AND "state" = 'confirmed' AND "confirmed_at" IS NOT NULL));

-- Existing movement labels remain usable without foreign catalogue lookup.
UPDATE "inventory_movement" AS m SET "source_name" = l."name"
  FROM "inventory_location" AS l WHERE m."source_location_id" = l."id";
UPDATE "inventory_movement" AS m SET "destination_name" = l."name"
  FROM "inventory_location" AS l WHERE m."destination_location_id" = l."id";
COMMIT;


