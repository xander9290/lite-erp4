-- CreateEnum
CREATE TYPE "inventory_operation_state" AS ENUM ('draft', 'scheduled', 'confirmed', 'cancelled');

-- CreateEnum
CREATE TYPE "inventory_operation_type" AS ENUM ('receipt', 'delivery', 'transfer');

-- CreateEnum
CREATE TYPE "inventory_operation_backorder_policy" AS ENUM ('ask', 'always', 'never');

-- CreateEnum
CREATE TYPE "inventory_movement_type" AS ENUM ('receipt', 'delivery', 'transfer');

-- CreateTable
CREATE TABLE "inventory_operation" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "state" "inventory_operation_state" NOT NULL DEFAULT 'draft',
    "operation_type_id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "warehouse_id" TEXT NOT NULL,
    "type" "inventory_operation_type" NOT NULL,
    "backorder_policy" "inventory_operation_backorder_policy" NOT NULL,
    "source_location_id" TEXT,
    "destination_location_id" TEXT,
    "scheduled_date" TIMESTAMPTZ(3),
    "confirmed_at" TIMESTAMPTZ(3),
    "reference" VARCHAR(120),
    "document_date" DATE,
    "backorder_of_id" TEXT,
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventory_operation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inventory_operationline" (
    "id" TEXT NOT NULL,
    "operation_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "uom_id" TEXT NOT NULL,
    "planned_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
    "done_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
    "input_unit_cost" DECIMAL(24,6),
    "cost_reason" VARCHAR(500),
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventory_operationline_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inventory_stock" (
    "id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "location_id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
    "incoming" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
    "outgoing" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
    "forecast" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventory_stock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inventory_valuation" (
    "id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "matrix_id" TEXT NOT NULL,
    "quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
    "value" DECIMAL(38,12) NOT NULL DEFAULT 0.000000000000,
    "average_cost" DECIMAL(38,12) NOT NULL DEFAULT 0.000000000000,
    "posting" INTEGER NOT NULL DEFAULT 0,
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventory_valuation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inventory_movement" (
    "id" TEXT NOT NULL,
    "operation_id" TEXT NOT NULL,
    "line_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "uom_id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "source_location_id" TEXT NOT NULL,
    "destination_location_id" TEXT NOT NULL,
    "type" "inventory_movement_type" NOT NULL,
    "quantity" DECIMAL(24,6) NOT NULL,
    "unit_cost" DECIMAL(38,12) NOT NULL,
    "value" DECIMAL(38,12) NOT NULL,
    "confirmed_at" TIMESTAMPTZ(3) NOT NULL,
    "valuation_id" TEXT NOT NULL,
    "posting" INTEGER NOT NULL,
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventory_movement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "inventory_operation_name_key" ON "inventory_operation"("name");

-- CreateIndex
CREATE INDEX "inventory_operation_operation_type_id_idx" ON "inventory_operation"("operation_type_id");

-- CreateIndex
CREATE INDEX "inventory_operation_company_id_idx" ON "inventory_operation"("company_id");

-- CreateIndex
CREATE INDEX "inventory_operation_warehouse_id_idx" ON "inventory_operation"("warehouse_id");

-- CreateIndex
CREATE INDEX "inventory_operation_source_location_id_idx" ON "inventory_operation"("source_location_id");

-- CreateIndex
CREATE INDEX "inventory_operation_destination_location_id_idx" ON "inventory_operation"("destination_location_id");

-- CreateIndex
CREATE INDEX "inventory_operation_backorder_of_id_idx" ON "inventory_operation"("backorder_of_id");

-- CreateIndex
CREATE INDEX "inventory_operation_create_by_idx" ON "inventory_operation"("create_by");

-- CreateIndex
CREATE INDEX "inventory_operationline_operation_id_idx" ON "inventory_operationline"("operation_id");

-- CreateIndex
CREATE INDEX "inventory_operationline_product_id_idx" ON "inventory_operationline"("product_id");

-- CreateIndex
CREATE INDEX "inventory_operationline_uom_id_idx" ON "inventory_operationline"("uom_id");

-- CreateIndex
CREATE INDEX "inventory_operationline_create_by_idx" ON "inventory_operationline"("create_by");

-- CreateIndex
CREATE INDEX "inventory_stock_product_id_idx" ON "inventory_stock"("product_id");

-- CreateIndex
CREATE INDEX "inventory_stock_location_id_idx" ON "inventory_stock"("location_id");

-- CreateIndex
CREATE INDEX "inventory_stock_company_id_idx" ON "inventory_stock"("company_id");

-- CreateIndex
CREATE INDEX "inventory_stock_create_by_idx" ON "inventory_stock"("create_by");

-- CreateIndex
CREATE UNIQUE INDEX "inventory_stock_location_id_product_id_key" ON "inventory_stock"("location_id", "product_id");

-- CreateIndex
CREATE INDEX "inventory_valuation_product_id_idx" ON "inventory_valuation"("product_id");

-- CreateIndex
CREATE INDEX "inventory_valuation_matrix_id_idx" ON "inventory_valuation"("matrix_id");

-- CreateIndex
CREATE INDEX "inventory_valuation_create_by_idx" ON "inventory_valuation"("create_by");

-- CreateIndex
CREATE UNIQUE INDEX "inventory_valuation_matrix_id_product_id_key" ON "inventory_valuation"("matrix_id", "product_id");

-- CreateIndex
CREATE UNIQUE INDEX "inventory_movement_line_id_key" ON "inventory_movement"("line_id");

-- CreateIndex
CREATE INDEX "inventory_movement_operation_id_idx" ON "inventory_movement"("operation_id");

-- CreateIndex
CREATE INDEX "inventory_movement_product_id_idx" ON "inventory_movement"("product_id");

-- CreateIndex
CREATE INDEX "inventory_movement_uom_id_idx" ON "inventory_movement"("uom_id");

-- CreateIndex
CREATE INDEX "inventory_movement_company_id_idx" ON "inventory_movement"("company_id");

-- CreateIndex
CREATE INDEX "inventory_movement_source_location_id_idx" ON "inventory_movement"("source_location_id");

-- CreateIndex
CREATE INDEX "inventory_movement_destination_location_id_idx" ON "inventory_movement"("destination_location_id");

-- CreateIndex
CREATE INDEX "inventory_movement_valuation_id_idx" ON "inventory_movement"("valuation_id");

-- CreateIndex
CREATE INDEX "inventory_movement_create_by_idx" ON "inventory_movement"("create_by");

-- CreateIndex
CREATE UNIQUE INDEX "inventory_movement_valuation_id_posting_key" ON "inventory_movement"("valuation_id", "posting");

-- AddForeignKey
ALTER TABLE "inventory_operation" ADD CONSTRAINT "inventory_operation_operation_type_id_fkey" FOREIGN KEY ("operation_type_id") REFERENCES "inventory_operationtype"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_operation" ADD CONSTRAINT "inventory_operation_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "company_company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_operation" ADD CONSTRAINT "inventory_operation_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "inventory_warehouse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_operation" ADD CONSTRAINT "inventory_operation_source_location_id_fkey" FOREIGN KEY ("source_location_id") REFERENCES "inventory_location"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_operation" ADD CONSTRAINT "inventory_operation_destination_location_id_fkey" FOREIGN KEY ("destination_location_id") REFERENCES "inventory_location"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_operation" ADD CONSTRAINT "inventory_operation_backorder_of_id_fkey" FOREIGN KEY ("backorder_of_id") REFERENCES "inventory_operation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_operation" ADD CONSTRAINT "inventory_operation_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_operationline" ADD CONSTRAINT "inventory_operationline_operation_id_fkey" FOREIGN KEY ("operation_id") REFERENCES "inventory_operation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_operationline" ADD CONSTRAINT "inventory_operationline_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_operationline" ADD CONSTRAINT "inventory_operationline_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "product_uom"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_operationline" ADD CONSTRAINT "inventory_operationline_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_stock" ADD CONSTRAINT "inventory_stock_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_stock" ADD CONSTRAINT "inventory_stock_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "inventory_location"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_stock" ADD CONSTRAINT "inventory_stock_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "company_company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_stock" ADD CONSTRAINT "inventory_stock_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_valuation" ADD CONSTRAINT "inventory_valuation_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_valuation" ADD CONSTRAINT "inventory_valuation_matrix_id_fkey" FOREIGN KEY ("matrix_id") REFERENCES "company_company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_valuation" ADD CONSTRAINT "inventory_valuation_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_movement" ADD CONSTRAINT "inventory_movement_operation_id_fkey" FOREIGN KEY ("operation_id") REFERENCES "inventory_operation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_movement" ADD CONSTRAINT "inventory_movement_line_id_fkey" FOREIGN KEY ("line_id") REFERENCES "inventory_operationline"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_movement" ADD CONSTRAINT "inventory_movement_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_movement" ADD CONSTRAINT "inventory_movement_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "product_uom"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_movement" ADD CONSTRAINT "inventory_movement_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "company_company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_movement" ADD CONSTRAINT "inventory_movement_source_location_id_fkey" FOREIGN KEY ("source_location_id") REFERENCES "inventory_location"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_movement" ADD CONSTRAINT "inventory_movement_destination_location_id_fkey" FOREIGN KEY ("destination_location_id") REFERENCES "inventory_location"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_movement" ADD CONSTRAINT "inventory_movement_valuation_id_fkey" FOREIGN KEY ("valuation_id") REFERENCES "inventory_valuation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_movement" ADD CONSTRAINT "inventory_movement_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Inventory consistency checks: private materialized balances and immutable posting amounts.
ALTER TABLE "inventory_stock" ADD CONSTRAINT "inventory_stock_quantities_check"
  CHECK ("quantity" >= 0 AND "incoming" >= 0 AND "outgoing" >= 0 AND "forecast" = "quantity" + "incoming" - "outgoing");
ALTER TABLE "inventory_valuation" ADD CONSTRAINT "inventory_valuation_amounts_check"
  CHECK ("quantity" >= 0 AND "value" >= 0 AND "average_cost" >= 0 AND ("quantity" > 0 OR ("value" = 0 AND "average_cost" = 0)));
ALTER TABLE "inventory_movement" ADD CONSTRAINT "inventory_movement_amounts_check"
  CHECK ("quantity" > 0 AND "unit_cost" >= 0 AND "value" >= 0 AND "posting" > 0 AND "source_location_id" <> "destination_location_id");
ALTER TABLE "inventory_operationline" ADD CONSTRAINT "inventory_operationline_quantities_check"
  CHECK ("planned_quantity" >= 0 AND "done_quantity" >= 0 AND "done_quantity" <= "planned_quantity" AND ("input_unit_cost" IS NULL OR "input_unit_cost" >= 0));
ALTER TABLE "inventory_operation" ADD CONSTRAINT "inventory_operation_confirmation_check"
  CHECK (("state" = 'confirmed') = ("confirmed_at" IS NOT NULL));
