-- Prepared for separate review/approval. No existing defaults or balances are changed.
BEGIN;
ALTER TABLE "inventory_warehouse" ADD COLUMN "transfer_receipt_type_id" TEXT;
CREATE INDEX "inventory_warehouse_transfer_receipt_type_id_idx" ON "inventory_warehouse"("transfer_receipt_type_id");
ALTER TABLE "inventory_warehouse" ADD CONSTRAINT "inventory_warehouse_transfer_receipt_type_id_fkey"
  FOREIGN KEY ("transfer_receipt_type_id") REFERENCES "inventory_operationtype"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
COMMIT;
