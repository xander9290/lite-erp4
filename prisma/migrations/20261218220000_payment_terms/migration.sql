BEGIN;

-- Condiciones de pago: catálogo nuevo y columnas opcionales; no modifica datos existentes.
-- AlterTable
ALTER TABLE "directory_partner" ADD COLUMN     "supplier_payment_term_id" TEXT;

-- CreateTable
CREATE TABLE "directory_paymentterm" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "days" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "directory_paymentterm_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "directory_paymentterm_name_key" ON "directory_paymentterm"("name");

-- CreateIndex
CREATE INDEX "directory_paymentterm_create_by_idx" ON "directory_paymentterm"("create_by");

-- CreateIndex
CREATE INDEX "directory_partner_supplier_payment_term_id_idx" ON "directory_partner"("supplier_payment_term_id");

-- AddForeignKey
ALTER TABLE "directory_partner" ADD CONSTRAINT "directory_partner_supplier_payment_term_id_fkey" FOREIGN KEY ("supplier_payment_term_id") REFERENCES "directory_paymentterm"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "directory_paymentterm" ADD CONSTRAINT "directory_paymentterm_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AlterTable
ALTER TABLE "purchase_order" ADD COLUMN     "payment_days" INTEGER,
ADD COLUMN     "payment_term_id" TEXT;

-- CreateIndex
CREATE INDEX "purchase_order_payment_term_id_idx" ON "purchase_order"("payment_term_id");

-- AddForeignKey
ALTER TABLE "purchase_order" ADD CONSTRAINT "purchase_order_payment_term_id_fkey" FOREIGN KEY ("payment_term_id") REFERENCES "directory_paymentterm"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

COMMIT;
