BEGIN;

-- Compras: tablas nuevas, sin modificar datos existentes.
-- CreateEnum
CREATE TYPE "purchase_order_state" AS ENUM ('draft', 'submitted', 'confirmed', 'cancelled');

-- CreateTable
CREATE TABLE "purchase_order" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "state" "purchase_order_state" NOT NULL DEFAULT 'draft',
    "supplier_id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "warehouse_id" TEXT NOT NULL,
    "expected_date" DATE,
    "supplier_reference" VARCHAR(120),
    "payment_terms" VARCHAR(120),
    "apply_taxes" BOOLEAN NOT NULL DEFAULT true,
    "notes" VARCHAR(1000),
    "subtotal" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "tax_total" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "withheld_total" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "total" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "confirmed_at" TIMESTAMPTZ(3),
    "cancel_reason" VARCHAR(500),
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "purchase_order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "purchase_orderline" (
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
    "unit_cost" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "purchase_orderline_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "purchase_supplierprice" (
    "id" TEXT NOT NULL,
    "matrix_id" TEXT NOT NULL DEFAULT 'pending',
    "supplier_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "packaging_id" TEXT,
    "supplier_code" VARCHAR(80),
    "price" DECIMAL(24,6) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "purchase_supplierprice_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "purchase_order_name_key" ON "purchase_order"("name");

-- CreateIndex
CREATE INDEX "purchase_order_supplier_id_idx" ON "purchase_order"("supplier_id");

-- CreateIndex
CREATE INDEX "purchase_order_company_id_idx" ON "purchase_order"("company_id");

-- CreateIndex
CREATE INDEX "purchase_order_warehouse_id_idx" ON "purchase_order"("warehouse_id");

-- CreateIndex
CREATE INDEX "purchase_order_create_by_idx" ON "purchase_order"("create_by");

-- CreateIndex
CREATE INDEX "purchase_orderline_order_id_idx" ON "purchase_orderline"("order_id");

-- CreateIndex
CREATE INDEX "purchase_orderline_product_id_idx" ON "purchase_orderline"("product_id");

-- CreateIndex
CREATE INDEX "purchase_orderline_packaging_id_idx" ON "purchase_orderline"("packaging_id");

-- CreateIndex
CREATE INDEX "purchase_orderline_uom_id_idx" ON "purchase_orderline"("uom_id");

-- CreateIndex
CREATE INDEX "purchase_orderline_create_by_idx" ON "purchase_orderline"("create_by");

-- CreateIndex
CREATE INDEX "purchase_supplierprice_supplier_id_idx" ON "purchase_supplierprice"("supplier_id");

-- CreateIndex
CREATE INDEX "purchase_supplierprice_product_id_idx" ON "purchase_supplierprice"("product_id");

-- CreateIndex
CREATE INDEX "purchase_supplierprice_packaging_id_idx" ON "purchase_supplierprice"("packaging_id");

-- CreateIndex
CREATE INDEX "purchase_supplierprice_create_by_idx" ON "purchase_supplierprice"("create_by");

-- AddForeignKey
ALTER TABLE "purchase_order" ADD CONSTRAINT "purchase_order_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "directory_partner"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_order" ADD CONSTRAINT "purchase_order_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "company_company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_order" ADD CONSTRAINT "purchase_order_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "inventory_warehouse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_order" ADD CONSTRAINT "purchase_order_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_orderline" ADD CONSTRAINT "purchase_orderline_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "purchase_order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_orderline" ADD CONSTRAINT "purchase_orderline_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_orderline" ADD CONSTRAINT "purchase_orderline_packaging_id_fkey" FOREIGN KEY ("packaging_id") REFERENCES "product_packaging"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_orderline" ADD CONSTRAINT "purchase_orderline_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "product_uom"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_orderline" ADD CONSTRAINT "purchase_orderline_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_supplierprice" ADD CONSTRAINT "purchase_supplierprice_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "directory_partner"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_supplierprice" ADD CONSTRAINT "purchase_supplierprice_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_supplierprice" ADD CONSTRAINT "purchase_supplierprice_packaging_id_fkey" FOREIGN KEY ("packaging_id") REFERENCES "product_packaging"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_supplierprice" ADD CONSTRAINT "purchase_supplierprice_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

COMMIT;
