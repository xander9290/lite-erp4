-- CreateEnum
CREATE TYPE "inventory_operationtype_type" AS ENUM ('receipt', 'delivery', 'transfer');

-- CreateEnum
CREATE TYPE "inventory_operationtype_backorder_policy" AS ENUM ('ask', 'always', 'never');

-- CreateTable
CREATE TABLE "inventory_operationtype" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "code" VARCHAR(12) NOT NULL,
    "warehouse_id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "type" "inventory_operationtype_type" NOT NULL,
    "backorder_policy" "inventory_operationtype_backorder_policy" NOT NULL DEFAULT 'ask',
    "source_location_id" TEXT,
    "destination_location_id" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventory_operationtype_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "inventory_operationtype_warehouse_id_idx" ON "inventory_operationtype"("warehouse_id");

-- CreateIndex
CREATE INDEX "inventory_operationtype_company_id_idx" ON "inventory_operationtype"("company_id");

-- CreateIndex
CREATE INDEX "inventory_operationtype_source_location_id_idx" ON "inventory_operationtype"("source_location_id");

-- CreateIndex
CREATE INDEX "inventory_operationtype_destination_location_id_idx" ON "inventory_operationtype"("destination_location_id");

-- CreateIndex
CREATE INDEX "inventory_operationtype_create_by_idx" ON "inventory_operationtype"("create_by");

-- CreateIndex
CREATE UNIQUE INDEX "inventory_operationtype_warehouse_id_code_key" ON "inventory_operationtype"("warehouse_id", "code");

-- AddForeignKey
ALTER TABLE "inventory_operationtype" ADD CONSTRAINT "inventory_operationtype_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "inventory_warehouse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_operationtype" ADD CONSTRAINT "inventory_operationtype_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "company_company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_operationtype" ADD CONSTRAINT "inventory_operationtype_source_location_id_fkey" FOREIGN KEY ("source_location_id") REFERENCES "inventory_location"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_operationtype" ADD CONSTRAINT "inventory_operationtype_destination_location_id_fkey" FOREIGN KEY ("destination_location_id") REFERENCES "inventory_location"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_operationtype" ADD CONSTRAINT "inventory_operationtype_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
