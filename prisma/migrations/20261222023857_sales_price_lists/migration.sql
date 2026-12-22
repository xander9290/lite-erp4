-- Listas de precios, cantidad mínima y lista del cliente. Agrega tablas y columnas; no borra ni cambia importes.
BEGIN;
-- AlterTable
ALTER TABLE "sales_saleprice" ADD COLUMN     "min_quantity" DECIMAL(24,6) NOT NULL DEFAULT 1.000000,
ADD COLUMN     "pricelist_id" TEXT;

-- CreateTable
CREATE TABLE "sales_pricelist" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sales_pricelist_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_directory_partner" (
    "id" TEXT NOT NULL,
    "record_id" TEXT NOT NULL,
    "sale_price_list_id" TEXT,
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sales_directory_partner_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "sales_pricelist_name_key" ON "sales_pricelist"("name");

-- CreateIndex
CREATE INDEX "sales_pricelist_create_by_idx" ON "sales_pricelist"("create_by");

-- CreateIndex
CREATE UNIQUE INDEX "sales_directory_partner_record_id_key" ON "sales_directory_partner"("record_id");

-- CreateIndex
CREATE INDEX "sales_directory_partner_sale_price_list_id_idx" ON "sales_directory_partner"("sale_price_list_id");

-- CreateIndex
CREATE INDEX "sales_directory_partner_create_by_idx" ON "sales_directory_partner"("create_by");

-- CreateIndex
CREATE INDEX "sales_saleprice_pricelist_id_idx" ON "sales_saleprice"("pricelist_id");

-- AddForeignKey
ALTER TABLE "sales_pricelist" ADD CONSTRAINT "sales_pricelist_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_saleprice" ADD CONSTRAINT "sales_saleprice_pricelist_id_fkey" FOREIGN KEY ("pricelist_id") REFERENCES "sales_pricelist"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_directory_partner" ADD CONSTRAINT "sales_directory_partner_record_id_fkey" FOREIGN KEY ("record_id") REFERENCES "directory_partner"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_directory_partner" ADD CONSTRAINT "sales_directory_partner_sale_price_list_id_fkey" FOREIGN KEY ("sale_price_list_id") REFERENCES "sales_pricelist"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_directory_partner" ADD CONSTRAINT "sales_directory_partner_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- «Público» existe siempre y queda como predeterminada.
INSERT INTO "sales_pricelist" ("id", "name", "is_default") VALUES ('pl' || md5(random()::text || clock_timestamp()::text), 'Público', true);

-- Una lista por cada nombre ya capturado, sin distinguir mayúsculas.
INSERT INTO "sales_pricelist" ("id", "name")
SELECT 'pl' || md5(random()::text || clock_timestamp()::text || lower(p."name")), min(p."name")
FROM "sales_saleprice" AS p
WHERE lower(p."name") <> lower('Público')
GROUP BY lower(p."name");

-- Los precios conservan su importe y aplican desde 1 unidad.
UPDATE "sales_saleprice" AS p SET "pricelist_id" = l."id"
FROM "sales_pricelist" AS l
WHERE lower(l."name") = lower(p."name");

-- El precio ahora es siempre por unidad: los de un empaque se conservan, inactivos.
UPDATE "sales_saleprice" SET "active" = false WHERE "packaging_id" IS NOT NULL;

COMMIT;
