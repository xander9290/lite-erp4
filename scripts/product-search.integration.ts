import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { parse } from "dotenv";
import { Client } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const variables = parse(await readFile(".env.local"));
const connectionString = process.env.DATABASE_URL ?? variables.DATABASE_URL;
assert.ok(connectionString);
const schema = `product_search_test_${randomBytes(8).toString("hex")}`;
const previousConnection = process.env.DATABASE_URL;
const url = new URL(connectionString);
url.searchParams.set("schema", schema);
process.env.DATABASE_URL = url.toString();
const database = new Client({ connectionString });
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }, { schema }) });
let shared: PrismaClient | undefined;
let created = false;
try {
  const diff = spawnSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "diff", "--config", "prisma7.config.ts", "--from-empty", "--to-schema", "prisma/models", "--script"], { encoding: "utf8", env: { ...process.env, DATABASE_URL: connectionString } });
  assert.equal(diff.status, 0, diff.stderr);
  const sql = diff.stdout.replace(/^CREATE SCHEMA IF NOT EXISTS "public";\s*/m, "");
  assert.doesNotMatch(sql, /\bCREATE SCHEMA\b|"public"\./i);
  await database.connect();
  await database.query(`CREATE SCHEMA "${schema}"`);
  created = true;
  await database.query(`SET search_path TO "${schema}"`);
  await database.query(sql);
  const { modelService, withActor, relationLookup, modelClientConfig } = await import("../src/lib/modules/registry");
  const { accessCatalog } = await import("../src/lib/access/engine");
  shared = (await import("../src/lib/prisma")).prisma;
  const user = await prisma.user.create({ data: { login: "search_fixture", name: "Search fixture", password: "fixture-only" } });
  await prisma.accessUserGroup.create({ data: { userId: user.id, groupId: "product.admin" } });
  const actor = { id: user.id, sessionVersion: 0 };
  const unit = await prisma.productUom.create({ data: { name: "Pieza", code: "PZA", symbol: "pza" } });
  const alternate = await prisma.productUom.create({ data: { name: "Unidad", code: "UD" } });
  const a = await prisma.productProduct.create({ data: { name: "Taladro eléctrico", sku: "TAL-001", uomId: unit.id } });
  const b = await prisma.productProduct.create({ data: { name: "Taladro compacto", sku: "TAL-002", uomId: unit.id } });
  await prisma.productProduct.create({ data: { name: "Taladro oculto", sku: "SECRET-001", uomId: unit.id, active: false } });
  const service = modelService("product.product");
  const rules = accessCatalog().rules.get("product.product");
  accessCatalog().rules.set("product.product", [{ id: "product.fixture", module: "product", label: "Active fixtures only", models: ["product.product"], operations: ["read", "write", "create", "unlink"], domain: [{ field: "active", operator: "eq", value: true }] }]);
  try {
    const state = { query: "", page: 1, pageSize: 10, sort: "id", direction: "asc", filters: [] };
    assert.deepEqual(modelClientConfig("product.product").identitySearchFields, ["sku", "name"]);
    for (const term of ["TAL-001", "-001", "001", "eléctrico"]) {
      const result = await withActor(actor, () => service.list(prisma, actor, { ...state, filters: [{ field: "name", operator: "contains", value: term, identity: true }] }));
      assert.ok(result.ok, JSON.stringify(result));
      assert.equal(result.data.total, 1);
      assert.equal(result.data.rows[0].id, a.id);
      assert.equal(result.data.rows[0].$displayName, "[TAL-001] Taladro eléctrico");
    }
    for (const term of ["tal-001", "Taladro compacto"]) {
      const list = await withActor(actor, () => service.list(prisma, actor, { ...state, query: term }));
      const lookup = await service.lookup(prisma, actor, { query: term });
      assert.ok(list.ok && lookup.ok, JSON.stringify({ list, lookup }));
      assert.equal(list.data.total, 1);
      assert.deepEqual(list.data.rows.map(row => row.id), lookup.items.map(item => item.value));
      assert.match(lookup.items[0].label, /^\[TAL-/);
    }
    for (const [field, term] of [["name", "001"], ["sku", "eléctrico"]]) {
      const result = await service.list(prisma, actor, { ...state, filters: [{ field, operator: "contains", value: term }] });
      assert.ok(result.ok && result.data.total === 0, "raw Name/SKU filters keep their own field");
    }
    for (const page of [1, 2]) {
      const result = await withActor(actor, () => service.list(prisma, actor, { ...state, page, pageSize: 1, filters: [{ field: "name", operator: "contains", value: "taladro", identity: true }, { field: "type", operator: "eq", value: "goods" }] }));
      assert.ok(result.ok, JSON.stringify(result));
      assert.equal(result.data.total, 2);
      assert.equal(result.data.page, page);
      assert.equal(result.data.rows.length, 1);
    }
    const exported = await prisma.$transaction(tx => service.listInTransaction(prisma, tx, actor, { ...state, filters: [{ field: "name", operator: "contains", value: "001", identity: true }] }));
    assert.ok(exported.ok && exported.data.total === 1, "export's transaction path honors the same predicate");
    const resolved = await service.lookup(prisma, actor, { ids: [a.id, b.id] });
    assert.ok(resolved.ok && resolved.items.length === 2);

    // Candidate filtering hides inactive units; resolving old values and saving them stays valid.
    await prisma.productUom.update({ where: { id: unit.id }, data: { active: false } });
    const options = await relationLookup("product.product", "uomId", actor, { request: {}, draft: {} });
    assert.ok(options.ok, JSON.stringify(options));
    assert.deepEqual(options.items.map(item => item.value), [alternate.id]);
    const old = await relationLookup("product.product", "uomId", actor, { request: { id: unit.id }, draft: {} });
    assert.ok(old.ok && old.items[0].value === unit.id && old.items[0].domainValid === true);
    const opened = await service.read(prisma, actor, a.id);
    assert.ok(opened.ok && opened.values);
    const edit = await service.save(prisma, actor, { ...opened.values, name: "Taladro editado" });
    assert.ok(edit.ok, JSON.stringify(edit));
    const rejected = await service.save(prisma, actor, { name: "Nueva asignación inválida", sku: "BAD-UNIT", type: "goods", uomId: unit.id, categoryId: null, image: null, active: true });
    assert.equal(rejected.ok, false);
    assert.equal(await prisma.productProduct.count({ where: { sku: "BAD-UNIT" } }), 0);
    console.log("PASS: identity filter/search/lookup, canonical labels, paging, rules, export query, and inactive candidate filtering with preserved historical Uom.");
  } finally {
    if (rules) accessCatalog().rules.set("product.product", rules); else accessCatalog().rules.delete("product.product");
  }
} finally {
  await prisma.$disconnect();
  await shared?.$disconnect();
  if (created) {
    assert.match(schema, /^product_search_test_[a-f0-9]{16}$/);
    await database.query(`DROP SCHEMA "${schema}" CASCADE`);
  }
  await database.end();
  if (previousConnection === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = previousConnection;
}
