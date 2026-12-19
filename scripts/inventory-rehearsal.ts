import { readFile } from "node:fs/promises";
import type { Client } from "pg";

/** Clone fixture rows into a predecessor stage. Recepción did not exist there: goods lived in an internal location. */
export async function cloneFixtureTable(db: Client, table: string, fixtureSchema: string) {
  const source = table === "inventory_location"
    ? "jsonb_set(to_jsonb(src), '{type}', to_jsonb(CASE WHEN src.type::text = 'receiving' THEN 'internal' ELSE src.type::text END))"
    : "to_jsonb(src)";
  await db.query(`INSERT INTO "${table}" SELECT (jsonb_populate_record(NULL::"${table}", ${source})).* FROM "${fixtureSchema}"."${table}" src`);
}

/** The rehearsal rebuilds this enum at its own stage; replay the later reviewed additions before diffing. */
export async function applyLaterLocationTypes(db: Client) {
  for (const folder of ["20261212160000_inventory_receiving_type", "20261212170000_inventory_location_grouping_type"]) await db.query(await readFile(`prisma/migrations/${folder}/migration.sql`, "utf8"));
}
