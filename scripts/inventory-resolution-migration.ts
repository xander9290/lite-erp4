import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { Client } from "pg";
import { applyLaterLocationTypes, cloneFixtureTable } from "./inventory-rehearsal";
import { applyQuarantineMigrations, removeQuarantineSurface } from "./inventory-quarantine-migration";

/** Own disposable schemas only, before adding checks or inserting resolution facts. */
export async function removeResolutionSurface(db: Client) {
  const namespace = (await db.query("SELECT current_schema() AS name")).rows[0].name as string;
  assert.match(namespace, /^(?:transfer|resolution)_migration_test_[0-9a-f]{16}$/);
  await removeQuarantineSurface(db);
  await db.query(`
    ALTER TABLE inventory_operation DROP COLUMN transit_resolution_id;
    DROP TABLE inventory_transitresolution;
    DROP TYPE inventory_transitresolution_type;
    DROP TYPE inventory_transitresolution_state;
    DROP TYPE inventory_transitresolution_bucket;
    ALTER TABLE inventory_branchtransferline DROP COLUMN rejected_quantity, DROP COLUMN returned_quantity,
      DROP COLUMN lost_quantity, DROP COLUMN recovered_quantity, DROP COLUMN return_lost_quantity,
      DROP COLUMN return_recovered_quantity, DROP COLUMN return_quantity;
  `);
  for (const [type, table, column, values] of [
    ["inventory_operation_type", "inventory_operation", "type", "'receipt', 'delivery', 'transfer', 'opening', 'count'"],
    ["inventory_movement_type", "inventory_movement", "type", "'receipt', 'delivery', 'transfer', 'opening', 'count'"],
    ["inventory_operation_transfer_stage", "inventory_operation", "transfer_stage", "'send', 'receive'"],
  ]) await db.query(`ALTER TYPE "${type}" RENAME TO "${type}_future";
    CREATE TYPE "${type}" AS ENUM (${values});
    ALTER TABLE "${table}" ALTER COLUMN "${column}" TYPE "${type}" USING "${column}"::text::"${type}";
    DROP TYPE "${type}_future";`);
}

export async function rehearseResolutionMigration(connectionString: string, fixtureSchema: string, createSql: string, baseChecks: string) {
  assert.match(fixtureSchema, /^inventory_flow_test_[0-9a-f]{16}$/);
  const schema = `resolution_migration_test_${randomBytes(8).toString("hex")}`;
  const db = new Client({ connectionString }); let created = false;
  const tables = ["users", "company_company", "product_uom", "product_category", "product_product", "inventory_warehouse", "inventory_location", "inventory_operationtype", "inventory_valuation", "inventory_branchtransfer", "inventory_branchtransferline", "inventory_operation", "inventory_operationline", "inventory_stock", "inventory_movement"];
  try {
    await db.connect(); await db.query(`CREATE SCHEMA "${schema}"`); created = true;
    await db.query(`SET search_path TO "${schema}"`); await db.query(createSql);
    await removeResolutionSurface(db); await db.query(baseChecks);
    for (const table of tables) await cloneFixtureTable(db, table, fixtureSchema);
    const added = ["transit_resolution_id", "rejected_quantity", "returned_quantity", "lost_quantity", "recovered_quantity", "return_lost_quantity", "return_recovered_quantity", "return_quantity", "quarantine_reason", "destination_kind", "stock_return_id", "physical_presence_confirmed", "recovery_of_movement_id"];
    const snapshot = async () => {
      const rows = [];
      for (const table of tables) rows.push((await db.query(`SELECT to_jsonb(t) - $1::text[] AS row FROM "${table}" t ORDER BY id`, [added])).rows);
      return rows;
    };
    const before = await snapshot();
    await db.query(await readFile("prisma/migrations/20261210120000_inventory_resolution_types/migration.sql", "utf8"));
    await db.query(await readFile("prisma/migrations/20261210120100_inventory_transit_resolutions/migration.sql", "utf8"));
    await applyQuarantineMigrations(db);
    const after = await snapshot();
    for (const [index, table] of tables.entries()) {
      assert.equal(after[index].length, before[index].length, table);
      for (let row = 0; row < before[index].length; row++) assert.deepEqual(after[index][row], before[index][row], `${table}: row ${row}`);
    }
    await applyLaterLocationTypes(db);
    const url = new URL(connectionString); url.searchParams.set("schema", schema);
    const diff = spawnSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "diff", "--config", "prisma7.config.ts", "--from-config-datasource", "--to-schema", "prisma/models", "--exit-code"], { encoding: "utf8", env: { ...process.env, DATABASE_URL: url.toString() } });
    assert.equal(diff.status, 0, `${diff.stdout}\n${diff.stderr}`);
    console.log("✓ Resolution migrations preserve existing shipments, partial receipts, forecasts, physical versions, valuations and history; Prisma diff is empty.");
  } finally {
    if (created) { await db.query("ROLLBACK"); await db.query(`DROP SCHEMA "${schema}" CASCADE`); }
    await db.end();
  }
}
