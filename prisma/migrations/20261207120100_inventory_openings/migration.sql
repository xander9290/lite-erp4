BEGIN;

ALTER TABLE "inventory_operation" ADD COLUMN "opening_reason" VARCHAR(500);
ALTER TABLE "inventory_movement" ALTER COLUMN "source_location_id" DROP NOT NULL;

-- Opening consistency checks (also exercised in the disposable integration schema).
ALTER TABLE "inventory_movement" ADD CONSTRAINT "inventory_movement_opening_source_check"
  CHECK (("type" = 'opening' AND "source_location_id" IS NULL)
    OR ("type" <> 'opening' AND "source_location_id" IS NOT NULL));

-- One confirmed opening per product/location, including concurrent confirmations.
CREATE UNIQUE INDEX "inventory_movement_opening_product_location_key"
  ON "inventory_movement" ("product_id", "destination_location_id") WHERE "type" = 'opening';

ALTER TABLE "inventory_operation" ADD CONSTRAINT "inventory_operation_opening_check"
  CHECK ("type" <> 'opening' OR (
    "source_location_id" IS NULL AND "backorder_of_id" IS NULL AND "state" <> 'scheduled'
    AND ("state" <> 'confirmed' OR ("destination_location_id" IS NOT NULL
      AND "document_date" IS NOT NULL AND "opening_reason" IS NOT NULL
      AND length(btrim("opening_reason")) > 0))
  ));

COMMIT;
