-- Cobros de cliente y saldo por pedido. Sólo agrega tablas y columnas.
-- Llena el saldo y el primer vencimiento de los pedidos que ya tienen facturas confirmadas.
BEGIN;

-- CreateEnum
CREATE TYPE "invoicing_customerpayment_state" AS ENUM ('draft', 'confirmed', 'cancelled');

-- CreateEnum
CREATE TYPE "invoicing_customerpayment_method" AS ENUM ('transfer', 'cash', 'check', 'card', 'other');

-- CreateEnum
CREATE TYPE "sales_order_collection_state" AS ENUM ('pending', 'partial', 'paid');

-- AlterTable
ALTER TABLE "sales_order" ADD COLUMN     "collected_amount" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
ADD COLUMN     "collection_state" "sales_order_collection_state" NOT NULL DEFAULT 'pending',
ADD COLUMN     "first_due_date" DATE,
ADD COLUMN     "invoice_balance" DECIMAL(18,2) NOT NULL DEFAULT 0.00;

-- CreateTable
CREATE TABLE "invoicing_customerpayment" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "state" "invoicing_customerpayment_state" NOT NULL DEFAULT 'draft',
    "company_id" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "payment_date" DATE NOT NULL,
    "method" "invoicing_customerpayment_method" NOT NULL DEFAULT 'transfer',
    "reference" VARCHAR(60),
    "amount" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "allocated_total" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "notes" VARCHAR(1000),
    "confirmed_at" TIMESTAMPTZ(3),
    "cancel_reason" VARCHAR(500),
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "invoicing_customerpayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invoicing_customerpaymentline" (
    "id" TEXT NOT NULL,
    "payment_id" TEXT NOT NULL,
    "invoice_id" TEXT NOT NULL,
    "due_date" DATE,
    "invoice_balance" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "amount" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "invoicing_customerpaymentline_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "invoicing_customerpayment_name_key" ON "invoicing_customerpayment"("name");

-- CreateIndex
CREATE INDEX "invoicing_customerpayment_company_id_idx" ON "invoicing_customerpayment"("company_id");

-- CreateIndex
CREATE INDEX "invoicing_customerpayment_customer_id_idx" ON "invoicing_customerpayment"("customer_id");

-- CreateIndex
CREATE INDEX "invoicing_customerpayment_create_by_idx" ON "invoicing_customerpayment"("create_by");

-- CreateIndex
CREATE INDEX "invoicing_customerpaymentline_payment_id_idx" ON "invoicing_customerpaymentline"("payment_id");

-- CreateIndex
CREATE INDEX "invoicing_customerpaymentline_invoice_id_idx" ON "invoicing_customerpaymentline"("invoice_id");

-- CreateIndex
CREATE INDEX "invoicing_customerpaymentline_create_by_idx" ON "invoicing_customerpaymentline"("create_by");

-- AddForeignKey
ALTER TABLE "invoicing_customerpayment" ADD CONSTRAINT "invoicing_customerpayment_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "company_company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_customerpayment" ADD CONSTRAINT "invoicing_customerpayment_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "directory_partner"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_customerpayment" ADD CONSTRAINT "invoicing_customerpayment_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_customerpaymentline" ADD CONSTRAINT "invoicing_customerpaymentline_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "invoicing_customerpayment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_customerpaymentline" ADD CONSTRAINT "invoicing_customerpaymentline_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "invoicing_customerinvoice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_customerpaymentline" ADD CONSTRAINT "invoicing_customerpaymentline_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Backfill
UPDATE "sales_order" AS o
SET "invoice_balance" = i."balance", "first_due_date" = i."first_due"
FROM (
  SELECT "order_id", SUM("balance") AS "balance", MIN("due_date") FILTER (WHERE "balance" > 0) AS "first_due"
  FROM "invoicing_customerinvoice" WHERE "state" = 'confirmed' GROUP BY "order_id"
) AS i
WHERE i."order_id" = o."id";

COMMIT;
