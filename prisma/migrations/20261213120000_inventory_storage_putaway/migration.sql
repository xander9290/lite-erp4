-- Additive migration. Existing receipts, stock and valuation are not rewritten.
BEGIN;
-- AlterTable
ALTER TABLE "inventory_operation" ADD COLUMN     "putaway_of_id" TEXT;

-- AlterTable
ALTER TABLE "inventory_operationline" ADD COLUMN     "putaway_destination_id" TEXT,
ADD COLUMN     "storage_rule_id" TEXT,
ADD COLUMN     "storage_rule_snapshot" TEXT;

-- CreateTable
CREATE TABLE "inventory_storagerule" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "company_id" TEXT NOT NULL,
    "warehouse_id" TEXT NOT NULL,
    "product_id" TEXT,
    "category_id" TEXT,
    "destination_location_id" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventory_storagerule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inventory_receivingallocation" (
    "id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "receipt_movement_id" TEXT NOT NULL,
    "outgoing_movement_id" TEXT NOT NULL,
    "quantity" DECIMAL(24,6) NOT NULL,
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventory_receivingallocation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "inventory_storagerule_company_id_idx" ON "inventory_storagerule"("company_id");

-- CreateIndex
CREATE INDEX "inventory_storagerule_warehouse_id_idx" ON "inventory_storagerule"("warehouse_id");

-- CreateIndex
CREATE INDEX "inventory_storagerule_product_id_idx" ON "inventory_storagerule"("product_id");

-- CreateIndex
CREATE INDEX "inventory_storagerule_category_id_idx" ON "inventory_storagerule"("category_id");

-- CreateIndex
CREATE INDEX "inventory_storagerule_destination_location_id_idx" ON "inventory_storagerule"("destination_location_id");

-- CreateIndex
CREATE INDEX "inventory_storagerule_create_by_idx" ON "inventory_storagerule"("create_by");

-- CreateIndex
CREATE INDEX "inventory_receivingallocation_company_id_idx" ON "inventory_receivingallocation"("company_id");

-- CreateIndex
CREATE INDEX "inventory_receivingallocation_receipt_movement_id_idx" ON "inventory_receivingallocation"("receipt_movement_id");

-- CreateIndex
CREATE INDEX "inventory_receivingallocation_outgoing_movement_id_idx" ON "inventory_receivingallocation"("outgoing_movement_id");

-- CreateIndex
CREATE INDEX "inventory_receivingallocation_create_by_idx" ON "inventory_receivingallocation"("create_by");

-- CreateIndex
CREATE UNIQUE INDEX "inventory_receivingallocation_receipt_movement_id_outgoing__key" ON "inventory_receivingallocation"("receipt_movement_id", "outgoing_movement_id");

-- CreateIndex
CREATE INDEX "inventory_operation_putaway_of_id_idx" ON "inventory_operation"("putaway_of_id");

-- CreateIndex
CREATE INDEX "inventory_operationline_putaway_destination_id_idx" ON "inventory_operationline"("putaway_destination_id");

-- CreateIndex
CREATE INDEX "inventory_operationline_storage_rule_id_idx" ON "inventory_operationline"("storage_rule_id");

-- AddForeignKey
ALTER TABLE "inventory_storagerule" ADD CONSTRAINT "inventory_storagerule_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "company_company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_storagerule" ADD CONSTRAINT "inventory_storagerule_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "inventory_warehouse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_storagerule" ADD CONSTRAINT "inventory_storagerule_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_storagerule" ADD CONSTRAINT "inventory_storagerule_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "product_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_storagerule" ADD CONSTRAINT "inventory_storagerule_destination_location_id_fkey" FOREIGN KEY ("destination_location_id") REFERENCES "inventory_location"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_storagerule" ADD CONSTRAINT "inventory_storagerule_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_receivingallocation" ADD CONSTRAINT "inventory_receivingallocation_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "company_company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_receivingallocation" ADD CONSTRAINT "inventory_receivingallocation_receipt_movement_id_fkey" FOREIGN KEY ("receipt_movement_id") REFERENCES "inventory_movement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_receivingallocation" ADD CONSTRAINT "inventory_receivingallocation_outgoing_movement_id_fkey" FOREIGN KEY ("outgoing_movement_id") REFERENCES "inventory_movement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_receivingallocation" ADD CONSTRAINT "inventory_receivingallocation_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_operation" ADD CONSTRAINT "inventory_operation_putaway_of_id_fkey" FOREIGN KEY ("putaway_of_id") REFERENCES "inventory_operation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_operationline" ADD CONSTRAINT "inventory_operationline_putaway_destination_id_fkey" FOREIGN KEY ("putaway_destination_id") REFERENCES "inventory_location"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_operationline" ADD CONSTRAINT "inventory_operationline_storage_rule_id_fkey" FOREIGN KEY ("storage_rule_id") REFERENCES "inventory_storagerule"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Storage consistency checks: also installed in disposable integration schemas.
ALTER TABLE inventory_storagerule ADD CONSTRAINT inventory_storagerule_selector_check CHECK ((product_id IS NOT NULL) <> (category_id IS NOT NULL));
CREATE UNIQUE INDEX inventory_storagerule_product_unique ON inventory_storagerule(warehouse_id,product_id) WHERE product_id IS NOT NULL;
CREATE UNIQUE INDEX inventory_storagerule_category_unique ON inventory_storagerule(warehouse_id,category_id) WHERE category_id IS NOT NULL;
ALTER TABLE inventory_receivingallocation ADD CONSTRAINT inventory_receivingallocation_positive_check CHECK (quantity > 0);

CREATE FUNCTION inventory_storage_rule_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE valid boolean;
BEGIN
 EXECUTE format('SELECT EXISTS(SELECT 1 FROM %I.inventory_location l JOIN %I.inventory_warehouse w ON w.id=l.warehouse_id WHERE l.id=$1 AND l.warehouse_id=$2 AND l.company_id=$3 AND w.company_id=$3 AND l.type::text=''internal'' AND (NOT $4 OR (l.active AND w.active)))',TG_TABLE_SCHEMA,TG_TABLE_SCHEMA)
 INTO valid USING NEW.destination_location_id,NEW.warehouse_id,NEW.company_id,NEW.active;
 IF NOT valid THEN RAISE EXCEPTION 'La regla requiere una ubicación interna del mismo almacén y sucursal'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER inventory_storage_rule_guard BEFORE INSERT OR UPDATE ON inventory_storagerule FOR EACH ROW EXECUTE FUNCTION inventory_storage_rule_guard();

CREATE FUNCTION inventory_receiving_allocation_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE receipt record; outgoing record; used numeric; valid boolean;
BEGIN
 EXECUTE format('SELECT * FROM %I.inventory_movement WHERE id=$1 FOR UPDATE',TG_TABLE_SCHEMA) INTO receipt USING NEW.receipt_movement_id;
 EXECUTE format('SELECT * FROM %I.inventory_movement WHERE id=$1 FOR UPDATE',TG_TABLE_SCHEMA) INTO outgoing USING NEW.outgoing_movement_id;
 IF receipt.id IS NULL OR outgoing.id IS NULL OR receipt.product_id<>outgoing.product_id OR receipt.uom_id<>outgoing.uom_id OR receipt.company_id<>NEW.company_id OR outgoing.company_id<>NEW.company_id OR receipt.destination_location_id IS DISTINCT FROM outgoing.source_location_id OR receipt.posting>=outgoing.posting THEN
  RAISE EXCEPTION 'La aplicación requiere entrada previa del mismo producto, unidad, sucursal y Recepción';
 END IF;
 EXECUTE format('SELECT EXISTS(SELECT 1 FROM %I.inventory_location WHERE id=$1 AND type::text=''receiving'')',TG_TABLE_SCHEMA) INTO valid USING receipt.destination_location_id;
 IF NOT valid THEN RAISE EXCEPTION 'La aplicación sólo corresponde a Recepción'; END IF;
 EXECUTE format('SELECT COALESCE(sum(quantity),0) FROM %I.inventory_receivingallocation WHERE receipt_movement_id=$1 AND id<>$2',TG_TABLE_SCHEMA) INTO used USING receipt.id,NEW.id;
 IF used+NEW.quantity>receipt.quantity THEN RAISE EXCEPTION 'La aplicación excede lo recibido'; END IF;
 EXECUTE format('SELECT COALESCE(sum(quantity),0) FROM %I.inventory_receivingallocation WHERE outgoing_movement_id=$1 AND id<>$2',TG_TABLE_SCHEMA) INTO used USING outgoing.id,NEW.id;
 IF used+NEW.quantity>outgoing.quantity THEN RAISE EXCEPTION 'La aplicación excede la salida'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER inventory_receiving_allocation_guard BEFORE INSERT OR UPDATE ON inventory_receivingallocation FOR EACH ROW EXECUTE FUNCTION inventory_receiving_allocation_guard();
COMMIT;
