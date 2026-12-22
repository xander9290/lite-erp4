-- Precios de venta con nombre y predeterminado; agente y quien atiende en los pedidos.
-- Agrega columnas; sólo completa los registros existentes, sin borrar ni cambiar importes.
BEGIN;
-- AlterTable
ALTER TABLE "sales_order" ADD COLUMN     "attended_by_id" TEXT,
ADD COLUMN     "sales_agent_id" TEXT;

-- AlterTable
ALTER TABLE "sales_saleprice" ADD COLUMN     "is_default" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "name" VARCHAR(60) NOT NULL DEFAULT 'Público';

-- CreateIndex
CREATE INDEX "sales_order_sales_agent_id_idx" ON "sales_order"("sales_agent_id");

-- CreateIndex
CREATE INDEX "sales_order_attended_by_id_idx" ON "sales_order"("attended_by_id");

-- AddForeignKey
ALTER TABLE "sales_order" ADD CONSTRAINT "sales_order_sales_agent_id_fkey" FOREIGN KEY ("sales_agent_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_order" ADD CONSTRAINT "sales_order_attended_by_id_fkey" FOREIGN KEY ("attended_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Los precios ya capturados se llaman «Público» por el valor inicial; había uno por producto y empaque.
UPDATE "sales_saleprice" SET "is_default" = true WHERE "active";

-- Atendió quien creó el pedido. El agente sólo se copia a lo que sigue en negociación.
UPDATE "sales_order" SET "attended_by_id" = "create_by";
UPDATE "sales_order" AS o SET "sales_agent_id" = p."sale_user_id"
FROM "directory_partner" AS p
WHERE p."id" = o."customer_id" AND o."state" IN ('draft', 'submitted');

COMMIT;
