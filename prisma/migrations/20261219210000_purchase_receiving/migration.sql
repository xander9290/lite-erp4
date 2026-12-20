-- Recepción de compras. Sólo agrega: estados, avance por línea y tabla de recepciones. No modifica datos existentes.
BEGIN;

-- AlterEnum

ALTER TYPE "purchase_order_state" ADD VALUE 'partial';
ALTER TYPE "purchase_order_state" ADD VALUE 'received';

-- AlterTable
ALTER TABLE "purchase_order" ADD COLUMN     "close_reason" VARCHAR(500);

-- AlterTable
ALTER TABLE "purchase_orderline" ADD COLUMN     "closed_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
ADD COLUMN     "received_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000;

-- CreateTable
CREATE TABLE "purchase_receipt" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "order_id" TEXT NOT NULL,
    "order_line_id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "operation_id" TEXT,
    "received_at" TIMESTAMPTZ(3) NOT NULL,
    "product_id" TEXT NOT NULL,
    "quantity" DECIMAL(24,6) NOT NULL,
    "uom_id" TEXT NOT NULL,
    "supplier_document" VARCHAR(60),
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "purchase_receipt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "purchase_receipt_order_id_idx" ON "purchase_receipt"("order_id");

-- CreateIndex
CREATE INDEX "purchase_receipt_order_line_id_idx" ON "purchase_receipt"("order_line_id");

-- CreateIndex
CREATE INDEX "purchase_receipt_company_id_idx" ON "purchase_receipt"("company_id");

-- CreateIndex
CREATE INDEX "purchase_receipt_operation_id_idx" ON "purchase_receipt"("operation_id");

-- CreateIndex
CREATE INDEX "purchase_receipt_product_id_idx" ON "purchase_receipt"("product_id");

-- CreateIndex
CREATE INDEX "purchase_receipt_uom_id_idx" ON "purchase_receipt"("uom_id");

-- CreateIndex
CREATE INDEX "purchase_receipt_create_by_idx" ON "purchase_receipt"("create_by");

-- AddForeignKey
ALTER TABLE "purchase_receipt" ADD CONSTRAINT "purchase_receipt_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "purchase_order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_receipt" ADD CONSTRAINT "purchase_receipt_order_line_id_fkey" FOREIGN KEY ("order_line_id") REFERENCES "purchase_orderline"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_receipt" ADD CONSTRAINT "purchase_receipt_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "company_company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_receipt" ADD CONSTRAINT "purchase_receipt_operation_id_fkey" FOREIGN KEY ("operation_id") REFERENCES "inventory_operation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_receipt" ADD CONSTRAINT "purchase_receipt_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_receipt" ADD CONSTRAINT "purchase_receipt_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "product_uom"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_receipt" ADD CONSTRAINT "purchase_receipt_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

COMMIT;
