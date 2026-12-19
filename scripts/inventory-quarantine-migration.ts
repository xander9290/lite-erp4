import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { Client } from "pg";
import { applyLaterLocationTypes, cloneFixtureTable } from "./inventory-rehearsal";
import { applyReturnMigrations, removeReturnSurface } from "./inventory-return-migration";

/** Remove the unused new surface only in an empty, owned migration-test schema. */
export async function removeQuarantineSurface(db: Client) {
  const schema = (await db.query("SELECT current_schema() AS name")).rows[0].name as string;
  assert.match(schema, /^(?:transfer|resolution|quarantine)_migration_test_[0-9a-f]{16}$/);
  await removeReturnSurface(db);
  await db.query(`ALTER TABLE inventory_operation DROP COLUMN quarantine_reason;
    ALTER TABLE inventory_operationline DROP COLUMN destination_kind;
    DROP TYPE inventory_operationline_destination_kind;`);
  for (const [type, table, column, values] of [
    ["inventory_location_type", "inventory_location", "type", "'internal', 'supplier', 'customer', 'adjustment', 'transit'"],
    ["inventory_operationtype_type", "inventory_operationtype", "type", "'receipt', 'delivery', 'transfer', 'opening', 'count'"],
    ["inventory_operation_type", "inventory_operation", "type", "'receipt', 'delivery', 'transfer', 'opening', 'count', 'loss', 'recovery'"],
    ["inventory_movement_type", "inventory_movement", "type", "'receipt', 'delivery', 'transfer', 'opening', 'count', 'loss', 'recovery'"],
  ]) await db.query(`ALTER TYPE "${type}" RENAME TO "${type}_quarantine_future";
    CREATE TYPE "${type}" AS ENUM (${values});
    ALTER TABLE "${table}" ALTER COLUMN "${column}" DROP DEFAULT;
    ALTER TABLE "${table}" ALTER COLUMN "${column}" TYPE "${type}" USING "${column}"::text::"${type}";
    DROP TYPE "${type}_quarantine_future";`);
  await db.query("ALTER TABLE inventory_location ALTER COLUMN type SET DEFAULT 'internal'");
}

export async function applyQuarantineMigrations(db: Client) {
  await db.query(await readFile("prisma/migrations/20261211120000_inventory_quarantine_types/migration.sql", "utf8"));
  await db.query(await readFile("prisma/migrations/20261211120100_inventory_quarantine/migration.sql", "utf8"));
  await applyReturnMigrations(db);
}

export async function rehearseQuarantineMigration(connectionString: string, fixtureSchema: string, createSql: string, checks: string) {
  assert.match(fixtureSchema, /^inventory_flow_test_[0-9a-f]{16}$/);
  const schema = `quarantine_migration_test_${randomBytes(8).toString("hex")}`;
  const db = new Client({ connectionString }); let created = false;
  const tables = ["users", "company_company", "product_uom", "product_category", "product_product", "inventory_warehouse", "inventory_location", "inventory_operationtype", "inventory_valuation", "inventory_branchtransfer", "inventory_branchtransferline", "inventory_transitresolution", "inventory_operation", "inventory_operationline", "inventory_stock", "inventory_movement", "record_activities"];
  try {
    await db.connect(); await db.query(`CREATE SCHEMA "${schema}"`); created = true;
    await db.query(`SET search_path TO "${schema}"`); await db.query(createSql);
    await removeQuarantineSurface(db); await db.query(checks);
    for (const table of tables) await cloneFixtureTable(db, table, fixtureSchema);
    const snapshot = async () => {
      const rows = [];
      for (const table of tables) rows.push((await db.query(`SELECT to_jsonb(t) - ARRAY['quarantine_reason','destination_kind','stock_return_id','physical_presence_confirmed','recovery_of_movement_id']::text[] AS row FROM "${table}" t ORDER BY id`)).rows);
      return rows;
    };
    const before = await snapshot();
    await applyQuarantineMigrations(db);
    const after = await snapshot();
    for (const [index, table] of tables.entries()) {
      assert.equal(after[index].length, before[index].length, table);
      for (let row = 0; row < before[index].length; row++) assert.deepEqual(after[index][row], before[index][row], `${table}: row ${row}`);
    }
    assert.equal((await db.query("SELECT count(*)::int AS n FROM inventory_location WHERE type = 'quarantine'")).rows[0].n, 0);
    assert.equal((await db.query("SELECT count(*)::int AS n FROM inventory_operationline WHERE destination_kind <> 'internal'")).rows[0].n, 0);
    await applyLaterLocationTypes(db);
    const url = new URL(connectionString); url.searchParams.set("schema", schema);
    const diff = spawnSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "diff", "--config", "prisma7.config.ts", "--from-config-datasource", "--to-schema", "prisma/models", "--exit-code"], { encoding: "utf8", env: { ...process.env, DATABASE_URL: url.toString() } });
    assert.equal(diff.status, 0, `${diff.stdout}\n${diff.stderr}`);
    console.log("✓ Quarantine migrations preserve physical/forecast balances, value, transfer resolutions, count captures and activity; no locations auto-created; Prisma diff empty.");
  } finally {
    if (created) { await db.query("ROLLBACK"); await db.query(`DROP SCHEMA "${schema}" CASCADE`); }
    await db.end();
  }
}
