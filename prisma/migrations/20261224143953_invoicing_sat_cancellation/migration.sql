-- Cancelación ante el SAT de facturas de cliente: motivo, acuse, respuesta y factura que sustituye. Sólo agrega.
BEGIN;

-- CreateEnum
CREATE TYPE "invoicing_customerstamp_sat_reason" AS ENUM ('s01', 's02', 's03');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "invoicing_customerinvoice_stamp_state" ADD VALUE 'cancelling';
ALTER TYPE "invoicing_customerinvoice_stamp_state" ADD VALUE 'cancelled';

-- AlterTable
ALTER TABLE "invoicing_customerinvoice" ADD COLUMN     "replaces_id" TEXT,
ADD COLUMN     "sat_status" VARCHAR(1000);

-- AlterTable
ALTER TABLE "invoicing_customerstamp" ADD COLUMN     "cancel_accepted_at" TIMESTAMPTZ(3),
ADD COLUMN     "cancel_note" VARCHAR(500),
ADD COLUMN     "cancel_receipt" TEXT,
ADD COLUMN     "sat_reason" "invoicing_customerstamp_sat_reason",
ADD COLUMN     "substitute_uuid" VARCHAR(36);

-- CreateIndex
CREATE INDEX "invoicing_customerinvoice_replaces_id_idx" ON "invoicing_customerinvoice"("replaces_id");

-- AddForeignKey
ALTER TABLE "invoicing_customerinvoice" ADD CONSTRAINT "invoicing_customerinvoice_replaces_id_fkey" FOREIGN KEY ("replaces_id") REFERENCES "invoicing_customerinvoice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


COMMIT;
