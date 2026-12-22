-- CreateEnum
CREATE TYPE "sales_order_state" AS ENUM ('draft', 'submitted', 'confirmed', 'cancelled');

-- CreateEnum
CREATE TYPE "sales_order_payment_mode" AS ENUM ('cash', 'credit');

-- CreateTable
CREATE TABLE "sales_order" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "state" "sales_order_state" NOT NULL DEFAULT 'draft',
    "customer_id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "warehouse_id" TEXT NOT NULL,
    "valid_until" DATE,
    "expected_date" DATE,
    "customer_reference" VARCHAR(120),
    "payment_mode" "sales_order_payment_mode" NOT NULL DEFAULT 'cash',
    "payment_terms" VARCHAR(120),
    "payment_days" INTEGER,
    "apply_taxes" BOOLEAN NOT NULL DEFAULT true,
    "notes" VARCHAR(1000),
    "subtotal" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "tax_total" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "withheld_total" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "total" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "confirmed_at" TIMESTAMPTZ(3),
    "credit_reason" VARCHAR(500),
    "cancel_reason" VARCHAR(500),
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sales_order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_orderline" (
    "id" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "packaging_id" TEXT,
    "packaging_name" VARCHAR(60),
    "packaging_quantity" DECIMAL(24,6) NOT NULL DEFAULT 1.000000,
    "uom_id" TEXT NOT NULL,
    "quantity" DECIMAL(24,6) NOT NULL DEFAULT 1.000000,
    "base_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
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

    CONSTRAINT "sales_orderline_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_saleprice" (
    "id" TEXT NOT NULL,
    "matrix_id" TEXT NOT NULL DEFAULT 'pending',
    "product_id" TEXT NOT NULL,
    "packaging_id" TEXT,
    "price" DECIMAL(24,6) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sales_saleprice_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "sales_order_name_key" ON "sales_order"("name");

-- CreateIndex
CREATE INDEX "sales_order_customer_id_idx" ON "sales_order"("customer_id");

-- CreateIndex
CREATE INDEX "sales_order_company_id_idx" ON "sales_order"("company_id");

-- CreateIndex
CREATE INDEX "sales_order_warehouse_id_idx" ON "sales_order"("warehouse_id");

-- CreateIndex
CREATE INDEX "sales_order_create_by_idx" ON "sales_order"("create_by");

-- CreateIndex
CREATE INDEX "sales_orderline_order_id_idx" ON "sales_orderline"("order_id");

-- CreateIndex
CREATE INDEX "sales_orderline_product_id_idx" ON "sales_orderline"("product_id");

-- CreateIndex
CREATE INDEX "sales_orderline_packaging_id_idx" ON "sales_orderline"("packaging_id");

-- CreateIndex
CREATE INDEX "sales_orderline_uom_id_idx" ON "sales_orderline"("uom_id");

-- CreateIndex
CREATE INDEX "sales_orderline_create_by_idx" ON "sales_orderline"("create_by");

-- CreateIndex
CREATE INDEX "sales_saleprice_product_id_idx" ON "sales_saleprice"("product_id");

-- CreateIndex
CREATE INDEX "sales_saleprice_packaging_id_idx" ON "sales_saleprice"("packaging_id");

-- CreateIndex
CREATE INDEX "sales_saleprice_create_by_idx" ON "sales_saleprice"("create_by");

-- AddForeignKey
ALTER TABLE "sales_order" ADD CONSTRAINT "sales_order_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "directory_partner"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_order" ADD CONSTRAINT "sales_order_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "company_company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_order" ADD CONSTRAINT "sales_order_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "inventory_warehouse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_order" ADD CONSTRAINT "sales_order_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_orderline" ADD CONSTRAINT "sales_orderline_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "sales_order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_orderline" ADD CONSTRAINT "sales_orderline_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_orderline" ADD CONSTRAINT "sales_orderline_packaging_id_fkey" FOREIGN KEY ("packaging_id") REFERENCES "product_packaging"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_orderline" ADD CONSTRAINT "sales_orderline_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "product_uom"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_orderline" ADD CONSTRAINT "sales_orderline_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_saleprice" ADD CONSTRAINT "sales_saleprice_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_saleprice" ADD CONSTRAINT "sales_saleprice_packaging_id_fkey" FOREIGN KEY ("packaging_id") REFERENCES "product_packaging"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_saleprice" ADD CONSTRAINT "sales_saleprice_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
