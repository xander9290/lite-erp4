import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import test from "node:test";
import { pendingMigrations, assertSyncSQL, syncApplication } from "./sync";
import { loadAppGenerationProfile } from "./profile";
import { imageUploadFiles } from "./image-uploads";
import { writeArtifacts } from "./write";

const sql = "CREATE TABLE example (id TEXT PRIMARY KEY);\n";
const file = { name: "20261111000000_example", sql };
const applied = { migration_name: file.name, checksum: createHash("sha256").update(sql).digest("hex"), finished_at: new Date(), rolled_back_at: null };

test("pending migrations include the whole project and reject edited/missing/failed history", () => {
  assert.deepEqual(pendingMigrations([file], []), [file]);
  assert.deepEqual(pendingMigrations([file], [applied]), []);
  assert.deepEqual(pendingMigrations([{ ...file, sql: sql.replaceAll("\n", "\r\n") }], [applied]), []);
  assert.throws(() => pendingMigrations([], [applied]), /Falta/);
  assert.throws(() => pendingMigrations([{ ...file, sql: sql.replace("TEXT", "INT") }], [applied]), /modificó/);
  assert.throws(() => pendingMigrations([file], [{ ...applied, finished_at: null }]), /falló/);
  assert.deepEqual(pendingMigrations([file], [{ ...applied, finished_at: null, rolled_back_at: new Date() }]), [file]);
});

test("sync keeps destructive SQL on the manual path", () => {
  assert.doesNotThrow(() => assertSyncSQL(sql));
  for (const sql of ["DROP TABLE test", "ALTER TABLE test DROP COLUMN name", "DROP INDEX foo", "TRUNCATE test", "DELETE FROM test"]) assert.throws(() => assertSyncSQL(sql), /manual/);
  assert.throws(() => assertSyncSQL('DROP TABLE "flota_fabricante";', "20261111042330_revert_fabricante_tutorial"), /20261111042330_revert_fabricante_tutorial.*manual/);
});

test("CLI rejects noninteractive writes, unsafe IDs and approval bypasses before starting", () => {
  for (const args of [["flota"], ["../flota", "--plan"], ["flota", "--yes"], ["flota", "--plan", "--plan"], ["flota", "--force"], ["flota", "--plan", "--force", "--force"]]) {
    const child = spawnSync(process.execPath, ["--conditions=react-server", "--import", "tsx", join(process.cwd(), "scripts/orm-sync.ts"), ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    assert.equal(child.status, 1); assert.match(child.stderr, /Uso:|interactiva/);
  }
});

test("runtime sync plan preserves optional generated upload files and never proposes their retirement", async () => {
  const project = process.cwd(), root = await mkdtemp(join(project, ".modules-test-sync-plan-"));
  try {
    await mkdir(join(root, "src/modules/example"), { recursive: true });
    await mkdir(join(root, "prisma/models"), { recursive: true });
    await symlink(join(project, "node_modules"), join(root, "node_modules"), process.platform === "win32" ? "junction" : "dir");
    await writeFile(join(root, "package.json"), '{"type":"module"}');
    await writeFile(join(root, "prisma/models/schema.prisma"), 'datasource db {\n provider = "postgresql"\n}\nmodel User {\n id String @id\n}\n');
    await writeFile(join(root, "prisma7.config.ts"), 'import {defineConfig} from "prisma/config"; export default defineConfig({schema:"prisma/models",datasource:{url:"postgresql://unused:unused@127.0.0.1:1/unused"}});');
    const registration = "export const modules = [];\n";
    await writeFile(join(root, "src/modules/index.ts"), registration);
    await writeFile(join(root, "src/modules/example/manifest.ts"), `import {Fields, Model} from ${JSON.stringify(join(project, "src/lib/orm/index"))};\nimport {defineModule} from ${JSON.stringify(join(project, "src/lib/modules/define"))};\nclass Item extends Model { name = Fields.Text(); }\nexport default defineModule({id:"example",name:"Example",icon:"list",models:{item:Item}});\n`);
    const profile = await loadAppGenerationProfile(root, "example"); assert.ok(profile?.runtime);
    const directory = join(root, "src/generated/orm/uploads/example"), files = imageUploadFiles(profile.module);
    await writeArtifacts(directory, "uploads-example", files);
    const manifest = await readFile(join(directory, "generation-manifest.json"), "utf8"), output: string[] = [];
    await syncApplication(root, "example", { plan: true, log: message => output.push(message), confirm: async () => { assert.fail("A source-only plan cannot request database approval."); } });
    assert.match(output.join("\n"), /Sin escrituras ni SQL aplicado/);
    assert.equal(await readFile(join(root, "src/modules/index.ts"), "utf8"), registration);
    assert.equal(await readFile(join(directory, "generation-manifest.json"), "utf8"), manifest);
    for (const [name, contents] of Object.entries(files)) assert.equal(await readFile(join(directory, name), "utf8"), contents);
    await assert.rejects(readFile(join(root, "prisma/models/orm-example.prisma")), { code: "ENOENT" });
  } finally { await rm(root, { recursive: true, force: true }); }
});
