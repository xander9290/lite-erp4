-- Entregas de venta. Sólo agrega: estados, avance por línea y tabla de entregas. No modifica datos existentes.
BEGIN;

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "sales_order_state" ADD VALUE 'partial';
ALTER TYPE "sales_order_state" ADD VALUE 'delivered';

-- AlterTable
ALTER TABLE "sales_order" ADD COLUMN     "close_reason" VARCHAR(500);

-- AlterTable
ALTER TABLE "sales_orderline" ADD COLUMN     "closed_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
ADD COLUMN     "delivered_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000;

-- CreateTable
CREATE TABLE "sales_delivery" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "order_id" TEXT NOT NULL,
    "order_line_id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "operation_id" TEXT,
    "delivered_at" TIMESTAMPTZ(3) NOT NULL,
    "product_id" TEXT NOT NULL,
    "quantity" DECIMAL(24,6) NOT NULL,
    "uom_id" TEXT NOT NULL,
    "reference" VARCHAR(60),
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sales_delivery_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sales_delivery_order_id_idx" ON "sales_delivery"("order_id");

-- CreateIndex
CREATE INDEX "sales_delivery_order_line_id_idx" ON "sales_delivery"("order_line_id");

-- CreateIndex
CREATE INDEX "sales_delivery_company_id_idx" ON "sales_delivery"("company_id");

-- CreateIndex
CREATE INDEX "sales_delivery_operation_id_idx" ON "sales_delivery"("operation_id");

-- CreateIndex
CREATE INDEX "sales_delivery_product_id_idx" ON "sales_delivery"("product_id");

-- CreateIndex
CREATE INDEX "sales_delivery_uom_id_idx" ON "sales_delivery"("uom_id");

-- CreateIndex
CREATE INDEX "sales_delivery_create_by_idx" ON "sales_delivery"("create_by");

-- AddForeignKey
ALTER TABLE "sales_delivery" ADD CONSTRAINT "sales_delivery_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "sales_order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_delivery" ADD CONSTRAINT "sales_delivery_order_line_id_fkey" FOREIGN KEY ("order_line_id") REFERENCES "sales_orderline"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_delivery" ADD CONSTRAINT "sales_delivery_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "company_company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_delivery" ADD CONSTRAINT "sales_delivery_operation_id_fkey" FOREIGN KEY ("operation_id") REFERENCES "inventory_operation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_delivery" ADD CONSTRAINT "sales_delivery_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_delivery" ADD CONSTRAINT "sales_delivery_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "product_uom"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_delivery" ADD CONSTRAINT "sales_delivery_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


COMMIT;
