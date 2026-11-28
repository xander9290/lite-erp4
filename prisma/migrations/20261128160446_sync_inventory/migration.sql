-- CreateTable
CREATE TABLE "inventory_warehouse" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "code" VARCHAR(6) NOT NULL,
    "company_id" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventory_warehouse_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "inventory_warehouse_company_id_idx" ON "inventory_warehouse"("company_id");

-- CreateIndex
CREATE INDEX "inventory_warehouse_create_by_idx" ON "inventory_warehouse"("create_by");

-- AddForeignKey
ALTER TABLE "inventory_warehouse" ADD CONSTRAINT "inventory_warehouse_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "company_company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_warehouse" ADD CONSTRAINT "inventory_warehouse_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
