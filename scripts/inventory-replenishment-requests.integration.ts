import assert from "node:assert/strict";
import type { PrismaClient } from "../src/generated/prisma/client";
import type { ModelActor } from "../src/lib/orm/context";
type Fixture = { prisma: PrismaClient; admin: ModelActor; auxiliary: ModelActor; reader: ModelActor; a: { id: string }; b: { id: string }; root: { id: string }; uom: { id: string }; la: { warehouse: { id: string }; internal: { id: string } }; lb: { warehouse: { id: string } } };
export async function verifyReplenishmentRequests(f: Fixture) {
  const { prisma, admin, auxiliary, reader, a, b, root, uom, la } = f;
  const { modelService, withActor, getModuleModel } = await import("../src/lib/modules/registry");
  const { replenishmentRequestSnapshot, prepareReplenishmentRequest } = await import("../src/modules/inventory/lib/replenishment-requests");
  const { setFieldRestrictions } = await import("../src/lib/access/admin");
  const snapshot = (id: string, actor = auxiliary) => withActor(actor, () => prisma.$transaction(tx => replenishmentRequestSnapshot(tx, actor, id), { isolationLevel: "RepeatableRead" }));
  const defaults = (name: string) => getModuleModel(`inventory.${name}`)!.entry.contract.createDefaults();
  const product = await prisma.productProduct.create({ data: { name: "Solicitud de reposición", sku: "REP-SOL", type: "goods", uomId: uom.id } });
  const saved = await withActor(admin, () => modelService("inventory.replenishmentrule").save(prisma, admin, {
    ...defaults("replenishmentrule"), companyId: a.id, warehouseId: la.warehouse.id, productId: product.id,
    minimumQuantity: "10", maximumQuantity: "30", supplyMethod: "purchase", active: true,
  }));
  assert.ok(saved.ok, JSON.stringify(saved)); const id = String(saved.values.id);
  await prisma.inventoryStock.create({ data: { companyId: a.id, productId: product.id, locationId: la.internal.id, quantity: "8", forecast: "8" } });
  const third = await prisma.companyCompany.create({ data: { name: "Abastecedora alternativa", code: "RPS-C", parentId: root.id } });
  const fixtureRequest = async (state: "draft" | "requested" | "approved" | "attending" | "completed" | "rejected" | "cancelled", supplier = b.id, requested = "12") => {
    const request = await prisma.inventoryTransferrequest.create({ data: {
      name: `REP-SOL-${state}-${Math.random()}`, state, companyId: a.id, matrixId: root.id, warehouseKey: la.warehouse.id,
      supplierCompanyId: supplier, decisionReason: ["rejected", "cancelled"].includes(state) ? "Ensayo" : null, submittedAt: state === "draft" ? null : new Date(),
    } });
    const line = await prisma.inventoryTransferrequestline.create({ data: { requestId: request.id, productId: product.id, uomId: uom.id, requestedQuantity: requested } });
    return { request, line };
  };
  let report = await snapshot(id); assert.equal(report.suggestedQuantity, "22.000000"); assert.equal(report.remainingQuantity, "22.000000");
  const pending = await fixtureRequest("requested");
  report = await snapshot(id); assert.equal(report.coveredQuantity, "12.000000"); assert.equal(report.remainingQuantity, "10.000000");
  const alternative = await fixtureRequest("requested", third.id, "4");
  report = await snapshot(id); assert.equal(report.coveredQuantity, "16.000000"); assert.equal(report.remainingQuantity, "6.000000");
  for (const state of ["completed", "rejected", "cancelled"] as const) await fixtureRequest(state);
  assert.equal((await snapshot(id)).coveredQuantity, "16.000000");
  // Authorizing less drops the refused part; closure and sent units reduce coverage.
  await prisma.inventoryTransferrequest.update({ where: { id: pending.request.id }, data: { state: "attending" } });
  await prisma.inventoryTransferrequestline.update({ where: { id: pending.line.id }, data: { authorizedQuantity: "10", assignedQuantity: "7", closedQuantity: "2", sentQuantity: "3" } });
  report = await snapshot(id); assert.equal(report.coveredQuantity, "9.000000"); assert.equal(report.remainingQuantity, "13.000000");
  // Same three sent units participate once in incoming, and never again as request coverage.
  const transfer = await prisma.inventoryBranchtransfer.create({ data: { name: "REP-SOL-INCOMING", state: "transit", companyId: b.id, destinationCompanyId: a.id, matrixId: root.id, operationTypeKey: "fixture", sourceLocationKey: "fixture", destinationWarehouseKey: la.warehouse.id, scheduledDate: new Date(), arrivalDate: new Date() } });
  await prisma.inventoryBranchtransferline.create({ data: { transferId: transfer.id, productId: product.id, uomId: uom.id, plannedQuantity: "3", sentQuantity: "3", incomingQuantity: "3", transitQuantity: "3" } });
  report = await snapshot(id); assert.equal(report.incomingQuantity, "3.000000"); assert.equal(report.suggestedQuantity, "0.000000"); assert.equal(report.remainingQuantity, "0.000000");
  assert.equal((await prepareReplenishmentRequest(prisma, auxiliary, id, b.id)).kind, "covered");
  await prisma.inventoryBranchtransfer.update({ where: { id: transfer.id }, data: { state: "cancelled" } });
  await assert.rejects(snapshot(id, reader));
  await assert.rejects(snapshot(id, { ...admin, company: { id: b.id, name: "B", parentId: root.id } }));
  await assert.rejects(prepareReplenishmentRequest(prisma, auxiliary, id, a.id));
  await prisma.companyCompany.update({ where: { id: third.id }, data: { active: false } });
  await assert.rejects(prepareReplenishmentRequest(prisma, auxiliary, id, third.id));
  await prisma.companyCompany.update({ where: { id: third.id }, data: { active: true } });
  await setFieldRestrictions(prisma, admin, "inventory.auxiliar", [{ model: "inventory.transferrequestline", field: "sentQuantity", policy: { noRead: true, noWrite: true, invisible: false, readOnly: false } }]);
  await assert.rejects(snapshot(id)); await assert.rejects(prepareReplenishmentRequest(prisma, auxiliary, id, b.id));
  await setFieldRestrictions(prisma, admin, "inventory.auxiliar", [{ model: "inventory.transferrequestline", field: "sentQuantity", policy: { noRead: false, noWrite: false, invisible: false, readOnly: false } }]);
  await setFieldRestrictions(prisma, admin, "inventory.auxiliar", [{ model: "inventory.transferrequestline", field: "requestedQuantity", policy: { noRead: false, noWrite: true, invisible: false, readOnly: false } }]);
  assert.equal((await snapshot(id)).canCreate, false);
  await assert.rejects(prepareReplenishmentRequest(prisma, auxiliary, id, b.id));
  await setFieldRestrictions(prisma, admin, "inventory.auxiliar", [{ model: "inventory.transferrequestline", field: "requestedQuantity", policy: { noRead: false, noWrite: false, invisible: false, readOnly: false } }]);
  const movements = await prisma.inventoryMovement.count(), stocks = await prisma.inventoryStock.findMany({ where: { productId: product.id } });
  const race = await Promise.all([prepareReplenishmentRequest(prisma, auxiliary, id, b.id), prepareReplenishmentRequest(prisma, admin, id, third.id)]);
  assert.equal(race.filter(item => item.kind === "created").length, 1);
  assert.equal(race.filter(item => item.kind === "draft").length, 1);
  assert.ok(race[0].kind !== "covered" && race[1].kind !== "covered"); assert.equal(race[0].href, race[1].href);
  const draft = await prisma.inventoryTransferrequest.findFirstOrThrow({ where: { state: "draft", warehouseKey: la.warehouse.id, inventoryTransferrequestlineRequestIdRecords: { some: { productId: product.id } } } });
  const line = await prisma.inventoryTransferrequestline.findUniqueOrThrow({ where: { requestId_productId: { requestId: draft.id, productId: product.id } } });
  assert.equal(line.requestedQuantity.toFixed(6), "13.000000");
  assert.equal((await snapshot(id)).coveredQuantity, "9.000000", "draft does not cover demand");
  assert.equal((await prepareReplenishmentRequest(prisma, auxiliary, id, b.id)).kind, "draft");
  assert.equal(await prisma.inventoryMovement.count(), movements); assert.deepEqual(await prisma.inventoryStock.findMany({ where: { productId: product.id } }), stocks);
  // A new manual request remains possible despite the existing suggestion draft.
  const row: Record<string, unknown> = { ...defaults("transferrequestline") }; delete row.requestId;
  const manual = await withActor(auxiliary, () => modelService("inventory.transferrequest").save(prisma, auxiliary, { ...defaults("transferrequest"), supplierCompanyId: b.id, warehouseKey: la.warehouse.id, lineIds: [{ ...row, productId: product.id, uomId: uom.id, requestedQuantity: "1" }] }));
  assert.ok(manual.ok, JSON.stringify(manual));
  assert.equal((await snapshot(id)).drafts.length, 2);
  // Re-read actual demand at click time, including fresh requests from another supplier.
  await prisma.inventoryTransferrequest.updateMany({ where: { id: { in: [draft.id, String(manual.values.id)] } }, data: { state: "cancelled", decisionReason: "Ensayo" } });
  await prisma.inventoryTransferrequestline.update({ where: { id: alternative.line.id }, data: { requestedQuantity: "30" } });
  const covered = await prepareReplenishmentRequest(prisma, auxiliary, id, b.id); assert.equal(covered.kind, "covered");
  assert.equal((await snapshot(id)).remainingQuantity, "0.000000");
  await prisma.inventoryReplenishmentrule.update({ where: { id }, data: { active: false } });
  await assert.rejects(prepareReplenishmentRequest(prisma, auxiliary, id, b.id));
  console.log("✓ Reabastecimiento → solicitud: cobertura multiabastecedor, tránsito sin doble descuento, estados, borradores, concurrencia, revalidación, manual adicional, NoRead/NoWrite y aislamiento.");
}
