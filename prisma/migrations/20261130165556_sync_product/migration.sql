-- CreateEnum
CREATE TYPE "product_product_type" AS ENUM ('goods', 'service');

-- CreateTable
CREATE TABLE "product_product" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "image" VARCHAR(2048),
    "sku" VARCHAR(40) NOT NULL,
    "type" "product_product_type" NOT NULL DEFAULT 'goods',
    "uom_id" TEXT NOT NULL,
    "category_id" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_product_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "product_product_sku_key" ON "product_product"("sku");

-- CreateIndex
CREATE INDEX "product_product_uom_id_idx" ON "product_product"("uom_id");

-- CreateIndex
CREATE INDEX "product_product_category_id_idx" ON "product_product"("category_id");

-- CreateIndex
CREATE INDEX "product_product_create_by_idx" ON "product_product"("create_by");

-- AddForeignKey
ALTER TABLE "product_product" ADD CONSTRAINT "product_product_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "product_uom"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_product" ADD CONSTRAINT "product_product_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "product_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_product" ADD CONSTRAINT "product_product_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
