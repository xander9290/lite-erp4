BEGIN;

-- Término de pago del cliente: una columna nueva, sin modificar datos existentes.
-- AlterTable
ALTER TABLE "directory_partner" ADD COLUMN     "customer_payment_term_id" TEXT;

-- CreateIndex
CREATE INDEX "directory_partner_customer_payment_term_id_idx" ON "directory_partner"("customer_payment_term_id");

-- AddForeignKey
ALTER TABLE "directory_partner" ADD CONSTRAINT "directory_partner_customer_payment_term_id_fkey" FOREIGN KEY ("customer_payment_term_id") REFERENCES "directory_paymentterm"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

COMMIT;
