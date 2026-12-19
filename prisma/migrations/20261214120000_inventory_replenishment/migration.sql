BEGIN;

-- CreateEnum
CREATE TYPE "inventory_replenishmentrule_supply_method" AS ENUM ('purchase', 'transfer');

-- CreateTable
CREATE TABLE "inventory_replenishmentrule" (
    "id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "warehouse_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "minimum_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
    "maximum_quantity" DECIMAL(24,6) NOT NULL,
    "supply_method" "inventory_replenishmentrule_supply_method" NOT NULL DEFAULT 'purchase',
    "source_warehouse_id" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventory_replenishmentrule_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "inventory_replenishmentrule_company_id_idx" ON "inventory_replenishmentrule"("company_id");

-- CreateIndex
CREATE INDEX "inventory_replenishmentrule_warehouse_id_idx" ON "inventory_replenishmentrule"("warehouse_id");

-- CreateIndex
CREATE INDEX "inventory_replenishmentrule_product_id_idx" ON "inventory_replenishmentrule"("product_id");

-- CreateIndex
CREATE INDEX "inventory_replenishmentrule_source_warehouse_id_idx" ON "inventory_replenishmentrule"("source_warehouse_id");

-- CreateIndex
CREATE INDEX "inventory_replenishmentrule_create_by_idx" ON "inventory_replenishmentrule"("create_by");

-- CreateIndex
CREATE UNIQUE INDEX "inventory_replenishmentrule_warehouse_id_product_id_key" ON "inventory_replenishmentrule"("warehouse_id", "product_id");

-- AddForeignKey
ALTER TABLE "inventory_replenishmentrule" ADD CONSTRAINT "inventory_replenishmentrule_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "company_company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_replenishmentrule" ADD CONSTRAINT "inventory_replenishmentrule_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "inventory_warehouse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_replenishmentrule" ADD CONSTRAINT "inventory_replenishmentrule_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_replenishmentrule" ADD CONSTRAINT "inventory_replenishmentrule_source_warehouse_id_fkey" FOREIGN KEY ("source_warehouse_id") REFERENCES "inventory_warehouse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_replenishmentrule" ADD CONSTRAINT "inventory_replenishmentrule_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Replenishment consistency checks:
ALTER TABLE inventory_replenishmentrule ADD CONSTRAINT inventory_replenishment_limits CHECK (minimum_quantity >= 0 AND maximum_quantity > minimum_quantity);
ALTER TABLE inventory_replenishmentrule ADD CONSTRAINT inventory_replenishment_supply CHECK (
  (supply_method = 'purchase' AND source_warehouse_id IS NULL) OR
  (supply_method = 'transfer' AND source_warehouse_id IS NOT NULL AND source_warehouse_id <> warehouse_id)
);
CREATE FUNCTION inventory_replenishment_scope() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE valid boolean;
BEGIN
  EXECUTE format('SELECT EXISTS (SELECT 1 FROM %I.inventory_warehouse WHERE id = $1 AND company_id = $2)', TG_TABLE_SCHEMA)
    INTO valid USING NEW.warehouse_id, NEW.company_id;
  IF valid AND NEW.source_warehouse_id IS NOT NULL THEN
    EXECUTE format('SELECT EXISTS (SELECT 1 FROM %I.inventory_warehouse WHERE id = $1 AND company_id = $2)', TG_TABLE_SCHEMA)
      INTO valid USING NEW.source_warehouse_id, NEW.company_id;
  END IF;
  IF NOT valid THEN RAISE EXCEPTION 'Replenishment warehouses must belong to the rule company'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER inventory_replenishment_scope_guard BEFORE INSERT OR UPDATE ON inventory_replenishmentrule FOR EACH ROW EXECUTE FUNCTION inventory_replenishment_scope();

COMMIT;
