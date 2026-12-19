import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { Client } from "pg";

/** Exact SQL over a populated predecessor in an owned schema, never the ERP. */
export async function rehearseReceivingMigration(connectionString: string, createSql: string) {
  const legacy = createSql.replace(/CREATE TYPE "inventory_location_type" AS ENUM \(([^)]+)\);/, (_statement, choices: string) => `CREATE TYPE "inventory_location_type" AS ENUM (${choices.split(",").filter(value => value.trim() !== "'receiving'").join(",")});`);
  assert.notEqual(legacy, createSql);
  const schema = `receiving_migration_test_${randomBytes(8).toString("hex")}`;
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
    const snapshot = async () => Promise.all(tables.map(table => db.query(`SELECT to_jsonb(t)::text AS row FROM "${table}" t ORDER BY id`).then(result => result.rows)));
    const before = await snapshot();
    for (const folder of ["20261212160000_inventory_receiving_type", "20261212160100_inventory_receiving_policy"]) await db.query(await readFile(`prisma/migrations/${folder}/migration.sql`, "utf8"));
    assert.deepEqual(await snapshot(), before);
    assert.equal((await db.query("SELECT count(*)::int AS n FROM inventory_location WHERE type='receiving'")).rows[0].n, 0);
    await assert.rejects(db.query("INSERT INTO inventory_location (id,name,type,company_id,updated_at) VALUES ('invalid','Sin almacén','receiving','branch',now())"));
    await db.query("INSERT INTO inventory_location (id,name,type,company_id,warehouse_id,active,updated_at) VALUES ('receiving','Recepción','receiving','branch','warehouse',false,now())");
    await assert.rejects(db.query("INSERT INTO inventory_location (id,name,type,company_id,warehouse_id,updated_at) VALUES ('duplicate','Duplicada','receiving','branch','warehouse',now())"));
    const url = new URL(connectionString); url.searchParams.set("schema", schema);
    const diff = spawnSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "diff", "--config", "prisma7.config.ts", "--from-config-datasource", "--to-schema", "prisma/models", "--exit-code"], { encoding: "utf8", env: { ...process.env, DATABASE_URL: url.toString() } });
    assert.equal(diff.status, 0, `${diff.stdout}\n${diff.stderr}`);
    console.log("✓ Receiving migrations preserve historical receipts, stock and valuation, create no locations, enforce warehouse/uniqueness including inactive, and leave Prisma diff empty.");
  } finally { if (created) { await db.query("ROLLBACK"); await db.query(`DROP SCHEMA "${schema}" CASCADE`); } await db.end(); }
}
