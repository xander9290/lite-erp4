import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { Client } from "pg";
export async function rehearseRequestsMigration(connectionString: string, sql: string) {
  let legacy = sql.replace(/CREATE TABLE "inventory_branchtransfer" \([\s\S]*?\n\);/, table => table.replace(/\n\s*"request_id" TEXT,/, ""));
  legacy = legacy.split(";").filter(statement => !/"inventory_transferrequest(?:line)?"|inventory_transferrequest_state|"inventory_branchtransfer_request_id_idx"/.test(statement)).join(";");
  assert.notEqual(legacy, sql);
  const schema = `request_migration_test_${randomBytes(8).toString("hex")}`;
  const db = new Client({ connectionString }); let created = false;
  try {
    await db.connect(); await db.query(`CREATE SCHEMA "${schema}"`); created = true; await db.query(`SET search_path TO "${schema}"`); await db.query(legacy);
    await db.query(`
      INSERT INTO company_company(id,name,code,updated_at) VALUES ('root','Matriz','R',now());
      INSERT INTO company_company(id,name,code,parent_id,updated_at) VALUES ('branch','Sucursal','B','root',now()),('other','Abastecedora','O','root',now());
      INSERT INTO product_uom(id,name,code,quantity_step,updated_at) VALUES ('unit','Pieza','PC',1,now());
      INSERT INTO product_product(id,name,sku,type,uom_id,updated_at) VALUES ('product','Producto','P','goods','unit',now());
      INSERT INTO inventory_warehouse(id,name,code,company_id,updated_at) VALUES ('warehouse','Almacén','W','branch',now());
      INSERT INTO inventory_location(id,name,type,warehouse_id,company_id,updated_at) VALUES ('stock','Estante','internal','warehouse','branch',now());
      INSERT INTO inventory_stock(id,product_id,location_id,company_id,quantity,forecast,updated_at) VALUES ('balance','product','stock','branch',8,8,now());
      INSERT INTO inventory_valuation(id,product_id,matrix_id,quantity,value,average_cost,posting,updated_at) VALUES ('cost','product','root',8,56,7,1,now());
      INSERT INTO inventory_branchtransfer(id,name,company_id,matrix_id,operation_type_key,source_location_key,destination_warehouse_key,updated_at) VALUES ('transfer','TRF-OLD','branch','root','type','stock','remote',now());
    `);
    const snapshot = async () => (await db.query(`SELECT jsonb_build_object('stock',(SELECT jsonb_agg(to_jsonb(t)) FROM inventory_stock t),'valuation',(SELECT jsonb_agg(to_jsonb(t)) FROM inventory_valuation t),'transfers',(SELECT jsonb_agg(to_jsonb(t)-'request_id') FROM inventory_branchtransfer t)) AS data`)).rows[0].data;
    const before = await snapshot();
    await db.query(await readFile("prisma/migrations/20261216120000_inventory_transfer_requests/migration.sql", "utf8"));
    assert.deepEqual(await snapshot(), before);
    assert.equal((await db.query("SELECT count(*)::int n FROM inventory_transferrequest")).rows[0].n, 0);
    assert.equal((await db.query("SELECT request_id FROM inventory_branchtransfer WHERE id='transfer'")).rows[0].request_id, null);
    const url = new URL(connectionString); url.searchParams.set("schema", schema);
    const diff = spawnSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "diff", "--config", "prisma7.config.ts", "--from-config-datasource", "--to-schema", "prisma/models", "--exit-code"], { encoding: "utf8", env: { ...process.env, DATABASE_URL: url.toString() } });
    assert.equal(diff.status, 0, `${diff.stdout}\n${diff.stderr}`);
    console.log("✓ Migración de solicitudes: predecesor poblado conserva saldos, AVCO y traslados; vínculos previos null, ninguna solicitud creada y diff Prisma vacío.");
  } finally { if (created) { await db.query("ROLLBACK"); await db.query(`DROP SCHEMA "${schema}" CASCADE`); } await db.end(); }
}
