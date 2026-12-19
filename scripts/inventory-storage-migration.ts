import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { Client } from "pg";

export async function rehearseStorageMigration(connectionString: string, sql: string) {
  let legacy = sql.replace(/CREATE TABLE "inventory_operation" \([\s\S]*?\n\);/, table => table.replace(/\n\s*"putaway_of_id" TEXT,/, ""));
  legacy = legacy.replace(/CREATE TABLE "inventory_operationline" \([\s\S]*?\n\);/, table => table.replace(/\n\s*"(?:putaway_destination_id|storage_rule_id|storage_rule_snapshot)" TEXT,/g, ""));
  legacy = legacy.split(";").filter(statement => !/"inventory_storagerule"|"inventory_receivingallocation"|"putaway_of_id"|"putaway_destination_id"|"storage_rule_id"/.test(statement)).join(";");
  assert.notEqual(legacy, sql);
  const schema = `storage_migration_test_${randomBytes(8).toString("hex")}`;
  const db = new Client({ connectionString }); let created = false;
  try {
    await db.connect(); await db.query(`CREATE SCHEMA "${schema}"`); created = true; await db.query(`SET search_path TO "${schema}"`); await db.query(legacy);
    await db.query(`
      INSERT INTO company_company(id,name,code,updated_at) VALUES ('root','Matriz','R',now());
      INSERT INTO company_company(id,name,code,parent_id,updated_at) VALUES ('branch','Sucursal','B','root',now());
      INSERT INTO product_uom(id,name,code,quantity_step,updated_at) VALUES ('unit','Pieza','PC',1,now());
      INSERT INTO product_product(id,name,sku,type,uom_id,updated_at) VALUES ('product','Producto','P','goods','unit',now());
      INSERT INTO inventory_warehouse(id,name,code,company_id,updated_at) VALUES ('warehouse','Almacén','W','branch',now());
      INSERT INTO inventory_location(id,name,type,warehouse_id,company_id,updated_at) VALUES ('receiving','Recepción','receiving','warehouse','branch',now()),('stock','Estante','internal','warehouse','branch',now());
      INSERT INTO inventory_operationtype(id,name,code,company_id,warehouse_id,type,updated_at) VALUES ('type','Compra','BUY','branch','warehouse','receipt',now());
      INSERT INTO inventory_operation(id,name,state,operation_type_id,company_id,warehouse_id,type,backorder_policy,destination_location_id,confirmed_at,updated_at) VALUES ('doc','INV-OLD','confirmed','type','branch','warehouse','receipt','never','receiving',now(),now());
      INSERT INTO inventory_operationline(id,operation_id,product_id,uom_id,planned_quantity,done_quantity,updated_at) VALUES ('line','doc','product','unit',3,3,now());
      INSERT INTO inventory_stock(id,product_id,location_id,company_id,quantity,forecast,updated_at) VALUES ('balance','product','receiving','branch',3,3,now());
      INSERT INTO inventory_valuation(id,product_id,matrix_id,quantity,value,average_cost,posting,updated_at) VALUES ('cost','product','root',3,21,7,1,now());
      INSERT INTO inventory_movement(id,operation_id,line_id,product_id,uom_id,company_id,type,quantity,unit_cost,value,valuation_id,posting,destination_location_id,confirmed_at,updated_at) VALUES ('move','doc','line','product','unit','branch','receipt',3,7,21,'cost',1,'receiving',now(),now());
    `);
    const snapshot = async () => (await db.query(`SELECT jsonb_build_object('stock',(SELECT jsonb_agg(to_jsonb(t)) FROM inventory_stock t),'valuation',(SELECT jsonb_agg(to_jsonb(t)) FROM inventory_valuation t),'movement',(SELECT jsonb_agg(to_jsonb(t)) FROM inventory_movement t),'document',(SELECT jsonb_agg(to_jsonb(t)-'putaway_of_id') FROM inventory_operation t),'lines',(SELECT jsonb_agg(to_jsonb(t)-'putaway_destination_id'-'storage_rule_id'-'storage_rule_snapshot') FROM inventory_operationline t)) AS data`)).rows[0].data;
    const before = await snapshot();
    await db.query(await readFile("prisma/migrations/20261213120000_inventory_storage_putaway/migration.sql", "utf8"));
    assert.deepEqual(await snapshot(), before);
    assert.equal((await db.query("SELECT count(*)::int n FROM inventory_storagerule")).rows[0].n, 0);
    assert.equal((await db.query("SELECT count(*)::int n FROM inventory_receivingallocation")).rows[0].n, 0);
    await db.query("INSERT INTO inventory_storagerule(id,name,company_id,warehouse_id,product_id,destination_location_id,updated_at) VALUES ('rule','Acomodo','branch','warehouse','product','stock',now())");
    await assert.rejects(db.query("INSERT INTO inventory_storagerule(id,name,company_id,warehouse_id,product_id,destination_location_id,active,updated_at) VALUES ('dup','Inactiva','branch','warehouse','product','stock',false,now())"));
    await assert.rejects(db.query("UPDATE inventory_storagerule SET product_id=NULL WHERE id='rule'"));
    await assert.rejects(db.query("UPDATE inventory_storagerule SET destination_location_id='receiving' WHERE id='rule'"));
    const url = new URL(connectionString); url.searchParams.set("schema", schema);
    const diff = spawnSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "diff", "--config", "prisma7.config.ts", "--from-config-datasource", "--to-schema", "prisma/models", "--exit-code"], { encoding: "utf8", env: { ...process.env, DATABASE_URL: url.toString() } });
    assert.equal(diff.status, 0, `${diff.stdout}\n${diff.stderr}`);
    console.log("✓ Storage migration preserves populated receipts, stock, valuation and history; no rules or moves provisioned, SQL uniqueness/destinations enforced and Prisma diff empty.");
  } finally { if (created) { await db.query("ROLLBACK"); await db.query(`DROP SCHEMA "${schema}" CASCADE`); } await db.end(); }
}
