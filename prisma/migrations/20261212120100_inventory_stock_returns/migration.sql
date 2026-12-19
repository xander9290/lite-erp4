-- Prepared for review; do not apply to the ERP database without approval.
BEGIN;
-- CreateEnum
CREATE TYPE "inventory_stockreturn_state" AS ENUM ('draft', 'confirmed', 'cancelled');

-- CreateEnum
CREATE TYPE "inventory_stockreturn_type" AS ENUM ('customer', 'supplier');

-- AlterTable
ALTER TABLE "inventory_operation" ADD COLUMN     "stock_return_id" TEXT;

-- CreateTable
CREATE TABLE "inventory_stockreturn" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "state" "inventory_stockreturn_state" NOT NULL DEFAULT 'draft',
    "original_movement_id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "warehouse_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "uom_id" TEXT NOT NULL,
    "type" "inventory_stockreturn_type" NOT NULL,
    "quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
    "location_id" TEXT,
    "reason" VARCHAR(500),
    "confirmed_at" TIMESTAMPTZ(3),
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventory_stockreturn_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "inventory_stockreturn_name_key" ON "inventory_stockreturn"("name");

-- CreateIndex
CREATE INDEX "inventory_stockreturn_original_movement_id_idx" ON "inventory_stockreturn"("original_movement_id");

-- CreateIndex
CREATE INDEX "inventory_stockreturn_company_id_idx" ON "inventory_stockreturn"("company_id");

-- CreateIndex
CREATE INDEX "inventory_stockreturn_warehouse_id_idx" ON "inventory_stockreturn"("warehouse_id");

-- CreateIndex
CREATE INDEX "inventory_stockreturn_product_id_idx" ON "inventory_stockreturn"("product_id");

-- CreateIndex
CREATE INDEX "inventory_stockreturn_uom_id_idx" ON "inventory_stockreturn"("uom_id");

-- CreateIndex
CREATE INDEX "inventory_stockreturn_location_id_idx" ON "inventory_stockreturn"("location_id");

-- CreateIndex
CREATE INDEX "inventory_stockreturn_create_by_idx" ON "inventory_stockreturn"("create_by");

-- CreateIndex
CREATE INDEX "inventory_operation_stock_return_id_idx" ON "inventory_operation"("stock_return_id");

-- AddForeignKey
ALTER TABLE "inventory_stockreturn" ADD CONSTRAINT "inventory_stockreturn_original_movement_id_fkey" FOREIGN KEY ("original_movement_id") REFERENCES "inventory_movement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_stockreturn" ADD CONSTRAINT "inventory_stockreturn_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "company_company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_stockreturn" ADD CONSTRAINT "inventory_stockreturn_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "inventory_warehouse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_stockreturn" ADD CONSTRAINT "inventory_stockreturn_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_stockreturn" ADD CONSTRAINT "inventory_stockreturn_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "product_uom"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_stockreturn" ADD CONSTRAINT "inventory_stockreturn_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "inventory_location"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_stockreturn" ADD CONSTRAINT "inventory_stockreturn_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_operation" ADD CONSTRAINT "inventory_operation_stock_return_id_fkey" FOREIGN KEY ("stock_return_id") REFERENCES "inventory_stockreturn"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Return consistency checks:
ALTER TABLE inventory_stockreturn ADD CONSTRAINT inventory_stockreturn_quantity_check
  CHECK (quantity >= 0 AND (state <> 'confirmed' OR
    (quantity > 0 AND confirmed_at IS NOT NULL AND reason IS NOT NULL AND length(btrim(reason)) > 0)));
ALTER TABLE inventory_stockreturn ADD CONSTRAINT inventory_stockreturn_pending_check
  CHECK ((state = 'confirmed') = (confirmed_at IS NOT NULL));
ALTER TABLE inventory_stockreturn ADD CONSTRAINT inventory_stockreturn_location_check
  CHECK (type <> 'customer' OR location_id IS NULL);
CREATE UNIQUE INDEX inventory_operation_one_stock_return ON inventory_operation(stock_return_id) WHERE stock_return_id IS NOT NULL;
ALTER TABLE inventory_operation ADD CONSTRAINT inventory_operation_stock_return_check
  CHECK ((type IN ('customer_return', 'supplier_return')) = (stock_return_id IS NOT NULL)
    AND (stock_return_id IS NULL OR (state = 'confirmed' AND confirmed_at IS NOT NULL
      AND backorder_of_id IS NULL AND branch_transfer_key IS NULL AND source_location_id IS NOT NULL AND destination_location_id IS NOT NULL)));
COMMIT;
