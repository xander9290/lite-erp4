BEGIN;

ALTER TABLE "inventory_operation"
  ADD COLUMN "count_reason" VARCHAR(500),
  ADD COLUMN "count_started_at" TIMESTAMPTZ(3);
ALTER TABLE "inventory_operationline"
  ADD COLUMN "base_quantity" DECIMAL(24,6),
  ADD COLUMN "base_stock_version" INTEGER,
  ADD COLUMN "counted_quantity" DECIMAL(24,6);
ALTER TABLE "inventory_stock" ADD COLUMN "physical_version" INTEGER NOT NULL DEFAULT 0;

-- Count consistency checks: snapshots and an explicit zero are distinct from an uncounted row.
ALTER TABLE "inventory_stock" ADD CONSTRAINT "inventory_stock_physical_version_check"
  CHECK ("physical_version" >= 0);
ALTER TABLE "inventory_operationline" ADD CONSTRAINT "inventory_operationline_count_check"
  CHECK (("base_quantity" IS NULL) = ("base_stock_version" IS NULL)
    AND ("base_quantity" IS NULL OR "base_quantity" >= 0)
    AND ("base_stock_version" IS NULL OR "base_stock_version" >= 0)
    AND ("counted_quantity" IS NULL OR ("counted_quantity" >= 0 AND "base_quantity" IS NOT NULL)));
ALTER TABLE "inventory_operation" ADD CONSTRAINT "inventory_operation_count_check"
  CHECK (
    ("type" = 'count' AND "state" <> 'scheduled' AND "backorder_of_id" IS NULL
      AND ("state" NOT IN ('counting', 'confirmed') OR
        ("count_started_at" IS NOT NULL AND "source_location_id" IS NOT NULL AND "destination_location_id" IS NOT NULL))
      AND ("state" <> 'confirmed' OR
        ("document_date" IS NOT NULL AND "count_reason" IS NOT NULL AND length(btrim("count_reason")) > 0)))
    OR ("type" <> 'count' AND "state" <> 'counting' AND "count_started_at" IS NULL)
  );

COMMIT;
