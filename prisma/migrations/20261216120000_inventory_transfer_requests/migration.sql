BEGIN;

-- CreateEnum
CREATE TYPE "inventory_transferrequest_state" AS ENUM ('draft', 'requested', 'approved', 'attending', 'completed', 'rejected', 'cancelled');

-- AlterTable
ALTER TABLE "inventory_branchtransfer" ADD COLUMN     "request_id" TEXT;

-- CreateTable
CREATE TABLE "inventory_transferrequest" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "state" "inventory_transferrequest_state" NOT NULL DEFAULT 'draft',
    "company_id" TEXT NOT NULL DEFAULT 'pending',
    "supplier_company_id" TEXT NOT NULL,
    "matrix_id" TEXT NOT NULL DEFAULT 'pending',
    "warehouse_key" TEXT NOT NULL,
    "requester_name" TEXT,
    "supplier_name" TEXT,
    "submitted_at" TIMESTAMPTZ(3),
    "required_date" TIMESTAMPTZ(3),
    "reference" VARCHAR(120),
    "decision_reason" VARCHAR(500),
    "operation_type_key" TEXT,
    "source_location_key" TEXT,
    "scheduled_date" TIMESTAMPTZ(3),
    "arrival_date" TIMESTAMPTZ(3),
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventory_transferrequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inventory_transferrequestline" (
    "id" TEXT NOT NULL,
    "request_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "uom_id" TEXT NOT NULL,
    "requested_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
    "authorized_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
    "transfer_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
    "assigned_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
    "sent_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
    "received_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
    "closed_quantity" DECIMAL(24,6) NOT NULL DEFAULT 0.000000,
    "create_by" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventory_transferrequestline_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "inventory_transferrequest_name_key" ON "inventory_transferrequest"("name");

-- CreateIndex
CREATE INDEX "inventory_transferrequest_create_by_idx" ON "inventory_transferrequest"("create_by");

-- CreateIndex
CREATE INDEX "inventory_transferrequestline_request_id_idx" ON "inventory_transferrequestline"("request_id");

-- CreateIndex
CREATE INDEX "inventory_transferrequestline_product_id_idx" ON "inventory_transferrequestline"("product_id");

-- CreateIndex
CREATE INDEX "inventory_transferrequestline_uom_id_idx" ON "inventory_transferrequestline"("uom_id");

-- CreateIndex
CREATE INDEX "inventory_transferrequestline_create_by_idx" ON "inventory_transferrequestline"("create_by");

-- CreateIndex
CREATE UNIQUE INDEX "inventory_transferrequestline_request_id_product_id_key" ON "inventory_transferrequestline"("request_id", "product_id");

-- CreateIndex
CREATE INDEX "inventory_branchtransfer_request_id_idx" ON "inventory_branchtransfer"("request_id");

-- AddForeignKey
ALTER TABLE "inventory_transferrequest" ADD CONSTRAINT "inventory_transferrequest_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_transferrequestline" ADD CONSTRAINT "inventory_transferrequestline_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "inventory_transferrequest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_transferrequestline" ADD CONSTRAINT "inventory_transferrequestline_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "product_product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_transferrequestline" ADD CONSTRAINT "inventory_transferrequestline_uom_id_fkey" FOREIGN KEY ("uom_id") REFERENCES "product_uom"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_transferrequestline" ADD CONSTRAINT "inventory_transferrequestline_create_by_fkey" FOREIGN KEY ("create_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_branchtransfer" ADD CONSTRAINT "inventory_branchtransfer_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "inventory_transferrequest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Request consistency checks:
ALTER TABLE inventory_transferrequest ADD CONSTRAINT inventory_transferrequest_submission_check CHECK ((state = 'draft' AND submitted_at IS NULL) OR state = 'cancelled' OR (state <> 'draft' AND submitted_at IS NOT NULL));
ALTER TABLE inventory_transferrequest ADD CONSTRAINT inventory_transferrequest_participants_check CHECK (company_id <> supplier_company_id AND company_id <> 'pending' AND matrix_id <> 'pending');
ALTER TABLE inventory_transferrequest ADD CONSTRAINT inventory_transferrequest_reason_check CHECK (state NOT IN ('rejected','cancelled') OR length(btrim(coalesce(decision_reason,''))) > 0);
ALTER TABLE inventory_transferrequestline ADD CONSTRAINT inventory_transferrequestline_amounts_check CHECK (
 requested_quantity >= 0 AND authorized_quantity >= 0 AND authorized_quantity <= requested_quantity
 AND transfer_quantity >= 0 AND assigned_quantity >= 0 AND sent_quantity >= 0 AND received_quantity >= 0 AND closed_quantity >= 0
 AND assigned_quantity + closed_quantity <= authorized_quantity AND sent_quantity <= assigned_quantity AND received_quantity <= sent_quantity);
CREATE FUNCTION inventory_request_scope() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE valid boolean;
BEGIN
 EXECUTE format('SELECT EXISTS (SELECT 1 FROM %I.inventory_warehouse w JOIN %I.company_company r ON r.id=w.company_id JOIN %I.company_company s ON s.id=$3 WHERE w.id=$1 AND w.company_id=$2 AND r.parent_id=$4 AND s.parent_id=$4 AND r.id<>s.id)',TG_TABLE_SCHEMA,TG_TABLE_SCHEMA,TG_TABLE_SCHEMA)
 INTO valid USING NEW.warehouse_key,NEW.company_id,NEW.supplier_company_id,NEW.matrix_id;
 IF NOT valid THEN RAISE EXCEPTION 'Invalid transfer request participants'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER inventory_request_scope_guard BEFORE INSERT OR UPDATE ON inventory_transferrequest FOR EACH ROW EXECUTE FUNCTION inventory_request_scope();
CREATE FUNCTION inventory_request_transfer_scope() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE valid boolean;
BEGIN
 IF TG_OP='UPDATE' AND OLD.request_id IS DISTINCT FROM NEW.request_id THEN RAISE EXCEPTION 'Request link is immutable'; END IF;
 IF NEW.request_id IS NOT NULL THEN
  EXECUTE format('SELECT EXISTS (SELECT 1 FROM %I.inventory_transferrequest r WHERE r.id=$1 AND r.company_id=$2 AND r.supplier_company_id=$3 AND r.warehouse_key=$4 AND r.matrix_id=$5 AND r.state IN (''approved'',''attending'',''completed''))',TG_TABLE_SCHEMA)
  INTO valid USING NEW.request_id,NEW.destination_company_id,NEW.company_id,NEW.destination_warehouse_key,NEW.matrix_id;
  IF NOT valid THEN RAISE EXCEPTION 'Transfer does not belong to this authorized request'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER inventory_request_transfer_scope_guard BEFORE INSERT OR UPDATE ON inventory_branchtransfer FOR EACH ROW EXECUTE FUNCTION inventory_request_transfer_scope();
-- Deferral allows an ordinary partial send to split its assignment into a backorder atomically.
CREATE FUNCTION inventory_request_allocation_check() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE request_key text; transfer_key text; invalid boolean;
BEGIN
 IF TG_TABLE_NAME='inventory_transferrequestline' THEN request_key:=coalesce(NEW.request_id,OLD.request_id);
 ELSIF TG_TABLE_NAME='inventory_branchtransfer' THEN request_key:=coalesce(NEW.request_id,OLD.request_id);
 ELSE
  transfer_key:=coalesce(NEW.transfer_id,OLD.transfer_id);
  EXECUTE format('SELECT request_id FROM %I.inventory_branchtransfer WHERE id=$1',TG_TABLE_SCHEMA) INTO request_key USING transfer_key;
 END IF;
 IF request_key IS NULL THEN RETURN NULL; END IF;
 EXECUTE format('SELECT id FROM %I.inventory_transferrequest WHERE id=$1 FOR UPDATE',TG_TABLE_SCHEMA) USING request_key;
 EXECUTE format('SELECT EXISTS (SELECT 1 FROM %I.inventory_branchtransferline l JOIN %I.inventory_branchtransfer t ON t.id=l.transfer_id WHERE t.request_id=$1 AND NOT EXISTS (SELECT 1 FROM %I.inventory_transferrequestline r WHERE r.request_id=$1 AND r.product_id=l.product_id AND r.uom_id=l.uom_id))',TG_TABLE_SCHEMA,TG_TABLE_SCHEMA,TG_TABLE_SCHEMA) INTO invalid USING request_key;
 IF invalid THEN RAISE EXCEPTION 'Transfer product does not belong to request'; END IF;
 EXECUTE format('SELECT EXISTS (SELECT 1 FROM %I.inventory_transferrequestline r WHERE r.request_id=$1 AND r.closed_quantity + coalesce((SELECT sum(CASE WHEN t.state=''cancelled'' THEN 0 ELSE l.planned_quantity-l.cancelled_quantity END) FROM %I.inventory_branchtransferline l JOIN %I.inventory_branchtransfer t ON t.id=l.transfer_id WHERE t.request_id=r.request_id AND l.product_id=r.product_id),0)>r.authorized_quantity)',TG_TABLE_SCHEMA,TG_TABLE_SCHEMA,TG_TABLE_SCHEMA) INTO invalid USING request_key;
 IF invalid THEN RAISE EXCEPTION 'Request assignment exceeds authorization'; END IF;
 RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER inventory_request_allocation_header AFTER INSERT OR UPDATE OR DELETE ON inventory_branchtransfer DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION inventory_request_allocation_check();
CREATE CONSTRAINT TRIGGER inventory_request_allocation_lines AFTER INSERT OR UPDATE OR DELETE ON inventory_branchtransferline DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION inventory_request_allocation_check();
CREATE CONSTRAINT TRIGGER inventory_request_allocation_limits AFTER INSERT OR UPDATE OR DELETE ON inventory_transferrequestline DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION inventory_request_allocation_check();
COMMIT;
