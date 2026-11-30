-- CreateEnum
CREATE TYPE "inventory_location_type" AS ENUM ('internal', 'supplier', 'customer', 'adjustment');

-- CreateTable
CREATE TABLE "inventory_location" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "type" "inventory_location_type" NOT NULL DEFAULT 'internal',
    "warehouse_id" TEXT,
    "company_id" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventory_location_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "inventory_location_warehouse_id_idx" ON "inventory_location"("warehouse_id");

-- CreateIndex
CREATE INDEX "inventory_location_company_id_idx" ON "inventory_location"("company_id");

-- CreateIndex
CREATE INDEX "inventory_location_create_by_idx" ON "inventory_location"("create_by");

-- AddForeignKey
ALTER TABLE "inventory_location" ADD CONSTRAINT "inventory_location_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "inventory_warehouse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_location" ADD CONSTRAINT "inventory_location_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "company_company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_location" ADD CONSTRAINT "inventory_location_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
