-- No locations are created and no existing balances, plans or history are rewritten.
BEGIN;
CREATE UNIQUE INDEX "inventory_location_one_receiving_per_warehouse"
  ON "inventory_location" ("warehouse_id") WHERE "type" = 'receiving';
ALTER TABLE "inventory_location" ADD CONSTRAINT "inventory_location_receiving_warehouse_check"
  CHECK ("type" <> 'receiving' OR "warehouse_id" IS NOT NULL);
COMMIT;
