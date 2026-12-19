import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { Client } from "pg";

/** Rehearse only in a disposable populated predecessor, with historical balances intact. */
export async function rehearseLocationHierarchyMigration(connectionString: string, createSql: string) {
  let legacy = createSql.replace(/CREATE TYPE "inventory_location_type" AS ENUM \(([^)]+)\);/, (_statement, choices: string) => `CREATE TYPE "inventory_location_type" AS ENUM (${choices.split(",").filter(value => value.trim() !== "'grouping'").join(",")});`);
  legacy = legacy.replace(/CREATE TABLE "inventory_location" \([\s\S]*?\n\);/, table => table.replace(/\n\s*"parent_id" TEXT,/, ""))
    .replace(/CREATE INDEX "inventory_location_parent_id_idx"[^;]+;\s*/g, "")
    .replace(/ALTER TABLE "inventory_location" ADD CONSTRAINT "inventory_location_parent_id_fkey"[^;]+;\s*/g, "");
  assert.notEqual(legacy, createSql); assert.doesNotMatch(legacy, /inventory_location_parent_id_(?:idx|fkey)/);
  const schema = `location_hierarchy_test_${randomBytes(8).toString("hex")}`;
  const db = new Client({ connectionString }); let created = false;
  try {
    await db.connect(); await db.query(`CREATE SCHEMA "${schema}"`); created = true; await db.query(`SET search_path TO "${schema}"`); await db.query(legacy);
    await db.query(`
      INSERT INTO company_company (id,name,code,updated_at) VALUES ('root','Matriz','R',now());
      INSERT INTO company_company (id,name,code,parent_id,updated_at) VALUES ('branch','Sucursal','B','root',now());
      INSERT INTO product_uom (id,name,code,quantity_step,updated_at) VALUES ('unit','Pieza','PC',1,now());
      INSERT INTO product_product (id,name,sku,type,uom_id,updated_at) VALUES ('product','Producto','P','goods','unit',now());
      INSERT INTO inventory_warehouse (id,name,code,company_id,updated_at) VALUES ('warehouse','Almacén','W','branch',now());
      INSERT INTO inventory_location (id,name,type,warehouse_id,company_id,updated_at) VALUES ('stock','Existencias','internal','warehouse','branch',now());
      INSERT INTO inventory_location (id,name,type,company_id,updated_at) VALUES ('supplier','Proveedor','supplier','branch',now());
      INSERT INTO inventory_operationtype (id,name,code,company_id,warehouse_id,type,updated_at) VALUES ('type','Compra','BUY','branch','warehouse','receipt',now());
      INSERT INTO inventory_operation (id,name,state,operation_type_id,company_id,warehouse_id,type,backorder_policy,source_location_id,destination_location_id,confirmed_at,updated_at) VALUES ('doc','INV-HISTORY','confirmed','type','branch','warehouse','receipt','never','supplier','stock',now(),now());
      INSERT INTO inventory_operationline (id,operation_id,product_id,uom_id,planned_quantity,done_quantity,updated_at) VALUES ('line','doc','product','unit',3,3,now());
      INSERT INTO inventory_stock (id,product_id,location_id,company_id,quantity,forecast,updated_at) VALUES ('balance','product','stock','branch',3,3,now());
      INSERT INTO inventory_valuation (id,product_id,matrix_id,quantity,value,average_cost,posting,updated_at) VALUES ('cost','product','root',3,21,7,1,now());
      INSERT INTO inventory_movement (id,operation_id,line_id,product_id,uom_id,company_id,type,quantity,unit_cost,value,valuation_id,posting,source_location_id,destination_location_id,confirmed_at,updated_at) VALUES ('move','doc','line','product','unit','branch','receipt',3,7,21,'cost',1,'supplier','stock',now(),now());
    `);
    const tables = ["inventory_warehouse", "inventory_location", "inventory_operation", "inventory_operationline", "inventory_stock", "inventory_valuation", "inventory_movement"];
    const snapshot = async () => Promise.all(tables.map(table => db.query(`SELECT (to_jsonb(t)-'parent_id')::text AS row FROM "${table}" t ORDER BY id`).then(result => result.rows)));
    const before = await snapshot();
    for (const folder of ["20261212170000_inventory_location_grouping_type", "20261212170100_inventory_location_hierarchy"]) await db.query(await readFile(`prisma/migrations/${folder}/migration.sql`, "utf8"));
    assert.deepEqual(await snapshot(), before);
    assert.equal((await db.query("SELECT count(*)::int AS n FROM inventory_location WHERE parent_id IS NOT NULL OR type='grouping'")).rows[0].n, 0);
    await db.query("INSERT INTO inventory_location (id,name,type,company_id,warehouse_id,updated_at) VALUES ('a','Grupo A','grouping','branch','warehouse',now()),('b','Grupo B','grouping','branch','warehouse',now())");
    await db.query("UPDATE inventory_location SET parent_id='b' WHERE id='a'");
    await assert.rejects(db.query("UPDATE inventory_location SET parent_id='a' WHERE id='b'"));
    await assert.rejects(db.query("UPDATE inventory_location SET parent_id='stock' WHERE id='a'"));
    await assert.rejects(db.query("UPDATE inventory_location SET type='grouping' WHERE id='stock'"));
    await assert.rejects(db.query("INSERT INTO inventory_stock (id,product_id,location_id,company_id,updated_at) VALUES ('invalid','product','a','branch',now())"));
    await assert.rejects(db.query("UPDATE inventory_operationtype SET destination_location_id='a' WHERE id='type'"));
    await assert.rejects(db.query("UPDATE inventory_operation SET destination_location_id='a' WHERE id='doc'"));
    await assert.rejects(db.query("UPDATE inventory_movement SET destination_location_id='a' WHERE id='move'"));
    await db.query("INSERT INTO inventory_location (id,name,type,company_id,warehouse_id,parent_id,updated_at) VALUES ('c','Grupo C','grouping','branch','warehouse','a',now()),('d','Grupo D','grouping','branch','warehouse','c',now())");
    await assert.rejects(db.query("INSERT INTO inventory_location (id,name,type,company_id,warehouse_id,parent_id,updated_at) VALUES ('e','Quinto nivel','internal','branch','warehouse','d',now())"));
    await db.query("INSERT INTO inventory_location (id,name,type,company_id,warehouse_id,updated_at) VALUES ('x','Otra raíz','grouping','branch','warehouse',now())");
    await assert.rejects(db.query("UPDATE inventory_location SET parent_id='x' WHERE id='b'"));
    const url = new URL(connectionString); url.searchParams.set("schema", schema);
    const diff = spawnSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "diff", "--config", "prisma7.config.ts", "--from-config-datasource", "--to-schema", "prisma/models", "--exit-code"], { encoding: "utf8", env: { ...process.env, DATABASE_URL: url.toString() } });
    assert.equal(diff.status, 0, `${diff.stdout}\n${diff.stderr}`);
    console.log("✓ Hierarchy migrations preserve populated stock, valuation and history, leave old locations as roots, reject SQL cycles/depth/group stock or movements and leave Prisma diff empty.");
  } finally { if (created) { await db.query("ROLLBACK"); await db.query(`DROP SCHEMA "${schema}" CASCADE`); } await db.end(); }
}
