import assert from "node:assert/strict";
import test from "node:test";
import { Model, defineModel } from "./model";
import { Fields } from "./fields";
import { unboundRepository } from "./repository";
import { createModelService } from "./service";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import type { SessionCompany } from "../company/types";

test("list and custom domains use revalidated company and missing selection never queries data", async () => {
  const model = defineModel(class extends Model { name = Fields.Text(); companyId = Fields.Many2one("CompanyCompany"); }, { name: "CompanyDomainTest", table: "company_domain_test" });
  const tx = {} as Prisma.TransactionClient;
  const prisma = { $transaction: async (run: (tx: Prisma.TransactionClient) => unknown) => run(tx) } as unknown as PrismaClient;
  const actor = { id: "user", sessionVersion: 0, company: { id: "forged", name: "Forged", parentId: "root" } };
  const state = { query: "", page: 1, pageSize: 10, sort: "id", direction: "asc", filters: [] };
  let company: SessionCompany | null = { id: "assigned", name: "Asignada", parentId: "root" };
  let calls = 0;
  const service = createModelService(model, {
    ...unboundRepository(),
    count: async (_tx, where) => { calls++; assert.match(JSON.stringify(where), /assigned/); assert.doesNotMatch(JSON.stringify(where), /forged/); return 0; },
    list: async () => [],
  }, {
    list: { fields: ["name"], searchFields: ["name"] }, authorize: async () => undefined,
    company: async received => { assert.equal(received, tx); return company; },
    domain: d => d.eq("companyId", d.company.id),
  });
  assert.ok((await service.list(prisma, actor, state)).ok);
  const custom = service.defineListAction({ domain: d => d.eq("companyId", d.company.id) });
  assert.ok((await custom(prisma, actor, state)).ok);
  company = null;
  const before = calls;
  for (const result of [await service.list(prisma, actor, state), await custom(prisma, actor, state)]) {
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.error, "Selecciona una empresa.");
  }
  assert.equal(calls, before);
});
