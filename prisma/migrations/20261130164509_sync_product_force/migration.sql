-- lite-erp: reviewed force migration
BEGIN;
SET LOCAL lock_timeout = '10s';
LOCK TABLE "product_category" IN SHARE ROW EXCLUSIVE MODE;
LOCK TABLE "product_uom" IN SHARE ROW EXCLUSIVE MODE;
DO $lite_erp_force$
BEGIN
  IF EXISTS (SELECT 1 FROM "product_uom" WHERE char_length("name") > 120 LIMIT 1) THEN RAISE EXCEPTION USING MESSAGE = 'ProductUom.name: existen valores mayores de 120 caracteres. Corrígelos antes de sincronizar; no se truncarán.'; END IF;
  IF EXISTS (SELECT 1 FROM "product_uom" WHERE "name" IS NULL LIMIT 1) THEN RAISE EXCEPTION USING MESSAGE = 'ProductUom.name: existen valores nulos. Complétalos antes de hacerlo obligatorio.'; END IF;
  IF EXISTS (SELECT 1 FROM "product_uom" WHERE char_length("code") > 10 LIMIT 1) THEN RAISE EXCEPTION USING MESSAGE = 'ProductUom.code: existen valores mayores de 10 caracteres. Corrígelos antes de sincronizar; no se truncarán.'; END IF;
  IF EXISTS (SELECT 1 FROM "product_uom" WHERE "code" IS NOT NULL GROUP BY "code" HAVING count(*) > 1 LIMIT 1) THEN RAISE EXCEPTION USING MESSAGE = 'ProductUom.code: existen valores duplicados. Corrígelos antes de añadir unique.'; END IF;
  IF EXISTS (SELECT 1 FROM "product_uom" WHERE "code" IS NULL LIMIT 1) THEN RAISE EXCEPTION USING MESSAGE = 'ProductUom.code: existen valores nulos. Complétalos antes de hacerlo obligatorio.'; END IF;
  IF EXISTS (SELECT 1 FROM "product_uom" WHERE char_length("symbol") > 10 LIMIT 1) THEN RAISE EXCEPTION USING MESSAGE = 'ProductUom.symbol: existen valores mayores de 10 caracteres. Corrígelos antes de sincronizar; no se truncarán.'; END IF;
  IF EXISTS (SELECT 1 FROM "product_category" WHERE char_length("name") > 120 LIMIT 1) THEN RAISE EXCEPTION USING MESSAGE = 'ProductCategory.name: existen valores mayores de 120 caracteres. Corrígelos antes de sincronizar; no se truncarán.'; END IF;
  IF EXISTS (SELECT 1 FROM "product_category" WHERE "name" IS NULL LIMIT 1) THEN RAISE EXCEPTION USING MESSAGE = 'ProductCategory.name: existen valores nulos. Complétalos antes de hacerlo obligatorio.'; END IF;
END;
$lite_erp_force$;
-- Review only. Not an applied migration.
-- AlterTable
ALTER TABLE "product_uom" ALTER COLUMN "symbol" DROP NOT NULL;
COMMIT;
