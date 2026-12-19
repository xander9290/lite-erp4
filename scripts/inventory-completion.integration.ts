import assert from "node:assert/strict";
import type { PrismaClient } from "../src/generated/prisma/client";
import type { ModelActor } from "../src/lib/orm/context";
import { receivedLines, review } from "./inventory-review";
import { decimal, divide, MILLION, quantity, units } from "../src/modules/inventory/lib/arithmetic";

type Place = { warehouse: { id: string; companyId: string }; internal: { id: string }; receiving: { id: string }; supplier: { id: string }; customer: { id: string } };
type Fixture = { schema: string; prisma: PrismaClient; admin: ModelActor; auxiliary: ModelActor; reader: ModelActor; a: { id: string }; b: { id: string }; root: { id: string }; uom: { id: string }; la: Place; lb: Place };
type Doc = Record<string, unknown> & { id: string; revision: string; lineIds: Record<string, unknown>[] };

/** All records and deliberate SQL failures belong to the outer disposable schema. */
export async function verifyCompletion(f: Fixture) {
  assert.match(f.schema, /^inventory_flow_test_[0-9a-f]{16}$/);
  const { prisma, admin, auxiliary, reader, a, b, root, uom, la } = f;
  const { modelService, getModuleModel, withActor } = await import("../src/lib/modules/registry");
  const operations = modelService("inventory.operation"), adjustments = modelService("inventory.valueadjustment");
  const defaults = (key: string): Record<string, unknown> => ({ ...getModuleModel(`inventory.${key}`)!.entry.contract.createDefaults() });
  const person = await prisma.user.create({ data: { login: "completion_manager", name: "Administrador de prueba", password: "fixture-only" } });
  await prisma.accessUserGroup.createMany({ data: ["inventory.admin", "product.read", "company.read"].map(groupId => ({ userId: person.id, groupId })) });
  await prisma.companyCoreUser.create({ data: { recordId: person.id, companyCoreUserCompanyIdsLinkSourceRecords: { create: { targetId: a.id } } } });
  const manager: ModelActor = { id: person.id, sessionVersion: 0, company: auxiliary.company }, atB = { ...admin, company: { id: b.id, name: "B", parentId: root.id } };
  const product = await prisma.productProduct.create({ data: { sku: "COMPLETE", name: "Mercancía para baja y ajuste", uomId: uom.id, type: "goods" } });
  const purchaseType = await prisma.inventoryOperationtype.create({ data: { name: "Compra verificación final", code: "C-IN", type: "receipt", companyId: a.id, warehouseId: la.warehouse.id, sourceLocationId: la.supplier.id, destinationLocationId: la.receiving.id } });
  function line(amount: string, selected = product, recoveryOfMovementId: string | null = null, cost: string | null = null) {
    const row = { ...defaults("operationline"), productId: selected.id, uomId: selected.uomId, plannedQuantity: amount, doneQuantity: "0", recoveryOfMovementId, inputUnitCost: cost };
    delete (row as Record<string, unknown>).operationId;
    return row;
  }
  async function save(input: Record<string, unknown>, who = auxiliary): Promise<Doc> {
    const result = await withActor(who, () => operations.save(prisma, who, input)); assert.ok(result.ok, JSON.stringify(result)); return result.values as Doc;
  }
  async function action(doc: Doc, name: string, who = manager) {
    return withActor(who, () => operations.action(prisma, who, { id: doc.id, revision: doc.revision, action: name }));
  }
  async function act(doc: Doc, name: string, who = manager): Promise<Doc> {
    const result = await action(doc, name, who); assert.ok(result.ok, JSON.stringify(result)); return result.values as Doc;
  }
  const input = (type: typeof purchaseType, lines: Record<string, unknown>[]) => ({ ...defaults("operation"), operationTypeId: type.id, companyId: a.id, warehouseId: la.warehouse.id, type: type.type, backorderPolicy: type.backorderPolicy, sourceLocationId: type.sourceLocationId, destinationLocationId: type.destinationLocationId, scheduledDate: type.type === "receipt" ? "2026-12-12T18:00:00.000Z" : null, quarantineReason: "Soporte de daño, presencia y corrección", lineIds: lines });
  async function purchase(lines: Record<string, unknown>[]) {
    let doc = await act(await save(input(purchaseType, lines)), "programar", auxiliary);
    doc = await save({ ...doc, lineIds: doc.lineIds.map(row => ({ ...row, doneQuantity: row.plannedQuantity })) });
    doc = await act(doc, "confirmar", auxiliary);
    await review(prisma, { place: la, who: auxiliary, quarantineReason: "Daño comprobado al revisar la recepción", lines: receivedLines(doc) });
    return doc;
  }
  const bought = await purchase([line("5", product, null, "10")]);
  const original = await prisma.inventoryMovement.findFirstOrThrow({ where: { operationId: bought.id } });
  const q = await prisma.inventoryLocation.findFirstOrThrow({ where: { warehouseId: la.warehouse.id, type: "quarantine" } });
  const counterpart = await prisma.inventoryLocation.create({ data: { companyId: a.id, name: "Ajuste bajas verificación", type: "adjustment" } });
  const types = modelService("inventory.operationtype");
  async function disposalType(kind: "scrap" | "scrap_recovery", code: string) {
    const result = await types.save(prisma, manager, { ...defaults("operationtype"), name: code, code, companyId: a.id, warehouseId: la.warehouse.id, type: kind, sourceLocationId: kind === "scrap" ? q.id : counterpart.id, destinationLocationId: kind === "scrap" ? counterpart.id : q.id });
    assert.ok(result.ok, JSON.stringify(result)); return prisma.inventoryOperationtype.findUniqueOrThrow({ where: { id: result.values.id } });
  }
  const lossType = await disposalType("scrap", "C-SCRAP"), recoveryType = await disposalType("scrap_recovery", "C-RECOVERY");
  const valuation = () => prisma.inventoryValuation.findUniqueOrThrow({ where: { matrixId_productId: { matrixId: root.id, productId: product.id } } });
  const stock = () => prisma.inventoryStock.findUniqueOrThrow({ where: { locationId_productId: { locationId: q.id, productId: product.id } } });
  let loss = await save(input(lossType, [line("2")]));
  for (const [name, who] of [["programar", manager], ["confirmar", manager], ["confirmarBaja", auxiliary], ["confirmarBaja", reader]] as const) assert.equal((await action(loss, name, who)).ok, false);
  const physicalBefore = await stock(); loss = await act(loss, "confirmarBaja");
  assert.equal((await stock()).quantity.toFixed(), "3"); assert.equal((await stock()).physicalVersion, physicalBefore.physicalVersion + 1);
  assert.equal((await valuation()).value.toFixed(), "30");
  const lost = await prisma.inventoryMovement.findFirstOrThrow({ where: { operationId: loss.id } });
  assert.equal(lost.type, "scrap"); assert.equal(lost.value.toFixed(), "20");
  assert.equal((await operations.save(prisma, manager, { ...loss, quarantineReason: "Cambiar baja" })).ok, false);
  assert.equal((await operations.read(prisma, atB, loss.id)).ok, false);
  const oversize = await save(input(lossType, [line("4")])); assert.equal((await action(oversize, "confirmarBaja")).ok, false);
  await purchase([line("1", product, null, "20")]); assert.equal((await valuation()).averageCost.toFixed(), "12.5");
  let recovery = await save(input(recoveryType, [line("1", product, lost.id)]));
  assert.equal((await action(recovery, "recuperarBaja")).ok, false);
  recovery = await save({ ...recovery, physicalPresenceConfirmed: true }); recovery = await act(recovery, "recuperarBaja");
  assert.equal((await valuation()).value.toFixed(), "60"); assert.equal((await valuation()).averageCost.toFixed(), "12");
  const restored = await prisma.inventoryMovement.findFirstOrThrow({ where: { operationId: recovery.id } });
  assert.equal(restored.unitCost.toFixed(), "10"); assert.equal(restored.destinationLocationId, q.id);
  const competing = await Promise.all([save({ ...input(recoveryType, [line("1", product, lost.id)]), physicalPresenceConfirmed: true }), save({ ...input(recoveryType, [line("1", product, lost.id)]), physicalPresenceConfirmed: true })]);
  const raced = await Promise.all(competing.map(doc => action(doc, "recuperarBaja"))); assert.equal(raced.filter(result => result.ok).length, 1);
  const tooMuch = await save({ ...input(recoveryType, [line("1", product, lost.id)]), physicalPresenceConfirmed: true }); assert.equal((await action(tooMuch, "recuperarBaja")).ok, false);
  const forged = await save({ ...input(recoveryType, [line("1", product, original.id)]), physicalPresenceConfirmed: true }); assert.equal((await action(forged, "recuperarBaja")).ok, false);
  assert.equal((await operations.save(prisma, manager, input(lossType, [line("1", product, lost.id)]))).ok, false);
  console.log("✓ Quarantine disposal requires Administrator, current AVCO and stock; recoveries require physical presence, restore the original cost under partial/concurrent caps and stay quarantined.");

  const lateLoss = await save(input(lossType, [line("1")])); const beforeLateCost = await valuation(), beforeLateStock = await stock();
  await prisma.accessModelOverride.create({ data: { groupId: "inventory.admin", model: "inventory.operationline", read: true, create: true, write: false, unlink: false } });
  assert.equal((await action(lateLoss, "confirmarBaja")).ok, false);
  assert.deepEqual(await valuation(), beforeLateCost); assert.deepEqual(await stock(), beforeLateStock);
  assert.equal(await prisma.inventoryMovement.count({ where: { operationId: lateLoss.id } }), 0);
  await prisma.accessModelOverride.delete({ where: { groupId_model: { groupId: "inventory.admin", model: "inventory.operationline" } } });
  await act(lateLoss, "confirmarBaja");
  console.log("✓ Late child write denial rolls back the disposal, physical versions, valuation and postings.");

  const adjustmentInput = (delta: string, reason = "Corrección monetaria con soporte") => ({ ...defaults("valueadjustment"), companyId: a.id, productId: product.id, originalMovementId: original.id, delta, reason });
  async function saveAdjustment(values: Record<string, unknown>, who = auxiliary) {
    const result = await withActor(who, () => adjustments.save(prisma, who, values)); assert.ok(result.ok, JSON.stringify(result)); return result.values as Record<string, unknown> & { id: string; revision: string };
  }
  const confirmAdjustment = (doc: { id: string; revision: string }, who = manager) => withActor(who, () => adjustments.action(prisma, who, { id: doc.id, revision: doc.revision, action: "confirmar" }));
  const valueBefore = await valuation(), stockBefore = await stock(), originalBefore = await prisma.inventoryMovement.findUniqueOrThrow({ where: { id: original.id } }), movementCount = await prisma.inventoryMovement.count();
  const correction = await saveAdjustment(adjustmentInput("5.5"));
  assert.equal((await confirmAdjustment(correction, auxiliary)).ok, false); assert.equal((await confirmAdjustment(correction, reader)).ok, false);
  assert.equal((await adjustments.read(prisma, reader, correction.id)).ok, false);
  assert.equal((await adjustments.read(prisma, atB, correction.id)).ok, false);
  const corrected = await confirmAdjustment(correction); assert.ok(corrected.ok, JSON.stringify(corrected));
  const expectedValue = units(valueBefore.value.toFixed(), 12) + units("5.5", 12);
  assert.equal((await valuation()).value.toFixed(12), decimal(expectedValue, 12));
  assert.equal((await valuation()).averageCost.toFixed(12), decimal(divide(expectedValue * MILLION, quantity(valueBefore.quantity.toFixed())), 12));
  assert.deepEqual(await stock(), stockBefore); assert.deepEqual(await prisma.inventoryMovement.findUniqueOrThrow({ where: { id: original.id } }), originalBefore); assert.equal(await prisma.inventoryMovement.count(), movementCount);
  assert.equal(corrected.values.inventoryDelta, "5.500000000000"); assert.equal(corrected.values.outsideInventoryDelta, "0.000000000000");
  assert.equal((await adjustments.save(prisma, manager, { ...corrected.values, reason: "Editar confirmado" })).ok, false);
  assert.equal((await confirmAdjustment(correction)).ok, false);
  assert.equal((await adjustments.save(prisma, manager, { ...adjustmentInput("1"), inventoryDelta: "1" })).ok, false);
  assert.equal((await confirmAdjustment(await saveAdjustment(adjustmentInput("-999999")))).ok, false);
  assert.equal((await confirmAdjustment(await saveAdjustment(adjustmentInput("0")))).ok, false);
  assert.equal((await adjustments.save(prisma, atB, adjustmentInput("1"))).ok, false);
  console.log("✓ Value corrections preserve all physical quantities and original movements, update exact current AVCO, reject negative inventory value, enforce cost/privacy permissions and closed-document immutability.");

  const negatives = await Promise.all([saveAdjustment(adjustmentInput("-50")), saveAdjustment(adjustmentInput("-50"))]);
  const negativeRace = await Promise.all(negatives.map(doc => confirmAdjustment(doc))); assert.equal(negativeRace.filter(result => result.ok).length, 1);
  const late = await saveAdjustment(adjustmentInput("1", "fallo SQL tardío de prueba")); const beforeFailure = await valuation();
  await prisma.$executeRawUnsafe(`ALTER TABLE "${f.schema}".inventory_valueadjustment ADD CONSTRAINT integration_late_value_failure CHECK (state <> 'confirmed' OR reason <> 'fallo SQL tardío de prueba')`);
  try { assert.equal((await confirmAdjustment(late)).ok, false); assert.deepEqual(await valuation(), beforeFailure); }
  finally { await prisma.$executeRawUnsafe(`ALTER TABLE "${f.schema}".inventory_valueadjustment DROP CONSTRAINT integration_late_value_failure`); }
  const afterRetry = await confirmAdjustment(late); assert.ok(afterRetry.ok, JSON.stringify(afterRetry));
  const beforeExhaustion = await valuation();
  const exhaustion = await act(await save(input(lossType, [line((await stock()).quantity.toFixed())])), "confirmarBaja");
  assert.equal((await valuation()).quantity.toFixed(), "0"); assert.equal((await valuation()).value.toFixed(), "0"); assert.equal((await valuation()).averageCost.toFixed(), "0");
  const last = await prisma.inventoryMovement.findFirstOrThrow({ where: { operationId: exhaustion.id } }); assert.equal(last.value.toFixed(12), beforeExhaustion.value.toFixed(12));
  for (const amount of ["25", "-10"]) {
    const result = await confirmAdjustment(await saveAdjustment(adjustmentInput(amount))); assert.ok(result.ok, JSON.stringify(result));
    assert.equal(result.values.inventoryDelta, "0.000000000000"); assert.equal(result.values.outsideInventoryDelta, decimal(units(amount, 12), 12));
    assert.equal((await valuation()).value.toFixed(), "0"); assert.equal((await valuation()).averageCost.toFixed(), "0");
  }
  console.log("✓ Concurrent valuation corrections cannot drive value negative; late SQL failure rolls back AVCO; exhausted inventory records signed corrections outside stock with zero AVCO and no physical movement.");

  const products = await Promise.all(Array.from({ length: 50 }, (_, index) => prisma.productProduct.create({ data: { sku: `C-BULK-${index}`, name: `Lote bajas ${index}`, type: "goods", uomId: uom.id } })));
  await purchase(products.map(selected => line("1", selected, null, "1")));
  const bulkLossDraft = await save(input(lossType, products.map(selected => line("1", selected))));
  let started = performance.now(); const bulkLoss = await act(bulkLossDraft, "confirmarBaja"); const lossMs = Math.round(performance.now() - started);
  const lossMovements = await prisma.inventoryMovement.findMany({ where: { operationId: bulkLoss.id } }); assert.equal(lossMovements.length, 50);
  const bulkRecoveryDraft = await save({ ...input(recoveryType, products.map(selected => line("1", selected, lossMovements.find(row => row.productId === selected.id)!.id))), physicalPresenceConfirmed: true });
  started = performance.now(); const bulkRecovery = await act(bulkRecoveryDraft, "recuperarBaja"); const recoveryMs = Math.round(performance.now() - started);
  assert.equal(await prisma.inventoryMovement.count({ where: { operationId: bulkRecovery.id } }), 50);
  assert.equal(await prisma.inventoryStock.count({ where: { locationId: q.id, productId: { in: products.map(row => row.id) }, quantity: "1" } }), 50);
  console.log(`✓ Full 50-product disposal (${lossMs} ms) and recovery (${recoveryMs} ms) remain atomic within the document timeout.`);
}
