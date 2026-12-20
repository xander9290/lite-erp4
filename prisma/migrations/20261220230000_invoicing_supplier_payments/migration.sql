-- Pagos a proveedores y saldo de facturas. Agrega tablas y columnas; sólo llena el saldo de las facturas ya confirmadas.
BEGIN;
-- CreateEnum
CREATE TYPE "invoicing_supplierinvoice_payment_state" AS ENUM ('pending', 'partial', 'paid');

-- CreateEnum
CREATE TYPE "invoicing_supplierpayment_state" AS ENUM ('draft', 'confirmed', 'cancelled');

-- CreateEnum
CREATE TYPE "invoicing_supplierpayment_method" AS ENUM ('transfer', 'cash', 'check', 'card', 'other');

-- AlterTable
ALTER TABLE "invoicing_supplierinvoice" ADD COLUMN     "balance" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
ADD COLUMN     "paid_amount" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
ADD COLUMN     "payment_state" "invoicing_supplierinvoice_payment_state" NOT NULL DEFAULT 'pending';

-- CreateTable
CREATE TABLE "invoicing_supplierpayment" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "state" "invoicing_supplierpayment_state" NOT NULL DEFAULT 'draft',
    "company_id" TEXT NOT NULL,
    "supplier_id" TEXT NOT NULL,
    "payment_date" DATE NOT NULL,
    "method" "invoicing_supplierpayment_method" NOT NULL DEFAULT 'transfer',
    "reference" VARCHAR(60),
    "amount" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "allocated_total" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "notes" VARCHAR(1000),
    "confirmed_at" TIMESTAMPTZ(3),
    "cancel_reason" VARCHAR(500),
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "invoicing_supplierpayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invoicing_supplierpaymentline" (
    "id" TEXT NOT NULL,
    "payment_id" TEXT NOT NULL,
    "invoice_id" TEXT NOT NULL,
    "due_date" DATE,
    "invoice_balance" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "amount" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "invoicing_supplierpaymentline_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "invoicing_supplierpayment_name_key" ON "invoicing_supplierpayment"("name");

-- CreateIndex
CREATE INDEX "invoicing_supplierpayment_company_id_idx" ON "invoicing_supplierpayment"("company_id");

-- CreateIndex
CREATE INDEX "invoicing_supplierpayment_supplier_id_idx" ON "invoicing_supplierpayment"("supplier_id");

-- CreateIndex
CREATE INDEX "invoicing_supplierpayment_create_by_idx" ON "invoicing_supplierpayment"("create_by");

-- CreateIndex
CREATE INDEX "invoicing_supplierpaymentline_payment_id_idx" ON "invoicing_supplierpaymentline"("payment_id");

-- CreateIndex
CREATE INDEX "invoicing_supplierpaymentline_invoice_id_idx" ON "invoicing_supplierpaymentline"("invoice_id");

-- CreateIndex
CREATE INDEX "invoicing_supplierpaymentline_create_by_idx" ON "invoicing_supplierpaymentline"("create_by");

-- AddForeignKey
ALTER TABLE "invoicing_supplierpayment" ADD CONSTRAINT "invoicing_supplierpayment_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "company_company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_supplierpayment" ADD CONSTRAINT "invoicing_supplierpayment_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "directory_partner"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_supplierpayment" ADD CONSTRAINT "invoicing_supplierpayment_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_supplierpaymentline" ADD CONSTRAINT "invoicing_supplierpaymentline_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "invoicing_supplierpayment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_supplierpaymentline" ADD CONSTRAINT "invoicing_supplierpaymentline_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "invoicing_supplierinvoice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_supplierpaymentline" ADD CONSTRAINT "invoicing_supplierpaymentline_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Facturas confirmadas antes de esta migración: deben su total según factura, sin pagos.
UPDATE "invoicing_supplierinvoice"
SET "balance" = "supplier_total",
    "payment_state" = CASE WHEN "supplier_total" = 0 THEN 'paid'::"invoicing_supplierinvoice_payment_state" ELSE 'pending'::"invoicing_supplierinvoice_payment_state" END
WHERE "state" = 'confirmed';

COMMIT;
