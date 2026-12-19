import assert from "node:assert/strict";
import test from "node:test";
import type { Prisma } from "@/generated/prisma/client";
import { accessCatalog, authorizeModel, withRelationRead } from "./engine";
import { declareAccess, type AccessSpec } from "./declare";
import { Fields } from "../orm/fields";
import type { DomainBuilder } from "../orm/domain-builder";

const catalog = accessCatalog();
const metadata = { companyId: Fields.Many2one("Company", { required: true }).metadata };
const spec: AccessSpec = {
  groups: { admin: "Administrador" },
  access: [{ group: "admin", models: ["warehouse", "source"], perms: "crud" }],
  rules: [{ id: "company", label: "Empresa activa", models: "warehouse", bypassAdmin: false, domain: d => d.eq("companyId", d.company.id) }],
};
const declared = declareAccess("scope", spec, { warehouse: metadata, source: {} });
for (const group of declared.groups) catalog.groups.set(group.id, group);
for (const grant of declared.grants) catalog.grants.set(grant.model, [grant]);
catalog.models.set("scope.warehouse", metadata);
catalog.models.set("scope.source", {});
catalog.rules.set("scope.warehouse", [...declared.rules]);
const actor = { id: "operator", sessionVersion: 1, company: { id: "b", name: "B", parentId: "root" } };

function fixture({ admin = false, companies = ["a", "b"], member = true, active = true }: { admin?: boolean; companies?: string[]; member?: boolean; active?: boolean } = {}) {
  let resolutions = 0;
  return { get resolutions() { return resolutions; }, tx: {
    user: { findUnique: async () => ({ active, isAdmin: admin, sessionVersion: 1 }) },
    accessUserGroup: { findMany: async () => member ? [{ groupId: "scope.admin" }] : [] },
    accessModelOverride: { findMany: async () => [] },
    accessRuleState: { findMany: async () => [] },
    companyCoreUser: { findUnique: async () => { resolutions++; return { companyCoreUserCompanyIdsLinkSourceRecords: companies.map(id => ({ target: { id, name: id, code: id, parentId: "root", active: true, parent: { name: "Root" } } })) }; } },
  } as unknown as Prisma.TransactionClient };
}

test("active company rules constrain every operation, including opted-in superusers", async () => {
  for (const admin of [false, true]) for (const operation of ["read", "create", "write", "unlink"] as const) {
    const mock = fixture({ admin });
    assert.deepEqual(await authorizeModel(mock.tx, actor, "scope.warehouse", operation), { AND: [{ AND: [{ companyId: { equals: "b" } }] }] });
    assert.equal(mock.resolutions, 1);
  }
  const mock = fixture({ admin: true, companies: [] });
  assert.equal(await authorizeModel(mock.tx, actor, "scope.source", "read"), undefined, "ordinary superuser bypass remains unchanged");
  assert.equal(mock.resolutions, 0, "ordinary rules do not require Company tables");
});

test("rules revalidate company assignments instead of trusting the actor snapshot", async () => {
  for (const admin of [false, true]) {
    await assert.rejects(authorizeModel(fixture({ admin, companies: [] }).tx, actor, "scope.warehouse", "read"), /Selecciona una empresa/);
    await assert.rejects(authorizeModel(fixture({ admin }).tx, { ...actor, company: null }, "scope.warehouse", "read"), /Selecciona una empresa/);
    assert.deepEqual(await authorizeModel(fixture({ admin, companies: ["a"] }).tx, actor, "scope.warehouse", "read"), { AND: [{ AND: [{ companyId: { equals: "a" } }] }] }, "one remaining branch follows the existing auto-selection contract");
  }
  await assert.rejects(authorizeModel(fixture({ active: false }).tx, actor, "scope.warehouse", "read"), /sesión/);
  await assert.rejects(authorizeModel(fixture({ member: false }).tx, actor, "scope.warehouse", "read"), /permiso/);
  const relational = fixture({ member: false, admin: true });
  await withRelationRead(relational.tx, actor, "scope.source", "scope.warehouse", async () => {
    assert.ok(await authorizeModel(relational.tx, actor, "scope.warehouse", "read"));
  });
});

test("company remains required inside OR/NOT; draft/record references are invalid in rules", async () => {
  const original = catalog.rules.get("scope.warehouse")!;
  const replace = (domain: typeof original[number]["domain"]) => catalog.rules.set("scope.warehouse", [{ ...original[0], domain }]);
  try {
    replace(d => d.any(d.all(), d.not(d.eq("companyId", d.company.id))));
    await assert.rejects(authorizeModel(fixture().tx, { ...actor, company: null }, "scope.warehouse", "read"), /Selecciona una empresa/);
    for (const domain of [(d: DomainBuilder) => d.eq("companyId", d.draft("companyId")), (d: DomainBuilder) => d.eq("id", d.record.id)]) {
      replace(domain);
      await assert.rejects(authorizeModel(fixture().tx, actor, "scope.warehouse", "read"), /borrador ni registro/);
    }
    replace(({ actor }) => [{ field: "companyId", operator: "eq", value: actor.id }]);
    const mock = fixture();
    assert.ok(await authorizeModel(mock.tx, actor, "scope.warehouse", "read"));
    assert.equal(mock.resolutions, 0, "existing actor callbacks still work without Company resolution");
  } finally { catalog.rules.set("scope.warehouse", original); }
  assert.throws(() => declareAccess("scope", { ...spec, rules: [{ ...spec.rules![0], groups: ["admin"] }] }, { warehouse: metadata, source: {} }), /regla global/);
});

test("a permissive group cannot widen the global company rule and resolution is local to each operation", async () => {
  const original = catalog.rules.get("scope.warehouse")!;
  try {
    catalog.rules.set("scope.warehouse", [original[0], { ...original[0], id: "scope.second" }, { ...original[0], id: "scope.all", groups: ["scope.admin"], bypassAdmin: undefined, domain: [] }]);
    const mock = fixture();
    const scope = await authorizeModel(mock.tx, actor, "scope.warehouse", "read");
    assert.deepEqual(scope, { AND: [{ AND: [{ companyId: { equals: "b" } }] }, { AND: [{ companyId: { equals: "b" } }] }] });
    assert.equal(mock.resolutions, 1, "one promise within this decision");
    await authorizeModel(mock.tx, actor, "scope.warehouse", "read");
    assert.equal(mock.resolutions, 2, "no cached company or grants across decisions");
  } finally { catalog.rules.set("scope.warehouse", original); }
});

test("superuser child reads and writes inherit the owner's non-bypassable company scope", async () => {
  catalog.models.set("scope.line", { warehouseId: Fields.Many2one("Warehouse", { required: true }).metadata });
  catalog.owners!.set("scope.line", { model: "scope.warehouse", relation: "warehouse" });
  try {
    for (const operation of ["read", "create", "write", "unlink"] as const) {
      const mock = fixture({ admin: true });
      const parentScope = await authorizeModel(mock.tx, actor, "scope.warehouse", "read");
      assert.deepEqual(await authorizeModel(mock.tx, actor, "scope.line", operation), { AND: [{ warehouse: { is: parentScope } }] });
    }
    await assert.rejects(authorizeModel(fixture({ admin: true, companies: [] }).tx, actor, "scope.line", "read"));
  } finally { catalog.models.delete("scope.line"); catalog.owners!.delete("scope.line"); }
});
