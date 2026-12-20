BEGIN;

-- Condiciones dentro del propio contacto: columnas y tabla nuevas. No borra datos.
-- CreateEnum
CREATE TYPE "directory_partnerpayment_profile" AS ENUM ('supplier', 'customer');

-- AlterTable
ALTER TABLE "directory_partner" ADD COLUMN     "credit_suspended" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "customer_credit_days" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "customer_credit_limit" DECIMAL(18,2),
ADD COLUMN     "customer_discount" DECIMAL(5,2) NOT NULL DEFAULT 0.00,
ADD COLUMN     "lead_days" INTEGER,
ADD COLUMN     "minimum_order" DECIMAL(18,2) NOT NULL DEFAULT 0.00,
ADD COLUMN     "supplier_credit_days" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "supplier_credit_limit" DECIMAL(18,2),
ADD COLUMN     "supplier_discount" DECIMAL(5,2) NOT NULL DEFAULT 0.00,
ADD COLUMN     "suspend_reason" VARCHAR(300);

-- CreateTable
CREATE TABLE "directory_partnerpayment" (
    "id" TEXT NOT NULL,
    "partner_id" TEXT NOT NULL,
    "profile" "directory_partnerpayment_profile" NOT NULL DEFAULT 'supplier',
    "name" VARCHAR(120) NOT NULL,
    "days" INTEGER NOT NULL DEFAULT 0,
    "discount" DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    "notes" VARCHAR(200),
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "directory_partnerpayment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "directory_partnerpayment_partner_id_idx" ON "directory_partnerpayment"("partner_id");

-- CreateIndex
CREATE INDEX "directory_partnerpayment_create_by_idx" ON "directory_partnerpayment"("create_by");

-- AddForeignKey
ALTER TABLE "directory_partnerpayment" ADD CONSTRAINT "directory_partnerpayment_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "directory_partner"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "directory_partnerpayment" ADD CONSTRAINT "directory_partnerpayment_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Copia lo ya capturado en condiciones comerciales; la tabla anterior se conserva sin cambios.
UPDATE "directory_partner" AS partner SET
    "supplier_credit_days" = term."credit_days",
    "supplier_credit_limit" = term."credit_limit",
    "supplier_discount" = term."discount",
    "minimum_order" = term."minimum_order",
    "lead_days" = term."lead_days"
FROM "directory_commercialterm" AS term
WHERE term."partner_id" = partner."id" AND term."profile" = 'supplier';

UPDATE "directory_partner" AS partner SET
    "customer_credit_days" = term."credit_days",
    "customer_credit_limit" = term."credit_limit",
    "customer_discount" = term."discount",
    "credit_suspended" = term."credit_suspended",
    "suspend_reason" = term."suspend_reason"
FROM "directory_commercialterm" AS term
WHERE term."partner_id" = partner."id" AND term."profile" = 'customer';

INSERT INTO "directory_partnerpayment" ("id", "partner_id", "profile", "name", "days", "discount", "notes", "create_by", "created_at")
SELECT line."id", term."partner_id", term."profile"::text::"directory_partnerpayment_profile", line."name", line."days", line."discount", line."notes", line."create_by", line."created_at"
FROM "directory_commercialtermline" AS line
JOIN "directory_commercialterm" AS term ON term."id" = line."term_id";

COMMIT;
