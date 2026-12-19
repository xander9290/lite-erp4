BEGIN;

-- Impuestos y claves SAT: tablas nuevas y columnas opcionales, sin modificar datos existentes.
-- CreateEnum
CREATE TYPE "product_tax_kind" AS ENUM ('iva', 'ieps', 'isr', 'other');

-- CreateEnum
CREATE TYPE "product_tax_nature" AS ENUM ('transfer', 'withholding');

-- CreateEnum
CREATE TYPE "product_tax_scope" AS ENUM ('both', 'purchase', 'sale');

-- CreateEnum
CREATE TYPE "product_tax_factor" AS ENUM ('rate', 'fixed', 'exempt');

-- AlterTable
ALTER TABLE "product_uom" ADD COLUMN     "sat_code" VARCHAR(3);

-- AlterTable
ALTER TABLE "product_product" ADD COLUMN     "sat_code" VARCHAR(8);

-- CreateTable
CREATE TABLE "product_tax" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "kind" "product_tax_kind" NOT NULL DEFAULT 'iva',
    "nature" "product_tax_nature" NOT NULL DEFAULT 'transfer',
    "scope" "product_tax_scope" NOT NULL DEFAULT 'both',
    "factor" "product_tax_factor" NOT NULL DEFAULT 'rate',
    "amount" DECIMAL(14,6) NOT NULL DEFAULT 0.000000,
    "recoverable" BOOLEAN NOT NULL DEFAULT true,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_tax_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_product_purchase_tax_ids_rel" (
    "source_id" TEXT NOT NULL,
    "target_id" TEXT NOT NULL,

    CONSTRAINT "product_product_purchase_tax_ids_rel_pkey" PRIMARY KEY ("source_id","target_id")
);

-- CreateTable
CREATE TABLE "product_product_sale_tax_ids_rel" (
    "source_id" TEXT NOT NULL,
    "target_id" TEXT NOT NULL,

    CONSTRAINT "product_product_sale_tax_ids_rel_pkey" PRIMARY KEY ("source_id","target_id")
);

-- CreateIndex
CREATE INDEX "product_tax_create_by_idx" ON "product_tax"("create_by");

-- CreateIndex
CREATE INDEX "product_product_purchase_tax_ids_rel_target_id_idx" ON "product_product_purchase_tax_ids_rel"("target_id");

-- CreateIndex
CREATE INDEX "product_product_sale_tax_ids_rel_target_id_idx" ON "product_product_sale_tax_ids_rel"("target_id");

-- AddForeignKey
ALTER TABLE "product_tax" ADD CONSTRAINT "product_tax_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_product_purchase_tax_ids_rel" ADD CONSTRAINT "product_product_purchase_tax_ids_rel_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "product_product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_product_purchase_tax_ids_rel" ADD CONSTRAINT "product_product_purchase_tax_ids_rel_target_id_fkey" FOREIGN KEY ("target_id") REFERENCES "product_tax"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_product_sale_tax_ids_rel" ADD CONSTRAINT "product_product_sale_tax_ids_rel_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "product_product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_product_sale_tax_ids_rel" ADD CONSTRAINT "product_product_sale_tax_ids_rel_target_id_fkey" FOREIGN KEY ("target_id") REFERENCES "product_tax"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

COMMIT;
