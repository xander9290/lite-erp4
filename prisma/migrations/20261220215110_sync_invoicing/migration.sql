-- CreateEnum
CREATE TYPE "invoicing_supplierinvoice_state" AS ENUM ('draft', 'confirmed', 'cancelled');

-- CreateTable
CREATE TABLE "invoicing_supplierinvoice" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "state" "invoicing_supplierinvoice_state" NOT NULL DEFAULT 'draft',
    "company_id" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "supplier_id" TEXT NOT NULL,
    "apply_taxes" BOOLEAN NOT NULL DEFAULT true,
    "payment_terms" VARCHAR(120),
    "payment_days" INTEGER,
    "supplier_folio" VARCHAR(40) NOT NULL,
    "uuid" VARCHAR(36),
    "invoice_date" DATE NOT NULL,
    "due_date" DATE,
    "supplier_total" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "subtotal" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "tax_total" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "withheld_total" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "total" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "difference" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "difference_reason" VARCHAR(500),
    "notes" VARCHAR(1000),
    "confirmed_at" TIMESTAMPTZ(3),
    "cancel_reason" VARCHAR(500),
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "invoicing_supplierinvoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invoicing_supplierinvoiceline" (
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

    CONSTRAINT "invoicing_supplierinvoiceline_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "invoicing_supplierinvoice_name_key" ON "invoicing_supplierinvoice"("name");

-- CreateIndex
CREATE INDEX "invoicing_supplierinvoice_company_id_idx" ON "invoicing_supplierinvoice"("company_id");

-- CreateIndex
CREATE INDEX "invoicing_supplierinvoice_order_id_idx" ON "invoicing_supplierinvoice"("order_id");

-- CreateIndex
CREATE INDEX "invoicing_supplierinvoice_supplier_id_idx" ON "invoicing_supplierinvoice"("supplier_id");

-- CreateIndex
CREATE INDEX "invoicing_supplierinvoice_create_by_idx" ON "invoicing_supplierinvoice"("create_by");

-- CreateIndex
CREATE INDEX "invoicing_supplierinvoiceline_invoice_id_idx" ON "invoicing_supplierinvoiceline"("invoice_id");

-- CreateIndex
CREATE INDEX "invoicing_supplierinvoiceline_order_line_id_idx" ON "invoicing_supplierinvoiceline"("order_line_id");

-- CreateIndex
CREATE INDEX "invoicing_supplierinvoiceline_product_id_idx" ON "invoicing_supplierinvoiceline"("product_id");

-- CreateIndex
CREATE INDEX "invoicing_supplierinvoiceline_uom_id_idx" ON "invoicing_supplierinvoiceline"("uom_id");

-- CreateIndex
CREATE INDEX "invoicing_supplierinvoiceline_create_by_idx" ON "invoicing_supplierinvoiceline"("create_by");

-- AddForeignKey
ALTER TABLE "invoicing_supplierinvoice" ADD CONSTRAINT "invoicing_supplierinvoice_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "company_company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_supplierinvoice" ADD CONSTRAINT "invoicing_supplierinvoice_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "purchase_order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_supplierinvoice" ADD CONSTRAINT "invoicing_supplierinvoice_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "directory_partner"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_supplierinvoice" ADD CONSTRAINT "invoicing_supplierinvoice_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_supplierinvoiceline" ADD CONSTRAINT "invoicing_supplierinvoiceline_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "invoicing_supplierinvoice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_supplierinvoiceline" ADD CONSTRAINT "invoicing_supplierinvoiceline_order_line_id_fkey" FOREIGN KEY ("order_line_id") REFERENCES "purchase_orderline"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_supplierinvoiceline" ADD CONSTRAINT "invoicing_supplierinvoiceline_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_supplierinvoiceline" ADD CONSTRAINT "invoicing_supplierinvoiceline_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "product_uom"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoicing_supplierinvoiceline" ADD CONSTRAINT "invoicing_supplierinvoiceline_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
