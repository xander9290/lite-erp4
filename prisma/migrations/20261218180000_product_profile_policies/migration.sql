BEGIN;

-- Ficha y políticas comerciales del producto. Sólo agrega columnas: los productos
-- existentes quedan comprables y vendibles; los demás datos, vacíos.
-- AlterTable
ALTER TABLE "product_product" ADD COLUMN     "barcode" VARCHAR(64),
ADD COLUMN     "brand" VARCHAR(80),
ADD COLUMN     "can_purchase" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "can_sell" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "description" VARCHAR(2000),
ADD COLUMN     "manufacturer_reference" VARCHAR(80),
ADD COLUMN     "purchase_notes" VARCHAR(1000),
ADD COLUMN     "sale_notes" VARCHAR(1000);

-- CreateIndex
CREATE UNIQUE INDEX "product_product_barcode_key" ON "product_product"("barcode");

COMMIT;
