import assert from "node:assert/strict";
import test from "node:test";
import provider from "@/modules/company/session";
import { selectCompany } from "@/modules/company/selection";
import type { CompanyChoice } from "../company/types";
import type { Prisma } from "@/generated/prisma/client";

const branch = (id: string): CompanyChoice => ({ id, name: id, code: id, parentId: "matrix", parentName: "Matriz" });

test("one assignment is automatic; multiple require selection; removed selections cannot survive", () => {
  assert.equal(selectCompany([]).company, null);
  assert.equal(selectCompany([branch("a")]).company?.id, "a");
  assert.equal(selectCompany([branch("a"), branch("b")]).company, null);
  assert.equal(selectCompany([branch("a"), branch("b")], "b").company?.id, "b");
  assert.equal(selectCompany([branch("a"), branch("b")], "forged").company, null);
  assert.equal(selectCompany([branch("a"), branch("b")], "removed").company, null);
  assert.deepEqual(Object.keys(selectCompany([branch("a")]).company!), ["id", "name", "parentId"]);
});

test("session choices come only from assigned active children, not from catalogue access or admin bypass", async () => {
  let links: unknown[] = [
    { target: { ...branch("b"), active: true, parent: { name: "Matriz" } } },
    { target: { ...branch("a"), active: true, parent: { name: "Matriz" } } },
    { target: { ...branch("inactive"), active: false, parent: { name: "Matriz" } } },
    { target: { ...branch("root"), active: true, parentId: null, parent: null } },
  ];
  const tx = { companyCoreUser: { findUnique: async (args: { where: { recordId: string } }) => {
    assert.deepEqual(args.where, { recordId: "user" });
    return { companyCoreUserCompanyIdsLinkSourceRecords: links };
  } } } as unknown as Prisma.TransactionClient;
  const state = await provider.resolve(tx, "user", "b");
  assert.deepEqual(state.choices.map(choice => choice.id), ["a", "b"]);
  assert.equal(state.company?.id, "b");
  assert.equal((await provider.resolve(tx, "user", "root")).company, null);
  links = links.slice(1, 2);
  assert.equal((await provider.resolve(tx, "user", "b")).company?.id, "a");
  links = Array(101).fill(links[0]);
  await assert.rejects(provider.resolve(tx, "user"), /límite/);
});
