import assert from "node:assert/strict";
import type { PrismaClient } from "../src/generated/prisma/client";
import type { ModelActor } from "../src/lib/orm/context";
import { review } from "./inventory-review";

type Place = { warehouse: { id: string; companyId: string }; internal: { id: string }; receiving: { id: string }; supplier: { id: string }; customer: { id: string } };
type Doc = Record<string, unknown> & { id: string; revision: string; lineIds: Record<string, unknown>[] };
type Fixture = { prisma: PrismaClient; admin: ModelActor; auxiliary: ModelActor; reader: ModelActor; a: { id: string }; b: { id: string }; root: { id: string }; uom: { id: string }; la: Place; lb: Place };

/** Only the outer randomly named disposable schema is used. */
export async function verifyReturns(f: Fixture) {
  const { prisma, admin, auxiliary, reader, a, b, root, uom, la } = f;
  const { modelService, getModuleModel, withActor } = await import("../src/lib/modules/registry");
  const operations = modelService("inventory.operation"), returns = modelService("inventory.stockreturn");
  const defaults = (key: string): Record<string, unknown> => ({ ...getModuleModel(`inventory.${key}`)!.entry.contract.createDefaults() });
  const product = await prisma.productProduct.create({ data: { name: "Retornable", sku: "RET-MAIN", type: "goods", uomId: uom.id } });
  const receipt = await prisma.inventoryOperationtype.create({ data: { name: "Compra retornable", code: "RET-IN", companyId: a.id, warehouseId: la.warehouse.id, type: "receipt", sourceLocationId: la.supplier.id, destinationLocationId: la.receiving.id } });
  const delivery = await prisma.inventoryOperationtype.create({ data: { name: "Entrega retornable", code: "RET-OUT", companyId: a.id, warehouseId: la.warehouse.id, type: "delivery", sourceLocationId: la.internal.id, destinationLocationId: la.customer.id } });
  const person = await prisma.user.create({ data: { name: "Administrador devoluciones", login: "returns_manager", password: "fixture-only" } });
  await prisma.accessUserGroup.createMany({ data: ["inventory.admin", "product.read", "company.read"].map(groupId => ({ userId: person.id, groupId })) });
  await prisma.companyCoreUser.create({ data: { recordId: person.id, companyCoreUserCompanyIdsLinkSourceRecords: { create: { targetId: a.id } } } });
  const manager: ModelActor = { id: person.id, sessionVersion: 0, company: auxiliary.company };
  const atB = { ...admin, company: { id: b.id, name: "B", parentId: root.id } };
  const customers = new Set<string>();
  async function full(type: typeof receipt, quantity: string, cost: string | null, allowZero = false) {
    const line: Record<string, unknown> = { ...defaults("operationline"), productId: product.id, uomId: uom.id, plannedQuantity: quantity, inputUnitCost: cost, costReason: allowZero ? "Entrada gratuita documentada" : null };
    delete line.operationId;
    let result = await withActor(auxiliary, () => operations.save(prisma, auxiliary, { ...defaults("operation"), operationTypeId: type.id, companyId: a.id, warehouseId: la.warehouse.id, type: type.type, backorderPolicy: type.backorderPolicy, sourceLocationId: type.sourceLocationId, destinationLocationId: type.destinationLocationId, scheduledDate: "2026-12-12T18:00:00.000Z", lineIds: [line] }));
    assert.ok(result.ok, JSON.stringify(result));
    let doc = result.values as Doc;
    result = await operations.action(prisma, auxiliary, { id: doc.id, revision: doc.revision, action: "programar" }); assert.ok(result.ok, JSON.stringify(result)); doc = result.values as Doc;
    result = await operations.save(prisma, auxiliary, { ...doc, lineIds: doc.lineIds.map(row => ({ ...row, doneQuantity: quantity })) }); assert.ok(result.ok, JSON.stringify(result)); doc = result.values as Doc;
    result = await operations.action(prisma, auxiliary, { id: doc.id, revision: doc.revision, action: "confirmar" }); assert.ok(result.ok, JSON.stringify(result));
    const movement = await prisma.inventoryMovement.findFirstOrThrow({ where: { operationId: result.values.id } });
    if (type.type === "delivery") customers.add(movement.id);
    else await review(prisma, { place: la, who: auxiliary, lines: [{ productId: product.id, uomId: uom.id, quantity }] });
    return movement;
  }
  const originalReceipt = await full(receipt, "10", "80"), originalDelivery = await full(delivery, "3", null);
  const originalSnapshot = await prisma.inventoryMovement.findUniqueOrThrow({ where: { id: originalDelivery.id } });
  const secondReceipt = await full(receipt, "5", "110");
  const valuation = () => prisma.inventoryValuation.findUniqueOrThrow({ where: { matrixId_productId: { matrixId: root.id, productId: product.id } } });
  assert.equal((await valuation()).averageCost.toFixed(), "92.5");
  function input(originalMovementId: string, quantity: string, locationId: string | null = null) { return { ...defaults("stockreturn"), companyId: a.id, warehouseId: la.warehouse.id, productId: product.id, uomId: uom.id, type: customers.has(originalMovementId) ? "customer" : "supplier", originalMovementId, quantity, locationId, reason: "Devolución vinculada comprobada" }; }
  async function save(values: Record<string, unknown>, who = auxiliary) {
    const result = await withActor(who, () => returns.save(prisma, who, values)); assert.ok(result.ok, JSON.stringify(result)); return result.values as Record<string, unknown> & { id: string; revision: string };
  }
  async function confirm(doc: { id: string; revision: string }, who = manager) {
    return withActor(who, () => returns.action(prisma, who, { id: doc.id, revision: doc.revision, action: "confirmar" }));
  }
  let returned = await save(input(originalDelivery.id, "1"));
  assert.equal((await confirm(returned, auxiliary)).ok, false); assert.equal((await confirm(returned, reader)).ok, false);
  assert.equal((await returns.save(prisma, reader, input(originalDelivery.id, "1"))).ok, false);
  assert.equal((await returns.save(prisma, atB, input(originalDelivery.id, "1"))).ok, false);
  assert.equal((await returns.save(prisma, auxiliary, { ...input(originalDelivery.id, "1"), locationId: la.internal.id })).ok, false);
  let confirmed = await confirm(returned); assert.ok(confirmed.ok, JSON.stringify(confirmed)); returned = confirmed.values as typeof returned;
  const q = await prisma.inventoryLocation.findFirstOrThrow({ where: { warehouseId: la.warehouse.id, type: "quarantine" } });
  assert.equal((await prisma.inventoryStock.findUniqueOrThrow({ where: { locationId_productId: { locationId: q.id, productId: product.id } } })).quantity.toFixed(), "1");
  assert.equal((await valuation()).value.toFixed(), "1190"); assert.equal((await valuation()).quantity.toFixed(), "13");
  const posting = await prisma.inventoryOperation.findFirstOrThrow({ where: { stockReturnId: returned.id } });
  const movement = await prisma.inventoryMovement.findFirstOrThrow({ where: { operationId: posting.id } });
  assert.equal(movement.unitCost.toFixed(), "80"); assert.equal(movement.value.toFixed(), "80"); assert.equal(posting.type, "customer_return");
  assert.equal(posting.destinationLocationId, q.id); assert.equal(posting.sourceLocationId, la.customer.id);
  assert.equal((await returns.save(prisma, manager, { ...returned, reason: "Cambiar" })).ok, false);
  assert.equal((await confirm(returned)).ok, false);
  assert.equal((await returns.read(prisma, atB, returned.id)).ok, false);
  const localRead = await returns.read(prisma, reader, returned.id); assert.ok(localRead.ok); assert.equal("value" in localRead.values, false);
  const docRead = await operations.read(prisma, manager, posting.id); assert.ok(docRead.ok);
  assert.equal((await operations.save(prisma, manager, { ...docRead.values, reference: "Forjado" })).ok, false);
  assert.deepEqual(await prisma.inventoryMovement.findUniqueOrThrow({ where: { id: originalDelivery.id } }), originalSnapshot);
  console.log("✓ Customer returns restore original cost after changed AVCO, always enter quarantine, require Administrator and preserve original/closed facts and branch privacy.");

  const competing = await Promise.all([save(input(originalDelivery.id, "2")), save(input(originalDelivery.id, "2"))]);
  const raced = await Promise.all(competing.map(row => confirm(row)));
  assert.equal(raced.filter(row => row.ok).length, 1);
  assert.equal((await prisma.inventoryStockreturn.aggregate({ where: { originalMovementId: originalDelivery.id, state: "confirmed" }, _sum: { quantity: true } }))._sum.quantity?.toFixed(), "3");
  assert.equal((await confirm(await save(input(originalDelivery.id, "1")))).ok, false);
  assert.equal((await returns.save(prisma, manager, input(movement.id, "1"))).ok, false);
  assert.equal((await confirm(await save({ ...input(originalReceipt.id, "0"), reason: null }))).ok, false);
  console.log("✓ Concurrent partial returns share the original quantity cap; no double consumption, return-of-return or zero/unsupported execution.");

  const before = await valuation();
  const supplier = await save(input(originalReceipt.id, "2", q.id));
  confirmed = await confirm(supplier); assert.ok(confirmed.ok, JSON.stringify(confirmed));
  const supplierDoc = await prisma.inventoryOperation.findFirstOrThrow({ where: { stockReturnId: supplier.id } });
  const supplierMove = await prisma.inventoryMovement.findFirstOrThrow({ where: { operationId: supplierDoc.id } });
  assert.equal(supplierMove.unitCost.toFixed(12), before.averageCost.toFixed(12));
  assert.equal(supplierMove.destinationLocationId, la.supplier.id); assert.equal(supplierMove.sourceLocationId, q.id);
  assert.equal((await confirm(await save(input(originalReceipt.id, "9", la.internal.id)))).ok, false);
  const noStock = await save(input(originalReceipt.id, "2", q.id));
  assert.equal((await confirm(noStock)).ok, false); // Only one blocked unit remains.
  const remaining = await save(input(originalReceipt.id, "8", la.internal.id));
  confirmed = await confirm(remaining); assert.ok(confirmed.ok, JSON.stringify(confirmed));
  assert.equal((await prisma.inventoryStockreturn.aggregate({ where: { originalMovementId: originalReceipt.id, state: "confirmed" }, _sum: { quantity: true } }))._sum.quantity?.toFixed(), "10");
  console.log("✓ Supplier returns consume current AVCO from own internal/quarantine stock and enforce the receipt cap and physical availability.");

  const lastReceipt = await full(receipt, "2", "0").catch(() => null);
  assert.equal(lastReceipt, null); // Ordinary zero-cost receipts still require a reason.
  const late = await save(input((await full(receipt, "1", "17")).id, "1", la.internal.id));
  const beforeLate = await valuation(), stockCount = await prisma.inventoryMovement.count();
  await prisma.accessModelOverride.create({ data: { groupId: "inventory.admin", model: "inventory.operationline", create: false, read: true, write: true, unlink: false } });
  assert.equal((await confirm(late)).ok, false);
  assert.deepEqual(await valuation(), beforeLate); assert.equal(await prisma.inventoryMovement.count(), stockCount);
  assert.equal((await returns.read(prisma, manager, late.id)).ok, true);
  await prisma.accessModelOverride.deleteMany({ where: { groupId: "inventory.admin", model: "inventory.operationline" } });
  confirmed = await confirm(late); assert.ok(confirmed.ok, JSON.stringify(confirmed));
  const cancelled = await save(input(originalReceipt.id, "1", la.internal.id));
  const cancel = await returns.action(prisma, auxiliary, { id: cancelled.id, revision: cancelled.revision, action: "cancelar" }); assert.ok(cancel.ok, JSON.stringify(cancel));
  assert.equal((await confirm(cancel.values as { id: string; revision: string })).ok, false);
  const lastBlocked = await save(input(secondReceipt.id, "1", q.id));
  confirmed = await confirm(lastBlocked); assert.ok(confirmed.ok, JSON.stringify(confirmed));
  const finalValue = await valuation();
  assert.equal(finalValue.quantity.toFixed(), "4");
  const final = await save(input(secondReceipt.id, "4", la.internal.id));
  confirmed = await confirm(final); assert.ok(confirmed.ok, JSON.stringify(confirmed));
  const finalDoc = await prisma.inventoryOperation.findFirstOrThrow({ where: { stockReturnId: final.id } });
  assert.equal((await prisma.inventoryMovement.findFirstOrThrow({ where: { operationId: finalDoc.id } })).value.toFixed(12), finalValue.value.toFixed(12));
  assert.equal((await valuation()).quantity.toFixed(), "0"); assert.equal((await valuation()).value.toFixed(), "0"); assert.equal((await valuation()).averageCost.toFixed(), "0");
  assert.equal((await returns.save(prisma, auxiliary, input(originalReceipt.id, "0.5", la.internal.id))).ok, false);
  await full(receipt, "1", "0", true);
  const zeroDelivery = await full(delivery, "1", null);
  const zeroReturn = await save(input(zeroDelivery.id, "1"));
  confirmed = await confirm(zeroReturn); assert.ok(confirmed.ok, JSON.stringify(confirmed));
  assert.equal((await valuation()).quantity.toFixed(), "1"); assert.equal((await valuation()).value.toFixed(), "0"); assert.equal((await valuation()).averageCost.toFixed(), "0");
  console.log("✓ Zero original cost remains zero on customer return; unit steps and full-exhaustion value residue stay exact.");
  console.log("✓ Late operation permission failures roll back quantity/value/postings; cancellation and ordinary receipt validation remain intact.");
}
