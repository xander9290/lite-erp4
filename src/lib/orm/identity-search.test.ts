import assert from "node:assert/strict";
import test from "node:test";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { Model, defineModel } from "./model";
import type { DisplayRecord } from "./typed-display";
import type { FieldRestrictions } from "../access/element-policy";
import { Fields } from "./fields";
import { defineModule } from "../modules/define";
import { createModelService } from "./service";
import { unboundRepository } from "./repository";
import { modelCollection } from "../modules/collection";
import type { ModelClientConfig } from "../modules/config";
import { columnFilterOperators, isListFilterShape } from "../list/filters";
import { normalizeListState, patchListParams } from "../list/state";

class Item extends Model {
  name = Fields.Text({ required: true });
  sku = Fields.Text({ required: true });
  active = Fields.Boolean({ default: true });
  readonly displayFields = ["sku", "name"];
  readonly identitySearchFields = ["sku", "name"];
  displayName(record: DisplayRecord<Item, "sku" | "name">) { return `[${record.sku}] ${record.name}`; }
}
const model = defineModel(Item, { name: "IdentityItem", table: "identity_items" });
const state = { query: "", page: 1, pageSize: 10, sort: "id", direction: "asc", filters: [] };
const actor = { id: "operator", sessionVersion: 0 };

function fixture(hidden = false, optIn = true) {
  const restrictions: FieldRestrictions = hidden ? { sku: { noRead: true, noWrite: true, invisible: true, readOnly: true } } : {};
  const queries: Record<string, unknown>[] = [];
  const tx = {} as Prisma.TransactionClient;
  const prisma = { $transaction: async (run: (tx: Prisma.TransactionClient) => Promise<unknown>) => run(tx) } as unknown as PrismaClient;
  const contract = optIn ? model : { ...model, identitySearchFields: undefined };
  const service = createModelService(contract, {
    ...unboundRepository<ReturnType<typeof model.parse>>(),
    count: async (_tx, where) => { queries.push(where); return 1; },
    list: async () => [{ id: "one", name: "Taladro", sku: "TAL-001", active: true }],
    lookup: async () => [{ id: "one", name: "Taladro", sku: "TAL-001" }],
  }, {
    list: { fields: ["name", "sku", "active"], searchFields: ["sku", "name"], filterable: ["name", "sku", "active"] },
    authorize: async () => ({ active: true }),
    elementAccess: async () => ({ fields: restrictions, blockedActions: [], canRead: fields => !hidden || !fields.includes("sku") }),
  });
  return { service, prisma, queries };
}

test("identity search validates local public Text fields and a single shared search policy", () => {
  const entry = defineModule({ id: "identity", name: "Identity", icon: "boxes", models: { item: Item } }).models[0];
  assert.deepEqual(entry.list.searchFields, ["sku", "name"]);
  for (const fields of [[], ["name", "name"], ["unknown"], ["active"], ["parent.name"]]) {
    class Invalid extends Item { readonly identitySearchFields = fields; }
    assert.throws(() => defineModel(Invalid, { name: "InvalidIdentity", table: "invalid_identity" }), /identitySearchFields/);
  }
  class Private extends Item { sku = Fields.Text({ sensitive: true, required: true }); readonly displayFields = ["name"]; }
  assert.throws(() => defineModel(Private, { name: "PrivateIdentity", table: "private_identity" }), /identitySearchFields/);
  assert.throws(() => defineModule({ id: "identity", name: "Identity", icon: "boxes", models: { item: { model: Item, list: { searchFields: ["name"] } } } }), /mismos identitySearchFields/);
});

test("identity contains ORs approved fields inside authorization, while raw Name/SKU retain their field", async () => {
  const f = fixture();
  const filter = { field: "name", operator: "contains", value: "-001", identity: true };
  const result = await f.service.list(f.prisma, actor, { ...state, filters: [filter, { field: "active", operator: "eq", value: "true" }] });
  assert.ok(result.ok, JSON.stringify(result));
  assert.deepEqual(f.queries[0], { AND: [{ active: true }, { OR: [{ sku: { contains: "-001", mode: "insensitive" } }, { name: { contains: "-001", mode: "insensitive" } }] }, { active: true }] });
  if (result.ok) assert.equal(result.data.rows[0].$displayName, "[TAL-001] Taladro");
  for (const field of ["name", "sku"]) {
    const raw = fixture();
    assert.ok((await raw.service.list(raw.prisma, actor, { ...state, filters: [{ field, operator: "contains", value: "001" }] })).ok);
    assert.deepEqual(raw.queries[0], { AND: [{ active: true }, { [field]: { contains: "001", mode: "insensitive" } }] });
  }
});

test("general search and lookup use the same literal substring and resolve canonical identity by ID", async () => {
  const f = fixture();
  assert.ok((await f.service.list(f.prisma, actor, { ...state, query: "tal-001" })).ok);
  const lookup = await f.service.lookup(f.prisma, actor, { query: "tal-001" });
  assert.ok(lookup.ok, JSON.stringify(lookup));
  assert.deepEqual(f.queries[0], f.queries[1]);
  if (lookup.ok) assert.equal(lookup.items[0].label, "[TAL-001] Taladro");
  const resolved = await f.service.lookup(f.prisma, actor, { id: "one" });
  assert.ok(resolved.ok && resolved.items[0].value === "one");
});

test("hidden dependencies and forged operators/fields never run data queries; legacy models reject identity", async () => {
  const filters = [
    { field: "name", operator: "eq", identity: true, value: "001" },
    { field: "sku", operator: "contains", identity: true, value: "001" },
    { field: "name", operator: "contains", identity: true, value: "001", fields: ["secret"] },
  ];
  for (const filter of filters) {
    const f = fixture();
    assert.equal((await f.service.list(f.prisma, actor, { ...state, filters: [filter] })).ok, false);
    assert.equal(f.queries.length, 0);
  }
  const f = fixture(true);
  assert.equal((await f.service.list(f.prisma, actor, { ...state, filters: [{ field: "name", operator: "contains", value: "001", identity: true }] })).ok, false);
  assert.equal((await f.service.list(f.prisma, actor, { ...state, query: "001" })).ok, false);
  assert.equal((await f.service.lookup(f.prisma, actor, { query: "001" })).ok, false);
  assert.equal(f.queries.length, 0);
  const legacy = fixture(false, false);
  assert.equal((await legacy.service.list(legacy.prisma, actor, { ...state, filters: [{ field: "name", operator: "contains", value: "001", identity: true }] })).ok, false);
  assert.ok((await legacy.service.list(legacy.prisma, actor, { ...state, filters: [{ field: "name", operator: "eq", value: "Taladro" }] })).ok);
});

test("client enables only identity contains, preserves raw override and round-trips URL markers", () => {
  const entry = defineModule({ id: "identity", name: "Identity", icon: "boxes", models: { item: Item } }).models[0];
  const config: ModelClientConfig = { id: entry.id, key: entry.key, module: entry.module, moduleName: "Identity", name: entry.contract.name, label: entry.label, route: entry.route, fields: entry.metadata, preview: {}, related: [], reactionRules: [], lookups: {}, actions: [], view: "list", identitySearchFields: entry.contract.identitySearchFields, list: { ...entry.list, sortable: [], filterable: ["name", "sku"], groupable: [] } };
  const projected = modelCollection(config);
  assert.equal(projected.columns.find(column => column.field === "name")?.identityFilter, true);
  assert.equal(projected.columns.find(column => column.field === "sku")?.identityFilter, undefined);
  assert.equal(modelCollection(config, [{ field: "name", displayName: false }]).columns[0].identityFilter, undefined);
  assert.deepEqual(columnFilterOperators("text", false, true), ["contains"]);
  const hidden = modelCollection({ ...config, fieldAccess: { sku: { noRead: true, noWrite: true, invisible: true, readOnly: true } } });
  assert.equal(hidden.columns.find(column => column.field === "name")?.filterable, false);
  const filter = { field: "name", operator: "contains", identity: true as const, value: "001" };
  assert.ok(isListFilterShape(filter));
  assert.equal(isListFilterShape({ ...filter, identity: false }), false);
  const parsed = normalizeListState({ model: config.name, columns: projected.columns, searchFields: config.list.searchFields }, { ...state, filters: JSON.stringify([filter]) });
  const params = patchListParams("", parsed);
  assert.deepEqual(JSON.parse(new URLSearchParams(params).get("filters")!), [filter]);
});
