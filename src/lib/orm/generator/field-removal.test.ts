import assert from "node:assert/strict";
import test from "node:test";
import { assertReviewedFieldRemovalSQL, reviewedFieldRemoval } from "./field-removal";

const before = `enum EntryTypeEnum {
  internal
  external
  @@map("entry_type")
}
model Entry {
  id String @id
  name String
  type EntryTypeEnum @default(internal)
  @@map("entries")
}
`;
const after = `model Entry {
  id String @id
  name String
  @@map("entries")
}
`;
const removal = { model: "Entry", field: "type" };

test("reviewed removal permits only the selected scalar and its unused enum", () => {
  const plan = reviewedFieldRemoval(before, after, removal);
  assert.equal(plan.sql, 'ALTER TABLE "entries" DROP COLUMN "type";\nDROP TYPE "entry_type";');
  assertReviewedFieldRemovalSQL(`-- AlterTable\n${plan.sql.replace("DROP COLUMN", "DROP COLUMN    ")}\n`, plan.sql);
  assert.throws(() => assertReviewedFieldRemovalSQL(`${plan.sql}\nDROP TABLE "entries";`, plan.sql), /ajenos/);
  assert.throws(() => assertReviewedFieldRemovalSQL(plan.sql.replace('"type"', '"name"'), plan.sql), /ajenos/);
  assert.throws(() => reviewedFieldRemoval(before, after.replace("name String", "name Int"), removal), /sólo el campo/);
  assert.throws(() => reviewedFieldRemoval(before, after.replace("name String\n", ""), removal), /sólo el campo/);
});

test("reviewed removal rejects indexed, reserved, related and missing fields", () => {
  assert.throws(() => reviewedFieldRemoval(before.replace("@@map(\"entries\")", "@@index([type])\n@@map(\"entries\")"), after, removal), /otra declaración/);
  assert.throws(() => reviewedFieldRemoval(before.replace("@default(internal)", "@default(internal) @unique"), after, removal), /sin índices/);
  assert.throws(() => reviewedFieldRemoval(before, after, { ...removal, field: "id" }), /campo de negocio/);
  assert.throws(() => reviewedFieldRemoval(before, after, { ...removal, field: "unknown" }), /escalar/);
  assert.throws(() => reviewedFieldRemoval(before.replace("type EntryTypeEnum @default(internal)", "type Entry? @relation(fields: [name], references: [id])"), after, removal), /sin índices/);
  assert.throws(() => reviewedFieldRemoval(before.replace("type EntryTypeEnum @default(internal)", "type Entry[]"), after, removal), /escalar/);
  assert.throws(() => reviewedFieldRemoval(before, after, { model: "Other", field: "type" }), /modelo instalado/);
});

test("mapped scalars and shared enums preserve everything outside the field", () => {
  const scalar = 'model Entry {\n id String @id\n note String? @map("old_note")\n @@map("entries")\n}\n';
  assert.equal(reviewedFieldRemoval(scalar, scalar.replace(' note String? @map("old_note")\n', ""), { model: "Entry", field: "note" }).sql, 'ALTER TABLE "entries" DROP COLUMN "old_note";');
  const shared = before + 'model Other {\n id String @id\n type EntryTypeEnum\n}\n';
  const retained = shared.replace("  type EntryTypeEnum @default(internal)\n", "");
  assert.equal(reviewedFieldRemoval(shared, retained, removal).retiredEnum, undefined);
  assert.throws(() => reviewedFieldRemoval(shared, after + 'model Other {\n id String @id\n type EntryTypeEnum\n}\n', removal), /consumidores/);
});
