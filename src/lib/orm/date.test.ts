import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, writeFile, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { Fields, Model } from "./index";
import { dateFromStorage, dateToStorage, dateProjection, formatCalendarDate } from "./date";
import { compileListDomain } from "./domain";
import { fieldColumn } from "./presentation";
import { compileColumnFilter, filterValueError } from "../list/filters";
import { cellValue } from "../list/transfer-file";
import { defineModule } from "../modules/define";
import { createRepository } from "../modules/repository";
import { generateModule, fieldExpression } from "./generator/generate";
import { repositoryFiles } from "./generator/bind";
import { fieldFromMetadata } from "../modules/fields";
import { trackedChanges, activityChangeSchema } from "./activity";
import type { Prisma } from "@/generated/prisma/client";
import { filterDescription } from "@/components/ui/list/filterInputs";

class CalendarFixture extends Model {
  name = Fields.Text({ required: true });
  day = Fields.Date({ tracking: true });
  requiredDay = Fields.Date({ required: true, default: "2024-02-29" });
  instant = Fields.DateTime();
}
const fixture = defineModule({ id: "calendartest", name: "Calendar", icon: "calendar", models: { record: CalendarFixture } });

test("Date validates real calendar days and never coerces timestamps, numbers or Date objects", () => {
  const optional = Fields.Date(), required = Fields.Date({ required: true });
  for (const day of ["0001-01-01", "2024-02-29", "2011-12-30", "9999-12-31"]) assert.equal(required.schema.parse(day), day);
  for (const input of ["0000-01-01", "2023-02-29", "2026-02-30", "2026-13-01", "2026-1-01", "2026-12-04T00:00:00.000Z", 0, new Date()]) assert.equal(required.schema.safeParse(input).success, false, String(input));
  for (const input of [null, ""]) { assert.equal(optional.schema.parse(input), null); assert.equal(required.schema.safeParse(input).success, false); }
  assert.equal(Fields.Date({ default: "2024-02-29" }).createDefault(), "2024-02-29");
  assert.throws(() => Fields.Date({ default: "2023-02-29" }));
  assert.throws(() => Fields.Date({ groupable: true }));
  assert.equal(fieldFromMetadata(required.metadata).schema.parse("2026-12-04"), "2026-12-04");
});

test("storage, labels and nested projections conserve calendar days across timezones", () => {
  const previous = process.env.TZ;
  try {
    for (const zone of ["UTC", "America/Mexico_City", "Pacific/Kiritimati", "Pacific/Apia"]) {
      process.env.TZ = zone;
      for (const day of ["0001-01-01", "2011-12-30", "2024-02-29", "2026-12-04", "9999-12-31"]) {
        assert.equal(dateFromStorage(dateToStorage(day)), day);
      }
      assert.match(formatCalendarDate("2011-12-30"), /30.*2011/);
      const row = { id: "1", parent: { a: dateToStorage("2024-02-29"), b: dateToStorage("2026-12-04") } };
      const projected = dateProjection(row, ["parent.a", "parent.b", "omitted"]);
      assert.deepEqual(projected.parent, { a: "2024-02-29", b: "2026-12-04" });
      assert.ok(row.parent.a instanceof Date);
      assert.equal(Object.hasOwn(projected, "omitted"), false);
    }
  } finally { if (previous === undefined) delete process.env.TZ; else process.env.TZ = previous; }
  assert.throws(() => dateFromStorage(new Date("2026-12-04T12:00:00Z")));
  assert.throws(() => dateToStorage("2026-02-30"));
  assert.equal(dateFromStorage(null), null);
});

test("calendar list filters, domains, transfer and history retain date-only contracts", () => {
  const metadata = Fields.Date({ tracking: true }).metadata;
  assert.equal(fieldColumn("day", metadata).type, "calendar");
  assert.deepEqual(compileColumnFilter("calendar", { field: "day", operator: "between", value: "2024-02-29", to: "2026-12-04" }), { day: { gte: dateToStorage("2024-02-29"), lte: dateToStorage("2026-12-04") } });
  assert.ok(filterValueError("calendar", { field: "day", operator: "eq", value: "2026-12-04T00:00:00Z" }));
  assert.ok(filterValueError("calendar", { field: "day", operator: "between", value: "2026-12-04", to: "2024-02-29" }));
  assert.match(filterDescription("calendar", { field: "day", operator: "eq", value: "2026-12-04" }), /4.*2026/);
  assert.match(filterDescription("calendar", { field: "day", operator: "eq", value: "2026-02-30" }), /Fecha inválida/);
  assert.deepEqual(compileListDomain({ day: metadata }, [{ field: "day", operator: "eq", value: "2026-12-04" }]), { AND: [{ day: { equals: dateToStorage("2026-12-04") } }] });
  assert.throws(() => compileListDomain({ day: metadata }, [{ field: "day", operator: "eq", value: "2026-02-30" }]));
  assert.equal(cellValue("2026-12-04", "date"), "2026-12-04");
  for (const input of [new Date("2026-12-04T00:00:00Z"), 46360, "2026-12-04T00:00:00Z", "2026-02-30"]) assert.throws(() => cellValue(input, "date"));
  assert.equal(cellValue("2026-12-04", "datetime"), "2026-12-04T00:00:00.000Z");
  const changes = trackedChanges({ day: metadata }, { day: "2024-02-29" }, { day: "2026-12-04" });
  assert.equal(activityChangeSchema.parse(changes[0]).type, "date");
});

test("generation distinguishes SQL DATE from timestamps and maps both adapter directions", () => {
  const files = generateModule(fixture.profile.module, { schema: 'datasource db {\n provider = "postgresql"\n}\nmodel User {\n id String @id\n}', owners: {} });
  assert.match(files["schema.preview.prisma"], /day DateTime\? @db.Date/);
  assert.match(files["schema.preview.prisma"], /requiredDay DateTime @default\("2024-02-29T00:00:00.000Z"\) @map\("required_day"\) @db.Date/);
  assert.match(files["schema.preview.prisma"], /instant DateTime\? @db.Timestamptz\(3\)/);
  assert.match(fieldExpression(Fields.Date().metadata), /Fields.Date\(/);
  const binding = Object.values(repositoryFiles(fixture.profile.module))[0];
  assert.match(binding, /day: dateFromStorage\(record.day\)/);
  assert.match(binding, /day: dateToStorage\(values.day\)/);
  assert.match(binding, /dateProjection/);
});

test("declarative repository writes UTC date objects and reads date-only values", async () => {
  const entry = fixture.models[0];
  const row = { id: "row", updatedAt: new Date("2026-12-04T18:00:00Z"), name: "Fixture", day: dateToStorage("2026-12-04"), requiredDay: dateToStorage("2024-02-29"), instant: new Date("2026-12-04T18:00:00Z") };
  let written: Record<string, unknown> | undefined;
  const tx = { [entry.delegate]: { create: async (args: { data: Record<string, unknown> }) => { written = args.data; return row; }, findUnique: async () => row, findMany: async () => [row] } } as unknown as Prisma.TransactionClient;
  const repository = createRepository<{ name: string; day: string | null; requiredDay: string; instant: string | null }>(entry, fixture.profile.module);
  const created = await repository.create(tx, { name: "Fixture", day: "2026-12-04", requiredDay: "2024-02-29", instant: "2026-12-04T18:00:00.000Z" }, "actor");
  assert.equal((written!.day as Date).toISOString(), "2026-12-04T00:00:00.000Z");
  assert.equal(created.day, "2026-12-04");
  assert.equal(created.instant, "2026-12-04T18:00:00.000Z");
  assert.equal((await repository.read(tx, "row"))?.requiredDay, "2024-02-29");
});

test("generated adapter executes date conversion without changing timestamp values", async () => {
  const root = await mkdtemp(join(tmpdir(), "lite-erp-calendar-binding-"));
  try {
    await writeFile(join(root, "package.json"), '{"type":"module"}');
    await symlink(join(process.cwd(), "node_modules"), join(root, "node_modules"), "dir");
    const source = Object.values(repositoryFiles(fixture.profile.module))[0];
    const path = join(root, "store.ts");
    await writeFile(path, source);
    const repository = (await import(pathToFileURL(path).href))[`${fixture.models[0].contract.name}Repository`];
    const row = { id: "row", updatedAt: new Date("2026-12-04T18:00:00Z"), name: "Fixture", day: dateToStorage("2026-12-04"), requiredDay: dateToStorage("2024-02-29"), instant: new Date("2026-12-04T18:00:00Z") };
    let written: Record<string, unknown> = {};
    const tx = { [fixture.models[0].delegate]: { create: async (args: { data: Record<string, unknown> }) => { written = args.data; return row; }, findUnique: async () => row, findMany: async () => [row] } };
    const saved = await repository.create(tx, { name: "Fixture", day: "2026-12-04", requiredDay: "2024-02-29", instant: "2026-12-04T18:00:00.000Z" }, "actor");
    assert.equal((written.day as Date).toISOString(), "2026-12-04T00:00:00.000Z");
    assert.equal(saved.requiredDay, "2024-02-29");
    assert.equal(saved.instant, "2026-12-04T18:00:00.000Z");
    const rows = await repository.lookup(tx, { fields: ["id", "day", "requiredDay"], where: {}, skip: 0, take: 10 });
    assert.equal(rows[0].day, "2026-12-04");
    assert.equal(rows[0].requiredDay, "2024-02-29");
  } finally { await rm(root, { recursive: true, force: true }); }
});
