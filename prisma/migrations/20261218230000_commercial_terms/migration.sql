BEGIN;

-- Condiciones comerciales por contacto y matriz: tabla y columnas nuevas, sin modificar datos existentes.
-- CreateEnum
CREATE TYPE "directory_commercialterm_profile" AS ENUM ('customer', 'supplier');

-- CreateEnum
CREATE TYPE "directory_commercialterm_mode" AS ENUM ('cash', 'credit');

-- CreateTable
CREATE TABLE "directory_commercialterm" (
    "id" TEXT NOT NULL,
    "matrix_id" TEXT NOT NULL DEFAULT 'pending',
    "partner_id" TEXT NOT NULL,
    "profile" "directory_commercialterm_profile" NOT NULL,
    "mode" "directory_commercialterm_mode" NOT NULL DEFAULT 'cash',
    "credit_days" INTEGER NOT NULL DEFAULT 0,
    "credit_limit" DECIMAL(18,2),
    "discount" DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    "early_discount" DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    "early_days" INTEGER NOT NULL DEFAULT 0,
    "credit_suspended" BOOLEAN NOT NULL DEFAULT false,
    "suspend_reason" VARCHAR(300),
    "minimum_order" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    "lead_days" INTEGER,
    "notes" VARCHAR(1000),
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "directory_commercialterm_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "directory_commercialterm_partner_id_idx" ON "directory_commercialterm"("partner_id");

-- CreateIndex
CREATE INDEX "directory_commercialterm_create_by_idx" ON "directory_commercialterm"("create_by");

-- CreateIndex
CREATE UNIQUE INDEX "directory_commercialterm_matrix_id_partner_id_profile_key" ON "directory_commercialterm"("matrix_id", "partner_id", "profile");

-- AddForeignKey
ALTER TABLE "directory_commercialterm" ADD CONSTRAINT "directory_commercialterm_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "directory_partner"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "directory_commercialterm" ADD CONSTRAINT "directory_commercialterm_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AlterTable
ALTER TABLE "purchase_order" ADD COLUMN     "early_days" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "early_discount" DECIMAL(5,2) NOT NULL DEFAULT 0.00,
ADD COLUMN     "minimum_order" DECIMAL(18,2) NOT NULL DEFAULT 0.00;

COMMIT;
