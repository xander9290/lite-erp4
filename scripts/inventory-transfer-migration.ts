import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { Client } from "pg";
import { applyLaterLocationTypes, cloneFixtureTable } from "./inventory-rehearsal";
import { removeResolutionSurface } from "./inventory-resolution-migration";
import { applyQuarantineMigrations } from "./inventory-quarantine-migration";

/** Rehearse only the affected predecessor structure with real fixture history.
 * Both schemas are random disposable test schemas; no public/application rows are read.
 */
export async function rehearseTransferMigration(connectionString: string, fixtureSchema: string, createSql: string, baseChecks: string) {
  assert.match(fixtureSchema, /^inventory_flow_test_[0-9a-f]{16}$/);
  const schema = `transfer_migration_test_${randomBytes(8).toString("hex")}`;
  const db = new Client({ connectionString });
  let created = false;
  try {
    await db.connect(); await db.query(`CREATE SCHEMA "${schema}"`); created = true;
    await db.query(`SET search_path TO "${schema}"`);
    await db.query(createSql); await removeResolutionSurface(db); await db.query(baseChecks);
    for (const table of ["users", "company_company", "product_uom", "product_category", "product_product", "inventory_warehouse", "inventory_location", "inventory_operationtype", "inventory_valuation", "inventory_operation", "inventory_operationline", "inventory_stock", "inventory_movement"]) {
      await cloneFixtureTable(db, table, fixtureSchema);
    }
    // Remove only the new, still-unused surface to recover the predecessor of this migration.
    await db.query(`
      ALTER TABLE inventory_operation DROP COLUMN branch_transfer_key, DROP COLUMN branch_transfer_name, DROP COLUMN transfer_stage, DROP COLUMN remote_location_name;
      ALTER TABLE inventory_operationline DROP COLUMN branch_transfer_line_key;
      ALTER TABLE inventory_movement DROP COLUMN branch_transfer_key, DROP COLUMN source_name, DROP COLUMN destination_name;
      DROP TABLE inventory_branchtransferline;
      DROP TABLE inventory_branchtransfer;
      DROP TABLE inventory_transferrequestline;
      DROP TABLE inventory_transferrequest;
      DROP TYPE inventory_transferrequest_state;
      DROP TYPE inventory_branchtransfer_state;
      DROP TYPE inventory_branchtransfer_backorder_policy;
      DROP TYPE inventory_operation_transfer_stage;
      ALTER TYPE inventory_location_type RENAME TO inventory_location_type_new;
      CREATE TYPE inventory_location_type AS ENUM ('internal', 'supplier', 'customer', 'adjustment');
      ALTER TABLE inventory_location ALTER COLUMN type DROP DEFAULT;
      ALTER TABLE inventory_location ALTER COLUMN type TYPE inventory_location_type USING type::text::inventory_location_type;
      ALTER TABLE inventory_location ALTER COLUMN type SET DEFAULT 'internal';
      DROP TYPE inventory_location_type_new;
    `);
    const snapshot = async () => {
      const rows = [];
      for (const [table, columns] of [
        ["inventory_stock", "id, quantity, incoming, outgoing, forecast, physical_version"],
        ["inventory_valuation", "id, quantity, value, average_cost, posting"],
        ["inventory_operation", "id, name, state, type, confirmed_at"],
        ["inventory_operationline", "id, product_id, planned_quantity, done_quantity, base_quantity, counted_quantity"],
        ["inventory_movement", "id, quantity, unit_cost, value, posting, confirmed_at"],
      ]) rows.push((await db.query(`SELECT ${columns} FROM "${table}" ORDER BY id`)).rows);
      return rows;
    };
    const before = await snapshot();
    await db.query(await readFile("prisma/migrations/20261209120000_inventory_transit_type/migration.sql", "utf8"));
    await db.query(await readFile("prisma/migrations/20261209120100_inventory_branch_transfers/migration.sql", "utf8"));
    assert.deepEqual(await snapshot(), before);
    const labels = await db.query("SELECT count(*) AS n FROM inventory_movement WHERE destination_name IS NULL");
    assert.equal(labels.rows[0].n, "0");
    await db.query(await readFile("prisma/migrations/20261210120000_inventory_resolution_types/migration.sql", "utf8"));
    await db.query(await readFile("prisma/migrations/20261210120100_inventory_transit_resolutions/migration.sql", "utf8"));
    await applyQuarantineMigrations(db);
    await applyLaterLocationTypes(db);
    await db.query(await readFile("prisma/migrations/20261216120000_inventory_transfer_requests/migration.sql", "utf8"));
    const url = new URL(connectionString); url.searchParams.set("schema", schema);
    const diff = spawnSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "diff", "--config", "prisma7.config.ts", "--from-config-datasource", "--to-schema", "prisma/models", "--exit-code"], { encoding: "utf8", env: { ...process.env, DATABASE_URL: url.toString() } });
    assert.equal(diff.status, 0, `El ensayo deja diferencias Prisma: ${diff.stdout}\n${diff.stderr}`);
    console.log("✓ Both transfer migrations preserve predecessor stock, forecasts, valuations, count snapshots and movements; labels backfill and Prisma diff is empty.");
  } finally {
    if (created) { await db.query("ROLLBACK"); await db.query(`DROP SCHEMA "${schema}" CASCADE`); }
    await db.end();
  }
}
