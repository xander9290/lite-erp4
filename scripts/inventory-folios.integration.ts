import assert from "node:assert/strict";
import type { PrismaClient } from "../src/generated/prisma/client";
import type { ModelActor } from "../src/lib/orm/context";

type Doc = Record<string, unknown> & { id: string; revision: string };
type Fixture = { prisma: PrismaClient; admin: ModelActor; auxiliary: ModelActor; a: { id: string }; b: { id: string }; root: { id: string }; la: { supplier: { id: string } } };
export async function verifyInventoryFolios(f: Fixture) {
  const { prisma, admin, auxiliary, a, b, root, la } = f;
  const { modelService, getModuleModel, withActor } = await import("../src/lib/modules/registry");
  const { setFieldRestrictions } = await import("../src/lib/access/admin");
  const defaults = (model: string) => ({ ...getModuleModel(`inventory.${model}`)!.entry.contract.createDefaults() });
  const saveResult = (model: string, input: Record<string, unknown>, who = admin) => withActor(who, () => modelService(`inventory.${model}`).save(prisma, who, input));
  async function save(model: string, input: Record<string, unknown>, who = admin) { const result = await saveResult(model, input, who); assert.ok(result.ok, JSON.stringify(result)); return result.values as Doc; }
  let wh = await save("warehouse", { ...defaults("warehouse"), name: "Folios A", code: "FOL-A", companyId: a.id });
  const wh2 = await save("warehouse", { ...defaults("warehouse"), name: "Folios A2", code: "FOL-B", companyId: a.id });
  const type = await prisma.inventoryOperationtype.create({ data: { name: "Compra folio", code: "FOL", companyId: a.id, warehouseId: wh.id, type: "receipt", sourceLocationId: la.supplier.id } });
  const type2 = await prisma.inventoryOperationtype.create({ data: { name: "Compra folio 2", code: "FOL", companyId: a.id, warehouseId: wh2.id, type: "receipt", sourceLocationId: la.supplier.id } });
  const draft = (id = type.id) => ({ ...defaults("operation"), operationTypeId: id, companyId: a.id, warehouseId: id === type.id ? wh.id : wh2.id, type: "receipt", backorderPolicy: "ask", lineIds: [] });
  const first = await save("operation", draft(), auxiliary);
  const second = await save("operation", draft(), auxiliary);
  const independent = await save("operation", draft(type2.id), auxiliary);
  assert.equal(first.name, "BR-A/FOL-A/INV-000001"); assert.equal(second.name, "BR-A/FOL-A/INV-000002"); assert.equal(independent.name, "BR-A/FOL-B/INV-000001");
  const race = await Promise.all([save("operation", draft(), auxiliary), save("operation", draft(), auxiliary)]);
  assert.deepEqual(new Set(race.map(row => row.name)), new Set(["BR-A/FOL-A/INV-000003", "BR-A/FOL-A/INV-000004"]));
  const counters = await prisma.modelSequence.findMany({ orderBy: [{ key: "asc" }, { period: "asc" }] });
  assert.equal((await saveResult("operation", { ...draft(), name: "forged" }, auxiliary)).ok, false);
  await setFieldRestrictions(prisma, admin, "company.read", [{ model: "company.company", field: "code", policy: { noRead: true, noWrite: true, invisible: false, readOnly: false } }]);
  assert.equal((await saveResult("operation", draft(), auxiliary)).ok, false);
  await setFieldRestrictions(prisma, admin, "company.read", [{ model: "company.company", field: "code", policy: { noRead: false, noWrite: false, invisible: false, readOnly: false } }]);
  assert.deepEqual(await prisma.modelSequence.findMany({ orderBy: [{ key: "asc" }, { period: "asc" }] }), counters);
  await prisma.inventoryOperation.update({ where: { id: first.id }, data: { name: "INV-OLD-FOLIO" } });
  const oldRead = await withActor(auxiliary, () => modelService("inventory.operation").read(prisma, auxiliary, first.id)); assert.ok(oldRead.ok);
  const legacy = await save("operation", { ...oldRead.values, reference: "Conserva folio anterior" }, auxiliary); assert.equal(legacy.name, "INV-OLD-FOLIO");
  wh = await save("warehouse", { ...wh, code: "FOL-R" });
  const renamed = await save("operation", draft(), auxiliary); assert.equal(renamed.name, "BR-A/FOL-R/INV-000001");
  wh = await save("warehouse", { ...wh, code: "FOL-A" });
  const reused = await save("operation", draft(), auxiliary); assert.equal(reused.name, "BR-A/FOL-A/INV-000005");
  const atB: ModelActor = { ...auxiliary, company: { id: b.id, parentId: root.id, name: "B" } };
  assert.equal((await saveResult("operation", draft(), atB)).ok, false);
  // Monetary corrections use the warehouse of their origin; their counter is independent of INV.
  const origin = await prisma.inventoryMovement.findFirstOrThrow({ where: { companyId: a.id, type: "receipt", operation: { branchTransferKey: null, stockReturnId: null } }, include: { operation: { include: { warehouse: true } } } });
  const adjustment = await save("valueadjustment", { ...defaults("valueadjustment"), originalMovementId: origin.id, companyId: a.id, productId: origin.productId, delta: "1", reason: "Verifica serie documental" }, auxiliary);
  assert.ok(String(adjustment.name).startsWith(`BR-A/${origin.operation.warehouse.code}/VAL-`));
  console.log("✓ Inventory folios: independent warehouse/document series, concurrent numbering, legacy preservation, code renaming/reuse, forged input/NoRead rollback, branch isolation and VAL origin warehouse.");
}
