-- lite-erp: reviewed force migration
BEGIN;
SET LOCAL lock_timeout = '10s';
LOCK TABLE "inventory_warehouse" IN SHARE ROW EXCLUSIVE MODE;
DO $lite_erp_force$
BEGIN
  IF EXISTS (SELECT 1 FROM "inventory_warehouse" WHERE char_length("name") > 120 LIMIT 1) THEN RAISE EXCEPTION USING MESSAGE = 'InventoryWarehouse.name: existen valores mayores de 120 caracteres. Corrígelos antes de sincronizar; no se truncarán.'; END IF;
  IF EXISTS (SELECT 1 FROM "inventory_warehouse" WHERE "name" IS NULL LIMIT 1) THEN RAISE EXCEPTION USING MESSAGE = 'InventoryWarehouse.name: existen valores nulos. Complétalos antes de hacerlo obligatorio.'; END IF;
  IF EXISTS (SELECT 1 FROM "inventory_warehouse" WHERE char_length("code") > 6 LIMIT 1) THEN RAISE EXCEPTION USING MESSAGE = 'InventoryWarehouse.code: existen valores mayores de 6 caracteres. Corrígelos antes de sincronizar; no se truncarán.'; END IF;
  IF EXISTS (SELECT 1 FROM "inventory_warehouse" WHERE "code" IS NULL LIMIT 1) THEN RAISE EXCEPTION USING MESSAGE = 'InventoryWarehouse.code: existen valores nulos. Complétalos antes de hacerlo obligatorio.'; END IF;
  IF EXISTS (SELECT 1 FROM "inventory_warehouse" WHERE "company_id" IS NULL LIMIT 1) THEN RAISE EXCEPTION USING MESSAGE = 'InventoryWarehouse.companyId: existen valores nulos. Complétalos antes de hacerlo obligatorio.'; END IF;
  IF EXISTS (SELECT 1 FROM "inventory_warehouse" WHERE "company_id" IS NOT NULL AND "code" IS NOT NULL GROUP BY "company_id", "code" HAVING count(*) > 1 LIMIT 1) THEN RAISE EXCEPTION USING MESSAGE = 'InventoryWarehouse (companyId, code): existen combinaciones duplicadas. Corrígelas antes de añadir uniqueTogether.'; END IF;
END;
$lite_erp_force$;
-- Review only. Not an applied migration.
-- AlterTable
ALTER TABLE "inventory_warehouse" ALTER COLUMN "company_id" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "inventory_warehouse_company_id_code_key" ON "inventory_warehouse"("company_id", "code");
COMMIT;
