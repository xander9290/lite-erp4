import assert from "node:assert/strict";
import test from "node:test";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { Model, defineModel } from "./model";
import { action } from "./decorators";
import { Fields } from "./fields";
import { unboundRepository } from "./repository";
import { createModelService } from "./service";
import { defineModule } from "../modules/define";

class Document extends Model {
  name = Fields.Text({ required: true });
  state = Fields.Selection([{ value: "a", label: "A" }, { value: "b", label: "B" }], { required: true });
  @action({ label: "Lote" }) batch() { return { state: "b" }; }
  @action({ label: "Normal" }) normal() { return { state: "b" }; }
}
const actor = { id: "actor", sessionVersion: 0 };
function fixture(documentTimeoutMs?: number) {
  const model = defineModel(Document, { name: "DeadlineDocument", table: "deadline_documents", documentTimeoutMs });
  let stored = { id: "one", revision: "2026-12-07T00:00:00.000Z", name: "Count", state: "a" as "a" | "b" };
  const options: unknown[] = [];
  const tx = { recordActivity: { create: async () => undefined } } as unknown as Prisma.TransactionClient;
  const prisma = { $transaction: async (run: (tx: Prisma.TransactionClient) => Promise<unknown>, selected: unknown) => { options.push(selected); return run(tx); } } as unknown as PrismaClient;
  const service = createModelService(model, {
    ...unboundRepository<ReturnType<typeof model.parse>>(),
    read: async () => ({ ...stored }), count: async () => 1,
    update: async (_tx, _id, _revision, values) => { stored = { ...stored, ...values, revision: "2026-12-07T00:00:01.000Z" }; return { ...stored }; },
  }, { authorize: async () => undefined, list: { fields: ["name", "state"], searchFields: ["name"] }, kanban: { field: "state", transitions: [{ from: "a", to: "b", action: "batch" }] } });
  return { service, prisma, options, stored: () => stored };
}

test("server document deadlines cover saves and actions; omitted keeps Prisma defaults", async () => {
  for (const timeout of [15000, undefined]) for (const operation of ["save", "action"]) {
    const f = fixture(timeout);
    const result = operation === "save" ? await f.service.save(f.prisma, actor, { ...f.stored(), name: "Counted" }) : await f.service.action(f.prisma, actor, { id: "one", revision: f.stored().revision, action: "batch" });
    assert.ok(result.ok, JSON.stringify(result));
    assert.deepEqual(f.options, [{ isolationLevel: "Serializable", ...(timeout === undefined ? {} : { timeout }) }]);
  }
  const f = fixture();
  const forged = await f.service.action(f.prisma, actor, { id: "one", revision: f.stored().revision, action: "normal", documentTimeoutMs: 30000 });
  assert.equal(forged.ok, false);
  assert.equal(f.options.length, 0);
  assert.equal(f.stored().state, "a");
});

test("Kanban applies the same declared deadline and still rejects an unauthorized route", async () => {
  const f = fixture(15000);
  assert.ok((await f.service.move(f.prisma, actor, { id: "one", revision: f.stored().revision, from: "a", to: "b" })).ok);
  assert.deepEqual(f.options, [{ isolationLevel: "Serializable", timeout: 15000 }]);
  const denied = await f.service.move(f.prisma, actor, { id: "one", revision: f.stored().revision, from: "b", to: "a" });
  assert.equal(denied.ok, false);
  assert.equal(f.stored().state, "b");
});

test("document transaction deadlines must be bounded integer milliseconds", () => {
  for (const documentTimeoutMs of [0, 999, 30001, NaN, Infinity, 1500.5]) {
    assert.throws(() => defineModel(Document, { name: "InvalidDeadline", table: "invalid_deadlines", documentTimeoutMs }), /documentTimeoutMs/);
  }
});

test("declarative modules carry their document deadline into the service contract", () => {
  const definition = defineModule({ id: "deadlines", name: "Deadlines", icon: "list", models: { document: { model: Document, documentTimeoutMs: 15000 } } });
  assert.equal(definition.models[0].contract.documentTimeoutMs, 15000);
});
