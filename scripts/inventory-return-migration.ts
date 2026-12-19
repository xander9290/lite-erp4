import { applyCompletionMigrations, removeCompletionSurface } from "./inventory-completion-migration";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Client } from "pg";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";

/** Only empty structures owned by a migration rehearsal may be rolled back. */
export async function removeReturnSurface(db: Client) {
  const schema = (await db.query("SELECT current_schema() AS name")).rows[0].name;
  assert.match(schema, /^(?:transfer|resolution|quarantine|return)_migration_test_[0-9a-f]{16}$/);
  await removeCompletionSurface(db);
  assert.equal((await db.query("SELECT count(*)::int AS n FROM inventory_stockreturn")).rows[0].n, 0);
  await db.query(`ALTER TABLE inventory_operation DROP COLUMN stock_return_id;
    DROP TABLE inventory_stockreturn;
    DROP TYPE inventory_stockreturn_state;
    DROP TYPE inventory_stockreturn_type;`);
}

export async function applyReturnMigrations(db: Client) {
  await db.query(await readFile("prisma/migrations/20261212120000_inventory_return_types/migration.sql", "utf8"));
  await db.query(await readFile("prisma/migrations/20261212120100_inventory_stock_returns/migration.sql", "utf8"));
  await applyCompletionMigrations(db);
}

/** Rehearse the two reviewed migrations over a populated predecessor, never public. */
export async function rehearseReturnMigration(connectionString: string, fixtureSchema: string, createSql: string, checks: string) {
  assert.match(fixtureSchema, /^inventory_flow_test_[0-9a-f]{16}$/);
  const schema = `return_migration_test_${randomBytes(8).toString("hex")}`;
  const db = new Client({ connectionString }); let created = false;
  const tables = ["users", "company_company", "product_uom", "product_category", "product_product", "inventory_warehouse", "inventory_location", "inventory_operationtype", "inventory_valuation", "inventory_branchtransfer", "inventory_branchtransferline", "inventory_transitresolution", "inventory_operation", "inventory_operationline", "inventory_stock", "inventory_movement", "record_activities"];
  try {
    await db.connect(); await db.query(`CREATE SCHEMA "${schema}"`); created = true;
    await db.query(`SET search_path TO "${schema}"`); await db.query(createSql);
    await removeReturnSurface(db);
    for (const table of ["operation", "movement"]) await db.query(`ALTER TYPE "inventory_${table}_type" RENAME TO "inventory_${table}_type_future";
      CREATE TYPE "inventory_${table}_type" AS ENUM ('receipt', 'delivery', 'transfer', 'opening', 'count', 'loss', 'recovery', 'quarantine', 'release');
      ALTER TABLE "inventory_${table}" ALTER COLUMN type TYPE "inventory_${table}_type" USING type::text::"inventory_${table}_type";
      DROP TYPE "inventory_${table}_type_future";`);
    await db.query(checks);
    for (const table of tables) await db.query(`INSERT INTO "${table}" SELECT (json_populate_record(NULL::"${table}", row_to_json(src))).* FROM "${fixtureSchema}"."${table}" src`);
    const snapshot = async () => {
      const rows = [];
      for (const table of tables) rows.push((await db.query(`SELECT to_jsonb(t) - ARRAY['stock_return_id','physical_presence_confirmed','recovery_of_movement_id']::text[] AS row FROM "${table}" t ORDER BY id`)).rows);
      return rows;
    };
    const before = await snapshot(); await applyReturnMigrations(db); const after = await snapshot();
    for (const [index, table] of tables.entries()) {
      assert.equal(after[index].length, before[index].length, table);
      for (let row = 0; row < before[index].length; row++) assert.deepEqual(after[index][row], before[index][row], `${table}: row ${row}`);
    }
    assert.equal((await db.query("SELECT count(*)::int AS n FROM inventory_stockreturn")).rows[0].n, 0);
    const url = new URL(connectionString); url.searchParams.set("schema", schema);
    const diff = spawnSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "diff", "--config", "prisma7.config.ts", "--from-config-datasource", "--to-schema", "prisma/models", "--exit-code"], { encoding: "utf8", env: { ...process.env, DATABASE_URL: url.toString() } });
    assert.equal(diff.status, 0, `${diff.stdout}\n${diff.stderr}`);
    console.log("✓ Return migrations preserve previous stock, value, quarantine, transfers, counts and activity; no returns created; Prisma diff empty.");
  } finally {
    if (created) { await db.query("ROLLBACK"); await db.query(`DROP SCHEMA "${schema}" CASCADE`); }
    await db.end();
  }
}
