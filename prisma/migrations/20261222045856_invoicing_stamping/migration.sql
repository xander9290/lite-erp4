-- Timbrado de facturas de cliente: datos fiscales del cliente, estado del timbrado y comprobantes. Sólo agrega.
BEGIN;

-- CreateEnum
CREATE TYPE "directory_partner_fiscal_regime" AS ENUM ('r601', 'r603', 'r605', 'r606', 'r607', 'r608', 'r610', 'r611', 'r612', 'r614', 'r615', 'r616', 'r620', 'r621', 'r622', 'r623', 'r624', 'r625', 'r626');

-- CreateEnum
CREATE TYPE "directory_partner_cfdi_use" AS ENUM ('G01', 'G02', 'G03', 'I01', 'I02', 'I03', 'I04', 'I05', 'I06', 'I07', 'I08', 'D01', 'D02', 'D03', 'D04', 'D05', 'D06', 'D07', 'D08', 'D09', 'D10', 'S01');

-- CreateEnum
CREATE TYPE "invoicing_customerinvoice_payment_form" AS ENUM ('p01', 'p02', 'p03', 'p04', 'p05', 'p06', 'p08', 'p28', 'p29');

-- CreateEnum
CREATE TYPE "invoicing_customerinvoice_stamp_state" AS ENUM ('none', 'pending', 'stamped');

-- CreateEnum
CREATE TYPE "invoicing_customerstamp_state" AS ENUM ('sent', 'stamped', 'rejected', 'discarded');

-- CreateEnum
CREATE TYPE "invoicing_customerstamp_environment" AS ENUM ('test', 'production');

-- CreateEnum
CREATE TYPE "invoicing_stamping_time_zone" AS ENUM ('center', 'pacific', 'sonora', 'northwest', 'southeast', 'juarez', 'matamoros');

-- AlterTable
ALTER TABLE "directory_partner" ADD COLUMN     "cfdi_use" "directory_partner_cfdi_use",
ADD COLUMN     "fiscal_name" VARCHAR(254),
ADD COLUMN     "fiscal_regime" "directory_partner_fiscal_regime";

-- AlterTable
ALTER TABLE "invoicing_customerinvoice" ADD COLUMN     "payment_form" "invoicing_customerinvoice_payment_form",
ADD COLUMN     "stamp_state" "invoicing_customerinvoice_stamp_state" NOT NULL DEFAULT 'none',
ADD COLUMN     "stamped_at" TIMESTAMPTZ(3);

-- AlterTable
ALTER TABLE "invoicing_stamping" ADD COLUMN     "time_zone" "invoicing_stamping_time_zone" NOT NULL DEFAULT 'center';

-- CreateTable
CREATE TABLE "invoicing_customerstamp" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(40) NOT NULL,
    "invoice_id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "state" "invoicing_customerstamp_state" NOT NULL DEFAULT 'sent',
    "environment" "invoicing_customerstamp_environment" NOT NULL,
    "custom_id" VARCHAR(100) NOT NULL,
    "sent_at" TIMESTAMPTZ(3) NOT NULL,
    "uuid" VARCHAR(36),
    "message" VARCHAR(1000),
    "payload" TEXT NOT NULL,
    "xml" TEXT,
    "stamp_data" TEXT,
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "invoicing_customerstamp_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "invoicing_customerstamp_custom_id_key" ON "invoicing_customerstamp"("custom_id");

-- CreateIndex
CREATE INDEX "invoicing_customerstamp_invoice_id_idx" ON "invoicing_customerstamp"("invoice_id");

-- CreateIndex
CREATE INDEX "invoicing_customerstamp_company_id_idx" ON "invoicing_customerstamp"("company_id");

-- CreateIndex
CREATE INDEX "invoicing_customerstamp_create_by_idx" ON "invoicing_customerstamp"("create_by");

-- AddForeignKey
ALTER TABLE "invoicing_customerstamp" ADD CONSTRAINT "invoicing_customerstamp_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "invoicing_customerinvoice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_customerstamp" ADD CONSTRAINT "invoicing_customerstamp_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "company_company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_customerstamp" ADD CONSTRAINT "invoicing_customerstamp_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


COMMIT;
