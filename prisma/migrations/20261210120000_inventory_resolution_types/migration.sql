-- Prepared for review; do not apply to the ERP database without approval.
BEGIN;
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "inventory_operation_type" ADD VALUE 'loss';
ALTER TYPE "inventory_operation_type" ADD VALUE 'recovery';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "inventory_operation_transfer_stage" ADD VALUE 'return';
ALTER TYPE "inventory_operation_transfer_stage" ADD VALUE 'loss';
ALTER TYPE "inventory_operation_transfer_stage" ADD VALUE 'recovery';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "inventory_movement_type" ADD VALUE 'loss';
ALTER TYPE "inventory_movement_type" ADD VALUE 'recovery';

COMMIT;
