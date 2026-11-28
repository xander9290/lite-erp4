import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { parse } from "dotenv";
import { Client } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { registeredModules } from "../src/lib/modules/installed";
import { createRepository } from "../src/lib/modules/repository";
import provider from "../src/modules/company/session";
import { compileCollectionDomain } from "../src/lib/orm/domain";

// Only a random temporary schema is created/removed. No ERP records or migrations are changed.
const variables = parse(await readFile(".env.local"));
const connectionString = process.env.DATABASE_URL ?? variables.DATABASE_URL;
assert.ok(connectionString, "Configura la base de desarrollo.");
const schema = `company_session_test_${randomBytes(8).toString("hex")}`;
const previousConnection = process.env.DATABASE_URL;
const temporaryUrl = new URL(connectionString);
temporaryUrl.searchParams.set("schema", schema);
process.env.DATABASE_URL = temporaryUrl.toString();
const database = new Client({ connectionString });
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }, { schema }) });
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

  const admin = await prisma.user.create({ data: { login: "company_test_admin", name: "Admin", password: "test-hash", isAdmin: true } });
  const user = await prisma.user.create({ data: { login: "company_test_user", name: "Usuario", password: "test-hash" } });
  const root = await prisma.companyCompany.create({ data: { name: "Matriz", code: "ROOT" } });
  const a = await prisma.companyCompany.create({ data: { name: "Sucursal", code: "A", parentId: root.id } });
  const b = await prisma.companyCompany.create({ data: { name: "Sucursal", code: "B", parentId: root.id } });
  const models = registeredModules.flatMap(module => module.models);
  const entry = models.find(model => model.id === "core.user")!;
  const core = registeredModules.find(module => module.id === "core")!;
  const profile = { ...core.profile.module, models: models.map(model => ({ model: model.contract, clientFields: model.clientFields })) };
  const repository = createRepository(entry, profile, models, { creator: false, ...entry.declaration.repository });
  const { modelService } = await import("../src/lib/modules/registry");
  const service = modelService("core.user");
  const original = await prisma.$transaction(tx => repository.read(tx, user.id));
  const invalid = await service.save(prisma, { id: admin.id, sessionVersion: 0 }, { ...original!, companyIds: [root.id] });
  assert.equal(invalid.ok, false, "a root matrix must be rejected by the user service domain");
  const valid = await service.save(prisma, { id: admin.id, sessionVersion: 0 }, { ...original!, companyIds: [a.id] });
  assert.ok(valid.ok, valid.ok ? "" : valid.error);

  const assign = async (ids: string[]) => prisma.$transaction(async tx => {
    const before = await repository.read(tx, user.id);
    assert.ok(before);
    return repository.update(tx, user.id, before.revision, { ...before, companyIds: ids });
  });
  await assign([]);
  assert.equal((await prisma.$transaction(tx => provider.resolve(tx, user.id))).company, null);
  await assign([a.id]);
  assert.equal((await prisma.$transaction(tx => provider.resolve(tx, user.id))).company?.id, a.id);
  await assign([a.id, b.id]);
  assert.equal((await prisma.$transaction(tx => provider.resolve(tx, user.id))).company, null);
  assert.equal((await prisma.$transaction(tx => provider.resolve(tx, user.id, root.id))).company, null);
  assert.equal((await prisma.$transaction(tx => provider.resolve(tx, admin.id, b.id))).company, null, "admin also needs assignments");
  const selected = await prisma.$transaction(tx => provider.resolve(tx, user.id, b.id));
  assert.equal(selected.company?.id, b.id);
  await prisma.$transaction(async tx => {
    const predicate = await compileCollectionDomain(entry.metadata, d => d.eq("id", d.company.id), { tx, actor: { id: user.id, sessionVersion: 0, company: selected.company } });
    assert.deepEqual(predicate, { AND: [{ id: { equals: b.id } }] });
  });
  await assert.rejects(prisma.companyCompany.delete({ where: { id: b.id } }), /Foreign key constraint/);
  await prisma.companyCompany.update({ where: { id: b.id }, data: { active: false } });
  assert.equal((await prisma.$transaction(tx => provider.resolve(tx, user.id, b.id))).company?.id, a.id);
  await assign([]);
  assert.equal((await prisma.$transaction(tx => provider.resolve(tx, user.id, b.id))).company, null);
  const before = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
  await assert.rejects(prisma.$transaction(async tx => {
    const row = await repository.read(tx, user.id);
    await repository.update(tx, user.id, row!.revision, { ...row!, companyIds: [a.id] });
    throw new Error("rollback test");
  }), /rollback test/);
  assert.equal((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).updatedAt.toISOString(), before.updatedAt.toISOString());
  assert.equal((await prisma.$transaction(tx => provider.resolve(tx, user.id))).company, null);
  const saved = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
  assert.equal(saved.password, "test-hash");
  assert.equal(saved.sessionVersion, 0);
  console.log("Company session integration passed: native companion writes, selection, revocation, admin assignment, domains, Restrict and rollback.");
} finally {
  await prisma.$disconnect();
  if (created) {
    assert.match(schema, /^company_session_test_[a-f0-9]{16}$/);
    await database.query(`DROP SCHEMA "${schema}" CASCADE`);
  }
  await database.end();
  if (previousConnection === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = previousConnection;
}
