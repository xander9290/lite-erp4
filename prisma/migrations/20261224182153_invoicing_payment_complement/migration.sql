-- Complemento de pago de los cobros de clientes: folio fiscal, estado del timbrado e intentos enviados. Sólo agrega.
BEGIN;

-- CreateEnum
CREATE TYPE "invoicing_customerpayment_payment_form" AS ENUM ('p01', 'p02', 'p03', 'p04', 'p05', 'p06', 'p08', 'p28', 'p29');

-- CreateEnum
CREATE TYPE "invoicing_customerpayment_stamp_state" AS ENUM ('none', 'unneeded', 'pending', 'stamped', 'cancelling', 'cancelled');

-- CreateEnum
CREATE TYPE "invoicing_customerpaymentstamp_state" AS ENUM ('sent', 'stamped', 'rejected', 'discarded');

-- CreateEnum
CREATE TYPE "invoicing_customerpaymentstamp_environment" AS ENUM ('test', 'production');

-- CreateEnum
CREATE TYPE "invoicing_customerpaymentstamp_sat_reason" AS ENUM ('s01', 's02', 's03');

-- AlterTable
ALTER TABLE "invoicing_customerpayment" ADD COLUMN     "payment_form" "invoicing_customerpayment_payment_form",
ADD COLUMN     "sat_status" VARCHAR(1000),
ADD COLUMN     "stamp_state" "invoicing_customerpayment_stamp_state" NOT NULL DEFAULT 'none',
ADD COLUMN     "stamped_at" TIMESTAMPTZ(3),
ADD COLUMN     "uuid" VARCHAR(36);

-- CreateTable
CREATE TABLE "invoicing_customerpaymentstamp" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(40) NOT NULL,
    "payment_id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "state" "invoicing_customerpaymentstamp_state" NOT NULL DEFAULT 'sent',
    "environment" "invoicing_customerpaymentstamp_environment" NOT NULL,
    "custom_id" VARCHAR(100) NOT NULL,
    "sent_at" TIMESTAMPTZ(3) NOT NULL,
    "uuid" VARCHAR(36),
    "message" VARCHAR(1000),
    "payload" TEXT NOT NULL,
    "xml" TEXT,
    "stamp_data" TEXT,
    "sat_reason" "invoicing_customerpaymentstamp_sat_reason",
    "cancel_note" VARCHAR(500),
    "substitute_uuid" VARCHAR(36),
    "cancel_accepted_at" TIMESTAMPTZ(3),
    "cancel_receipt" TEXT,
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "invoicing_customerpaymentstamp_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "invoicing_customerpaymentstamp_custom_id_key" ON "invoicing_customerpaymentstamp"("custom_id");

-- CreateIndex
CREATE INDEX "invoicing_customerpaymentstamp_payment_id_idx" ON "invoicing_customerpaymentstamp"("payment_id");

-- CreateIndex
CREATE INDEX "invoicing_customerpaymentstamp_company_id_idx" ON "invoicing_customerpaymentstamp"("company_id");

-- CreateIndex
CREATE INDEX "invoicing_customerpaymentstamp_create_by_idx" ON "invoicing_customerpaymentstamp"("create_by");

-- AddForeignKey
ALTER TABLE "invoicing_customerpaymentstamp" ADD CONSTRAINT "invoicing_customerpaymentstamp_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "invoicing_customerpayment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_customerpaymentstamp" ADD CONSTRAINT "invoicing_customerpaymentstamp_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "company_company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_customerpaymentstamp" ADD CONSTRAINT "invoicing_customerpaymentstamp_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Los cobros ya confirmados sin facturas a crédito no requieren complemento.
UPDATE "invoicing_customerpayment" AS payment SET "stamp_state" = 'unneeded'
WHERE payment."state" = 'confirmed' AND NOT EXISTS (
  SELECT 1 FROM "invoicing_customerpaymentline" AS line
  JOIN "invoicing_customerinvoice" AS invoice ON invoice."id" = line."invoice_id"
  WHERE line."payment_id" = payment."id" AND invoice."payment_mode" = 'credit'
);

COMMIT;
