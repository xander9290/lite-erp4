import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { parse } from "dotenv";
import { Client } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import type { ModelActor } from "../src/lib/orm/context";

// All fixtures and writes belong to this random schema; never mutate ERP data or migrations.
const variables = parse(await readFile(".env.local"));
const connectionString = process.env.DATABASE_URL ?? variables.DATABASE_URL;
assert.ok(connectionString, "Configura la base de desarrollo.");
const schema = `inventory_company_test_${randomBytes(8).toString("hex")}`;
const previousConnection = process.env.DATABASE_URL;
const temporaryUrl = new URL(connectionString);
temporaryUrl.searchParams.set("schema", schema);
process.env.DATABASE_URL = temporaryUrl.toString();
const database = new Client({ connectionString });
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }, { schema }) });
let sharedClient: PrismaClient | undefined;
let created = false;
try {
  const diff = spawnSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "diff", "--config", "prisma7.config.ts", "--from-empty", "--to-schema", "prisma/models", "--script"], { encoding: "utf8", env: { ...process.env, DATABASE_URL: connectionString } });
  assert.equal(diff.status, 0, "No se pudo generar el esquema temporal.");
  const sql = diff.stdout.replace(/^CREATE SCHEMA IF NOT EXISTS "public";\s*/m, "");
  assert.doesNotMatch(sql, /\bCREATE SCHEMA\b|"public"\./i);
  await database.connect();
  await database.query(`CREATE SCHEMA "${schema}"`);
  created = true;
  await database.query(`SET search_path TO "${schema}"`);
  await database.query(sql);

  const root = await prisma.companyCompany.create({ data: { name: "Matriz", code: "ROOT" } });
  const a = await prisma.companyCompany.create({ data: { name: "Sucursal A", code: "A", parentId: root.id } });
  const b = await prisma.companyCompany.create({ data: { name: "Sucursal B", code: "B", parentId: root.id } });
  const { modelService, withActor } = await import("../src/lib/modules/registry");
  sharedClient = (await import("../src/lib/prisma")).prisma;
  const service = modelService("inventory.warehouse");
  const locationService = modelService("inventory.location");
  const state = { query: "", page: 1, pageSize: 25, sort: "id", direction: "asc", filters: [] };
  const values = (companyId: string, code: string) => ({ name: `Almacén ${code}`, code, companyId, active: true });

  for (const superuser of [false, true]) {
    const user = await prisma.user.create({ data: { login: `inventory_test_${superuser}`, name: "Operador temporal", password: "test-hash", isAdmin: superuser } });
    if (!superuser) await prisma.accessUserGroup.create({ data: { userId: user.id, groupId: "inventory.admin" } });
    const companion = await prisma.companyCoreUser.create({ data: { recordId: user.id, companyCoreUserCompanyIdsLinkSourceRecords: { create: [{ targetId: a.id }, { targetId: b.id }] } } });
    const actor: ModelActor = { id: user.id, sessionVersion: 0, company: { id: a.id, name: a.name, parentId: root.id } };
    const switched: ModelActor = { ...actor, company: { id: b.id, name: b.name, parentId: root.id } };
    const suffix = superuser ? "S" : "U";
    const hidden = await prisma.inventoryWarehouse.create({ data: values(b.id, `${suffix}HID`) });
    const save = await service.save(prisma, actor, values(a.id, `${suffix}OK`));
    assert.ok(save.ok, save.ok ? "" : save.error);
    const own = save.values;
    assert.equal(await prisma.inventoryLocation.count({ where: { warehouseId: own.id } }), 1, "active warehouse creates exactly one default location");

    const inactive = await service.save(prisma, actor, { ...values(a.id, `${suffix}OFF`), active: false });
    assert.ok(inactive.ok, inactive.ok ? "" : inactive.error);
    const defaults = await prisma.inventoryLocation.findMany({ where: { warehouseId: inactive.values.id } });
    assert.equal(defaults.length, 1, "inactive warehouse also creates exactly one default location");
    assert.equal(defaults[0].name, `Existencias · ${suffix}OFF`);
    assert.equal(defaults[0].type, "internal");
    assert.equal(defaults[0].companyId, a.id);
    assert.equal(defaults[0].active, true, "location activity is independent of warehouse activity");
    const renamedInactive = await service.save(prisma, actor, { ...inactive.values, name: "Edited inactive warehouse" });
    assert.ok(renamedInactive.ok, renamedInactive.ok ? "" : renamedInactive.error);
    assert.equal(await prisma.inventoryLocation.count({ where: { warehouseId: inactive.values.id } }), 1, "editing does not duplicate default locations");
    const location = await locationService.read(prisma, actor, defaults[0].id);
    assert.ok(location.ok && location.values, location.ok ? "Missing location values" : location.error);
    const editedLocation = await locationService.save(prisma, actor, { ...location.values, name: "Edited location in inactive warehouse" });
    assert.ok(editedLocation.ok, editedLocation.ok ? "" : editedLocation.error);

    if (!superuser) {
      const beforeWarehouse = await prisma.inventoryWarehouse.count();
      const beforeLocation = await prisma.inventoryLocation.count();
      const beforeActivity = await prisma.recordActivity.count();
      const override = await prisma.accessModelOverride.create({ data: { groupId: "inventory.admin", model: "inventory.location", create: false, read: true, write: true, unlink: true } });
      try {
        const rejected = await service.save(prisma, actor, { ...values(a.id, "DENIED"), active: false });
        assert.equal(rejected.ok, false, "default creation respects Location create permissions");
        assert.equal(await prisma.inventoryWarehouse.count(), beforeWarehouse, "failed location creation rolls back the new warehouse");
        assert.equal(await prisma.inventoryLocation.count(), beforeLocation);
        assert.equal(await prisma.recordActivity.count(), beforeActivity, "rollback leaves no creation history");
      } finally {
        await prisma.accessModelOverride.delete({ where: { groupId_model: { groupId: override.groupId, model: override.model } } });
      }
    }
    assert.ok((await service.read(prisma, actor, own.id)).ok);
    assert.equal((await service.read(prisma, actor, hidden.id)).ok, false, "direct ID cannot cross the active branch, including superuser");
    assert.ok((await service.read(prisma, switched, hidden.id)).ok, "switching context permits the other branch");
    assert.equal((await service.read(prisma, switched, own.id)).ok, false);

    const list = await withActor(actor, () => service.list(prisma, actor, state, {})); // deliberately omit the screen domain
    assert.ok(list.ok, list.ok ? "" : list.error);
    assert.ok(list.data.rows.length > 0);
    assert.ok(list.data.rows.every(row => row.companyId === a.id), "record rule remains without the screen filter");
    const lookup = await service.lookup(prisma, actor, { ids: [own.id, hidden.id] });
    assert.ok(lookup.ok, lookup.ok ? "" : lookup.error);
    assert.deepEqual(lookup.items.map(item => item.value), [own.id]);
    assert.equal((await service.activity(prisma, actor, { id: hidden.id })).ok, false);
    assert.equal((await service.addNote(prisma, actor, { id: hidden.id, body: "Hidden note", requestId: randomUUID() })).ok, false);

    const count = await prisma.inventoryWarehouse.count();
    assert.equal((await service.save(prisma, actor, values(b.id, `${suffix}BAD`))).ok, false, "create cannot forge companyId");
    assert.equal((await service.save(prisma, actor, { ...own, companyId: b.id })).ok, false, "cannot move a visible warehouse out of scope");
    assert.equal((await service.save(prisma, actor, { ...values(b.id, `${suffix}HID`), id: hidden.id, revision: hidden.updatedAt.toISOString(), name: "Forbidden" })).ok, false, "cannot edit a foreign ID");
    assert.equal(await prisma.inventoryWarehouse.count(), count);
    assert.equal((await prisma.inventoryWarehouse.findUniqueOrThrow({ where: { id: own.id } })).companyId, a.id);
    assert.equal((await prisma.inventoryWarehouse.findUniqueOrThrow({ where: { id: hidden.id } })).name, hidden.name);
    const editable = await service.save(prisma, actor, { ...own, name: "Edited in active company" });
    assert.ok(editable.ok, editable.ok ? "" : editable.error);
    // This fixture deliberately has no locations: FK Restrict must not mask the scope check.
    const deletable = await prisma.inventoryWarehouse.create({ data: values(a.id, `${suffix}DEL`) });
    const mixedDelete = await service.remove(prisma, actor, [{ id: deletable.id, revision: deletable.updatedAt.toISOString() }, { id: hidden.id, revision: hidden.updatedAt.toISOString() }]);
    assert.equal(mixedDelete.ok, false);
    assert.ok(await prisma.inventoryWarehouse.findUnique({ where: { id: deletable.id } }), "mixed batch rolls back entirely");
    assert.equal((await service.remove(prisma, switched, [{ id: hidden.id, revision: hidden.updatedAt.toISOString() }])).ok, true);

    const none = { ...actor, company: null };
    assert.equal((await service.read(prisma, none, own.id)).ok, false);
    assert.equal((await withActor(none, () => service.list(prisma, none, state))).ok, false);
    assert.equal((await service.save(prisma, none, values(a.id, `${suffix}NONE`))).ok, false);
    await prisma.companyCoreUserCompanyIdsLink.deleteMany({ where: { sourceId: companion.id } });
    assert.equal((await service.read(prisma, actor, own.id)).ok, false, "revoked assignments invalidate the previous actor snapshot");
    assert.equal((await service.remove(prisma, actor, [{ id: own.id, revision: editable.values.revision }])).ok, false);
    await prisma.companyCoreUserCompanyIdsLink.createMany({ data: [{ sourceId: companion.id, targetId: a.id }, { sourceId: companion.id, targetId: b.id }] });
    await prisma.companyCompany.update({ where: { id: a.id }, data: { active: false } });
    assert.equal((await service.read(prisma, actor, own.id)).ok, false, "inactive branch is revalidated, selecting only the remaining valid branch");
    await prisma.companyCompany.update({ where: { id: a.id }, data: { active: true } });
  }
  console.log("Inventory company integration passed: active/inactive warehouse default location, no duplicates, independent activity, permission rollback, company scope, writes, switching and revocation, including superuser.");
} finally {
  await prisma.$disconnect();
  await sharedClient?.$disconnect();
  if (created) {
    assert.match(schema, /^inventory_company_test_[a-f0-9]{16}$/);
    await database.query(`DROP SCHEMA "${schema}" CASCADE`);
  }
  await database.end();
  if (previousConnection === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = previousConnection;
}
