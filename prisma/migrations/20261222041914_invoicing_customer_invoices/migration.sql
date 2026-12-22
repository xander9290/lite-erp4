-- Facturas de cliente y configuración de timbrado. Sólo agrega tablas; no modifica datos existentes.
BEGIN;

-- CreateEnum
CREATE TYPE "invoicing_customerinvoice_state" AS ENUM ('draft', 'confirmed', 'cancelled');

-- CreateEnum
CREATE TYPE "invoicing_customerinvoice_payment_mode" AS ENUM ('cash', 'credit');

-- CreateEnum
CREATE TYPE "invoicing_customerinvoice_payment_state" AS ENUM ('pending', 'partial', 'paid');

-- CreateEnum
CREATE TYPE "invoicing_stamping_provider" AS ENUM ('sw');

-- CreateEnum
CREATE TYPE "invoicing_stamping_environment" AS ENUM ('test', 'production');

-- CreateTable
CREATE TABLE "invoicing_customerinvoice" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "state" "invoicing_customerinvoice_state" NOT NULL DEFAULT 'draft',
    "company_id" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "apply_taxes" BOOLEAN NOT NULL DEFAULT true,
    "payment_mode" "invoicing_customerinvoice_payment_mode" NOT NULL DEFAULT 'cash',
    "payment_terms" VARCHAR(120),
    "payment_days" INTEGER,
    "invoice_date" DATE NOT NULL,
    "due_date" DATE,
    "uuid" VARCHAR(36),
    "subtotal" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "tax_total" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "withheld_total" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "total" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "paid_amount" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "balance" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "payment_state" "invoicing_customerinvoice_payment_state" NOT NULL DEFAULT 'pending',
    "notes" VARCHAR(1000),
    "confirmed_at" TIMESTAMPTZ(3),
    "cancel_reason" VARCHAR(500),
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "invoicing_customerinvoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invoicing_customerinvoiceline" (
    "id" TEXT NOT NULL,
    "invoice_id" TEXT NOT NULL,
    "order_line_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "uom_id" TEXT NOT NULL,
    "quantity" DECIMAL(24,6) NOT NULL,
    "unit_price" DECIMAL(24,6) NOT NULL,
    "discount" DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    "tax_detail" VARCHAR(2000),
    "subtotal" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "tax_amount" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "withheld_amount" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "total" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "invoicing_customerinvoiceline_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invoicing_stamping" (
    "id" TEXT NOT NULL,
    "matrix_id" TEXT NOT NULL DEFAULT 'pending',
    "name" VARCHAR(60) NOT NULL DEFAULT 'Timbrado',
    "provider" "invoicing_stamping_provider" NOT NULL DEFAULT 'sw',
    "environment" "invoicing_stamping_environment" NOT NULL DEFAULT 'test',
    "legal_name" VARCHAR(254),
    "rfc" VARCHAR(13),
    "fiscal_regime" VARCHAR(3),
    "zip_code" VARCHAR(5),
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "invoicing_stamping_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "invoicing_customerinvoice_name_key" ON "invoicing_customerinvoice"("name");

-- CreateIndex
CREATE INDEX "invoicing_customerinvoice_company_id_idx" ON "invoicing_customerinvoice"("company_id");

-- CreateIndex
CREATE INDEX "invoicing_customerinvoice_order_id_idx" ON "invoicing_customerinvoice"("order_id");

-- CreateIndex
CREATE INDEX "invoicing_customerinvoice_customer_id_idx" ON "invoicing_customerinvoice"("customer_id");

-- CreateIndex
CREATE INDEX "invoicing_customerinvoice_create_by_idx" ON "invoicing_customerinvoice"("create_by");

-- CreateIndex
CREATE INDEX "invoicing_customerinvoiceline_invoice_id_idx" ON "invoicing_customerinvoiceline"("invoice_id");

-- CreateIndex
CREATE INDEX "invoicing_customerinvoiceline_order_line_id_idx" ON "invoicing_customerinvoiceline"("order_line_id");

-- CreateIndex
CREATE INDEX "invoicing_customerinvoiceline_product_id_idx" ON "invoicing_customerinvoiceline"("product_id");

-- CreateIndex
CREATE INDEX "invoicing_customerinvoiceline_uom_id_idx" ON "invoicing_customerinvoiceline"("uom_id");

-- CreateIndex
CREATE INDEX "invoicing_customerinvoiceline_create_by_idx" ON "invoicing_customerinvoiceline"("create_by");

-- CreateIndex
CREATE INDEX "invoicing_stamping_create_by_idx" ON "invoicing_stamping"("create_by");

-- AddForeignKey
ALTER TABLE "invoicing_customerinvoice" ADD CONSTRAINT "invoicing_customerinvoice_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "company_company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_customerinvoice" ADD CONSTRAINT "invoicing_customerinvoice_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "sales_order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_customerinvoice" ADD CONSTRAINT "invoicing_customerinvoice_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "directory_partner"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_customerinvoice" ADD CONSTRAINT "invoicing_customerinvoice_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_customerinvoiceline" ADD CONSTRAINT "invoicing_customerinvoiceline_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "invoicing_customerinvoice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_customerinvoiceline" ADD CONSTRAINT "invoicing_customerinvoiceline_order_line_id_fkey" FOREIGN KEY ("order_line_id") REFERENCES "sales_orderline"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_customerinvoiceline" ADD CONSTRAINT "invoicing_customerinvoiceline_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_customerinvoiceline" ADD CONSTRAINT "invoicing_customerinvoiceline_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "product_uom"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_customerinvoiceline" ADD CONSTRAINT "invoicing_customerinvoiceline_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_stamping" ADD CONSTRAINT "invoicing_stamping_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


COMMIT;
