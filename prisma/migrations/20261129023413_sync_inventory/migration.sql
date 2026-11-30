-- CreateEnum
CREATE TYPE "inventory_warehouse_type" AS ENUM ('purchase', 'sales', 'adjustment', 'outgoing', 'incomig');

-- AlterTable
ALTER TABLE "inventory_warehouse" ADD COLUMN     "type" "inventory_warehouse_type" NOT NULL DEFAULT 'sales';
