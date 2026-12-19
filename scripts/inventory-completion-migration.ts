import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Client } from "pg";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";

/** Only empty structures owned by a migration rehearsal may be rolled back. */
export async function removeCompletionSurface(db: Client) {
  const schema = (await db.query("SELECT current_schema() AS name")).rows[0].name;
  assert.match(schema, /^(?:transfer|resolution|quarantine|return|completion)_migration_test_[0-9a-f]{16}$/);
  assert.equal((await db.query("SELECT count(*)::int AS n FROM inventory_valueadjustment")).rows[0].n, 0);
  await db.query(`ALTER TABLE inventory_operation DROP COLUMN physical_presence_confirmed;
    ALTER TABLE inventory_operationline DROP COLUMN recovery_of_movement_id;
    DROP TABLE inventory_valueadjustment;
    DROP TYPE inventory_valueadjustment_state;`);
  for (const table of ["operationtype", "operation", "movement"]) {
    const values = table === "operationtype" ? "'receipt', 'delivery', 'transfer', 'opening', 'count', 'quarantine', 'release'" : "'receipt', 'delivery', 'transfer', 'opening', 'count', 'loss', 'recovery', 'quarantine', 'release', 'customer_return', 'supplier_return'";
    await db.query(`ALTER TYPE "inventory_${table}_type" RENAME TO "inventory_${table}_type_completion_future";
      CREATE TYPE "inventory_${table}_type" AS ENUM (${values});
      ALTER TABLE "inventory_${table}" ALTER COLUMN type TYPE "inventory_${table}_type" USING type::text::"inventory_${table}_type";
      DROP TYPE "inventory_${table}_type_completion_future";`);
  }
}

export async function applyCompletionMigrations(db: Client) {
  await db.query(await readFile("prisma/migrations/20261212130000_inventory_completion_types/migration.sql", "utf8"));
  await db.query(await readFile("prisma/migrations/20261212130100_inventory_completion/migration.sql", "utf8"));
}

/** Rehearse the two reviewed migrations over a populated predecessor, never public. */
export async function rehearseCompletionMigration(connectionString: string, fixtureSchema: string, createSql: string, checks: string) {
  assert.match(fixtureSchema, /^inventory_flow_test_[0-9a-f]{16}$/);
  const schema = `completion_migration_test_${randomBytes(8).toString("hex")}`;
  const db = new Client({ connectionString }); let created = false;
  const tables = ["users", "company_company", "product_uom", "product_category", "product_product", "inventory_warehouse", "inventory_location", "inventory_operationtype", "inventory_valuation", "inventory_branchtransfer", "inventory_branchtransferline", "inventory_transitresolution", "inventory_operation", "inventory_operationline", "inventory_stock", "inventory_movement", "inventory_stockreturn", "record_activities"];
  try {
    await db.connect(); await db.query(`CREATE SCHEMA "${schema}"`); created = true;
    await db.query(`SET search_path TO "${schema}"`); await db.query(createSql);
    await removeCompletionSurface(db);
    await db.query(checks);
    const guard = (await db.query("SELECT pg_get_constraintdef(oid) AS definition FROM pg_constraint WHERE conrelid = 'inventory_operation'::regclass AND conname = 'inventory_operation_stock_return_check'")).rows[0]?.definition;
    assert.ok(guard);
    // Break only the return/original-operation insertion cycle in this clone.
    await db.query("ALTER TABLE inventory_operation DROP CONSTRAINT inventory_operation_stock_return_check");
    for (const table of tables) await db.query(`INSERT INTO "${table}" SELECT (jsonb_populate_record(NULL::"${table}", ${table === "inventory_operation" ? "to_jsonb(src) - 'stock_return_id'" : "to_jsonb(src)"})).* FROM "${fixtureSchema}"."${table}" src`);
    await db.query(`UPDATE inventory_operation t SET stock_return_id = s.stock_return_id FROM "${fixtureSchema}".inventory_operation s WHERE t.id = s.id AND s.stock_return_id IS NOT NULL`);
    await db.query(`ALTER TABLE inventory_operation ADD CONSTRAINT inventory_operation_stock_return_check ${guard}`);
    const snapshot = async () => {
      const rows = [];
      for (const table of tables) rows.push((await db.query(`SELECT (to_jsonb(t) - ARRAY['physical_presence_confirmed','recovery_of_movement_id']::text[])::text AS row FROM "${table}" t ORDER BY id`)).rows);
      return rows;
    };
    const before = await snapshot(); await applyCompletionMigrations(db); const after = await snapshot();
    for (const [index, table] of tables.entries()) {
      assert.equal(after[index].length, before[index].length, table);
      for (let row = 0; row < before[index].length; row++) assert.deepEqual(after[index][row], before[index][row], `${table}: row ${row}`);
    }
    assert.equal((await db.query("SELECT count(*)::int AS n FROM inventory_valueadjustment")).rows[0].n, 0);
    const url = new URL(connectionString); url.searchParams.set("schema", schema);
    const diff = spawnSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "diff", "--config", "prisma7.config.ts", "--from-config-datasource", "--to-schema", "prisma/models", "--exit-code"], { encoding: "utf8", env: { ...process.env, DATABASE_URL: url.toString() } });
    assert.equal(diff.status, 0, `${diff.stdout}\n${diff.stderr}`);
    console.log("✓ Completion migrations preserve physical stock, valuations, returns, quarantine, transfers, counts and activity; no value adjustments created; Prisma diff empty.");
  } finally {
    if (created) { await db.query("ROLLBACK"); await db.query(`DROP SCHEMA "${schema}" CASCADE`); }
    await db.end();
  }
}
