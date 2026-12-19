-- Existing locations remain roots. No balances, movements or names are rewritten.
BEGIN;
ALTER TABLE "inventory_location" ADD COLUMN "parent_id" TEXT;
CREATE INDEX "inventory_location_parent_id_idx" ON "inventory_location"("parent_id");
ALTER TABLE "inventory_location" ADD CONSTRAINT "inventory_location_parent_id_fkey"
  FOREIGN KEY ("parent_id") REFERENCES "inventory_location"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Hierarchy safety: also installed in disposable integration schemas.
ALTER TABLE "inventory_location" ADD CONSTRAINT "inventory_location_parent_self_check" CHECK ("parent_id" IS NULL OR "parent_id" <> "id");
ALTER TABLE "inventory_location" ADD CONSTRAINT "inventory_location_grouping_warehouse_check" CHECK ("type" <> 'grouping' OR "warehouse_id" IS NOT NULL);

CREATE FUNCTION inventory_location_hierarchy_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  ancestor record;
  next_id text := NEW.parent_id;
  visited text[] := ARRAY[NEW.id];
  levels integer := 0;
  invalid boolean;
  target_table text;
BEGIN
  IF NEW.parent_id IS NOT NULL AND (NEW.warehouse_id IS NULL OR NEW.type::text NOT IN ('grouping','internal','receiving','quarantine')) THEN
    RAISE EXCEPTION 'La jerarquía requiere una ubicación física del almacén o una Agrupación';
  END IF;
  WHILE next_id IS NOT NULL LOOP
    IF next_id = ANY(visited) THEN RAISE EXCEPTION 'La jerarquía de ubicaciones no puede contener ciclos'; END IF;
    visited := array_append(visited,next_id); levels := levels + 1;
    IF levels > 3 THEN RAISE EXCEPTION 'Máximo cuatro niveles de ubicaciones'; END IF;
    EXECUTE format('SELECT id,parent_id,type::text AS type,warehouse_id,company_id FROM %I.inventory_location WHERE id=$1 FOR SHARE',TG_TABLE_SCHEMA) INTO ancestor USING next_id;
    IF ancestor.id IS NULL OR ancestor.type <> 'grouping' OR ancestor.warehouse_id IS DISTINCT FROM NEW.warehouse_id OR ancestor.company_id <> NEW.company_id THEN
      RAISE EXCEPTION 'La ubicación principal debe ser Agrupación del mismo almacén y sucursal';
    END IF;
    next_id := ancestor.parent_id;
  END LOOP;
  EXECUTE format('SELECT EXISTS(SELECT 1 FROM %I.inventory_location WHERE parent_id=$1 AND ($2<>''grouping'' OR warehouse_id IS DISTINCT FROM $3 OR company_id<>$4))',TG_TABLE_SCHEMA)
    INTO invalid USING NEW.id,NEW.type::text,NEW.warehouse_id,NEW.company_id;
  IF invalid THEN RAISE EXCEPTION 'Conserva tipo Agrupación, almacén y sucursal de las sububicaciones'; END IF;
  EXECUTE format('WITH RECURSIVE children AS (SELECT id,1 AS depth FROM %I.inventory_location WHERE parent_id=$1 UNION ALL SELECT l.id,c.depth+1 FROM %I.inventory_location l JOIN children c ON l.parent_id=c.id WHERE c.depth<4) SELECT EXISTS(SELECT 1 FROM children WHERE depth+$2>3)',TG_TABLE_SCHEMA,TG_TABLE_SCHEMA)
    INTO invalid USING NEW.id,levels;
  IF invalid THEN RAISE EXCEPTION 'La rama excedería cuatro niveles'; END IF;
  IF NEW.type::text = 'grouping' THEN
    EXECUTE format('SELECT EXISTS(SELECT 1 FROM %I.inventory_stock WHERE location_id=$1)',TG_TABLE_SCHEMA) INTO invalid USING NEW.id;
    IF invalid THEN RAISE EXCEPTION 'Agrupación no admite saldos propios'; END IF;
    FOREACH target_table IN ARRAY ARRAY['inventory_operation','inventory_operationtype','inventory_movement'] LOOP
      EXECUTE format('SELECT EXISTS(SELECT 1 FROM %I.%I WHERE source_location_id=$1 OR destination_location_id=$1)',TG_TABLE_SCHEMA,target_table) INTO invalid USING NEW.id;
      IF invalid THEN RAISE EXCEPTION 'Agrupación no admite documentos ni movimientos propios'; END IF;
    END LOOP;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER inventory_location_hierarchy_guard BEFORE INSERT OR UPDATE OF parent_id,type,warehouse_id,company_id ON "inventory_location"
  FOR EACH ROW EXECUTE FUNCTION inventory_location_hierarchy_guard();

CREATE FUNCTION inventory_operational_location_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE ids text[]; location_row record;
BEGIN
  IF TG_TABLE_NAME = 'inventory_stock' THEN ids := ARRAY[NEW.location_id];
  ELSE ids := ARRAY[NEW.source_location_id,NEW.destination_location_id]; END IF;
  FOR location_row IN EXECUTE format('SELECT id,type::text AS type FROM %I.inventory_location WHERE id=ANY($1) ORDER BY id FOR SHARE',TG_TABLE_SCHEMA) USING ids LOOP
    IF location_row.type = 'grouping' THEN RAISE EXCEPTION 'Agrupación no admite saldos, documentos ni movimientos propios'; END IF;
  END LOOP;
  RETURN NEW;
END $$;
CREATE TRIGGER inventory_stock_operational_location_guard BEFORE INSERT OR UPDATE ON "inventory_stock" FOR EACH ROW EXECUTE FUNCTION inventory_operational_location_guard();
CREATE TRIGGER inventory_movement_operational_location_guard BEFORE INSERT OR UPDATE ON "inventory_movement" FOR EACH ROW EXECUTE FUNCTION inventory_operational_location_guard();
CREATE TRIGGER inventory_operation_operational_location_guard BEFORE INSERT OR UPDATE ON "inventory_operation" FOR EACH ROW EXECUTE FUNCTION inventory_operational_location_guard();
CREATE TRIGGER inventory_operationtype_operational_location_guard BEFORE INSERT OR UPDATE ON "inventory_operationtype" FOR EACH ROW EXECUTE FUNCTION inventory_operational_location_guard();
COMMIT;
