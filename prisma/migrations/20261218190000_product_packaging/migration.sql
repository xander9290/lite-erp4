BEGIN;

-- Empaques por producto: tabla nueva, sin modificar datos existentes.
-- CreateTable
CREATE TABLE "product_packaging" (
    "id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "quantity" DECIMAL(24,6) NOT NULL,
    "barcode" VARCHAR(64),
    "active" BOOLEAN NOT NULL DEFAULT true,
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_packaging_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "product_packaging_barcode_key" ON "product_packaging"("barcode");

-- CreateIndex
CREATE INDEX "product_packaging_product_id_idx" ON "product_packaging"("product_id");

-- CreateIndex
CREATE INDEX "product_packaging_create_by_idx" ON "product_packaging"("create_by");

-- AddForeignKey
ALTER TABLE "product_packaging" ADD CONSTRAINT "product_packaging_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_packaging" ADD CONSTRAINT "product_packaging_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

COMMIT;
