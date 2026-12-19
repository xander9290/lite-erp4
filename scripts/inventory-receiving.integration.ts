import assert from "node:assert/strict";
import type { Client } from "pg";
import type { PrismaClient } from "../src/generated/prisma/client";
import type { ModelActor } from "../src/lib/orm/context";

type Place = { warehouse: { id: string; companyId: string }; internal: { id: string }; supplier: { id: string } };
type Fixture = { connectionString: string; sql: string; schema: string; database: Client; prisma: PrismaClient; admin: ModelActor; auxiliary: ModelActor; reader: ModelActor; a: { id: string }; b: { id: string }; root: { id: string }; uom: { id: string }; la: Place; lb: Place };
type Doc = Record<string, unknown> & { id: string; revision: string; lineIds: Record<string, unknown>[] };

/** Current receiving policy; every fixture/write stays in the disposable schema. */
export async function verifyReceiving(f: Fixture) {
  const { prisma, schema, admin, auxiliary, reader, a, b, root, uom, la, lb } = f;
  assert.match(schema, /^inventory_flow_test_[0-9a-f]{16}$/);
  const { rehearseReceivingMigration } = await import("./inventory-receiving-migration");
  await rehearseReceivingMigration(f.connectionString, f.sql);
  const { modelService, getModuleModel, withActor } = await import("../src/lib/modules/registry");
  const { setFieldRestrictions } = await import("../src/lib/access/admin");
  const receiver: ModelActor = { ...auxiliary, company: { id: b.id, name: "B", parentId: root.id } }, manager: ModelActor = { ...admin, company: receiver.company };
  const originPrefix = `BR-A/${(await prisma.inventoryWarehouse.findUniqueOrThrow({ where: { id: la.warehouse.id } })).code}/`;
  const destinationPrefix = `BR-B/${(await prisma.inventoryWarehouse.findUniqueOrThrow({ where: { id: lb.warehouse.id } })).code}/`;
  const defaults = (key: string): Record<string, unknown> => ({ ...getModuleModel(`inventory.${key}`)!.entry.contract.createDefaults() });
  async function save(model: string, values: Record<string, unknown>, who = admin) {
    const result = await withActor(who, () => modelService(`inventory.${model}`).save(prisma, who, values)); assert.ok(result.ok, JSON.stringify(result)); return result.values as Doc;
  }
  const attempt = (model: string, doc: Doc, action: string, who = auxiliary, params?: Record<string, unknown>) => withActor(who, () => modelService(`inventory.${model}`).action(prisma, who, { id: doc.id, revision: doc.revision, action, ...(params ? { params } : {}) }));
  async function act(model: string, doc: Doc, action: string, who = auxiliary, params?: Record<string, unknown>) { const result = await attempt(model, doc, action, who, params); assert.ok(result.ok, JSON.stringify(result)); return result.values as Doc; }
  const line = defaults("operationline"), trLine = defaults("branchtransferline"); delete line.operationId; delete trLine.transferId;
  const product = await prisma.productProduct.create({ data: { name: "Política Recepción", sku: "RECEIVING-POLICY", type: "goods", uomId: uom.id } });
  const purchaseType = await prisma.inventoryOperationtype.create({ data: { name: "Compra recepción", code: "POL-BUY", type: "receipt", companyId: a.id, warehouseId: la.warehouse.id, sourceLocationId: la.supplier.id, destinationLocationId: la.internal.id } });
  const transferType = await prisma.inventoryOperationtype.create({ data: { name: "Traslado recepción", code: "POL-TRF", type: "transfer", companyId: a.id, warehouseId: la.warehouse.id, sourceLocationId: la.internal.id } });
  const purchaseInput = { ...defaults("operation"), operationTypeId: purchaseType.id, companyId: a.id, warehouseId: la.warehouse.id, type: "receipt", backorderPolicy: "ask", sourceLocationId: la.supplier.id, destinationLocationId: la.internal.id, scheduledDate: "2026-12-12T18:00:00.000Z", lineIds: [{ ...line, productId: product.id, uomId: uom.id, plannedQuantity: "20", inputUnitCost: "7" }] };
  let purchase = await save("operation", purchaseInput);
  const absent = await attempt("operation", purchase, "programar"); assert.equal(absent.ok, false); if (!absent.ok) assert.match(absent.error, /recepción activa/i);
  assert.equal(await prisma.inventoryLocation.count({ where: { type: "receiving" } }), 0);
  const receptionA = await save("location", { ...defaults("location"), name: "Recepción A", type: "receiving", companyId: a.id, warehouseId: la.warehouse.id });
  assert.equal((await withActor(admin, () => modelService("inventory.location").save(prisma, admin, { ...defaults("location"), name: "Duplicada", type: "receiving", companyId: a.id, warehouseId: la.warehouse.id }))).ok, false);
  await assert.rejects(prisma.inventoryLocation.create({ data: { name: "Duplicada SQL", type: "receiving", companyId: a.id, warehouseId: la.warehouse.id } }));
  purchase = await act("operation", purchase, "programar"); assert.equal(purchase.destinationLocationId, receptionA.id);
  purchase = await save("operation", { ...purchase, lineIds: purchase.lineIds.map(row => ({ ...row, doneQuantity: "20" })) });
  purchase = await act("operation", purchase, "confirmar");
  const stock = async (locationId: string) => (await prisma.inventoryStock.findUnique({ where: { locationId_productId: { locationId, productId: product.id } } }))?.quantity.toFixed() ?? "0";
  const costs = async () => { const cost = await prisma.inventoryValuation.findUniqueOrThrow({ where: { matrixId_productId: { matrixId: root.id, productId: product.id } } }); return [cost.quantity.toFixed(), cost.value.toFixed(), cost.averageCost.toFixed()]; };
  assert.equal(await stock(receptionA.id), "20"); assert.equal(await stock(la.internal.id), "0");
  const report = await withActor(auxiliary, () => modelService("inventory.stock").list(prisma, auxiliary, { query: "", page: 1, pageSize: 50, sort: "id", direction: "asc", filters: [{ field: "productId", operator: "eq", value: product.id }] }));
  assert.ok(report.ok, JSON.stringify(report)); const blocked = report.data.rows.find(row => row.locationId === receptionA.id)!;
  assert.equal(blocked.availableQuantity, "0.000000"); assert.equal(blocked.receivingQuantity, "20.000000");
  const deliveredType = await prisma.inventoryOperationtype.create({ data: { name: "Entrega prueba", code: "POL-OUT", type: "delivery", companyId: a.id, warehouseId: la.warehouse.id } });
  const forbiddenSale = await modelService("inventory.operation").save(prisma, auxiliary, { ...purchaseInput, operationTypeId: deliveredType.id, type: "delivery", sourceLocationId: receptionA.id, destinationLocationId: null }); assert.equal(forbiddenSale.ok, false);
  async function move(source: string, destination: string, amount: string) {
    let doc = await save("operation", { ...defaults("operation"), operationTypeId: transferType.id, companyId: a.id, warehouseId: la.warehouse.id, type: "transfer", backorderPolicy: "ask", sourceLocationId: source, destinationLocationId: destination, scheduledDate: "2026-12-12T18:00:00.000Z", lineIds: [{ ...line, productId: product.id, uomId: uom.id, plannedQuantity: amount }] });
    doc = await act("operation", doc, "programar"); doc = await save("operation", { ...doc, lineIds: doc.lineIds.map(row => ({ ...row, doneQuantity: amount })) }); return act("operation", doc, "confirmar");
  }
  const adjustment = await save("location", { ...defaults("location"), name: "Ajuste recepción", type: "adjustment", companyId: a.id });
  const countType = await prisma.inventoryOperationtype.create({ data: { name: "Conteo recepción", code: "POL-CNT", type: "count", companyId: a.id, warehouseId: la.warehouse.id, sourceLocationId: receptionA.id, destinationLocationId: adjustment.id } });
  let count = await save("operation", { ...defaults("operation"), operationTypeId: countType.id, companyId: a.id, warehouseId: la.warehouse.id, type: "count", backorderPolicy: "never", sourceLocationId: receptionA.id, destinationLocationId: adjustment.id, documentDate: "2026-12-12", countReason: "Revisión de recepción", lineIds: [{ ...line, productId: product.id, uomId: uom.id }] });
  count = await act("operation", count, "iniciarConteo");
  const originalCost = await costs();
  const placement = await move(receptionA.id, la.internal.id, "10"); assert.equal(placement.destinationLocationId, la.internal.id);
  assert.equal(await stock(receptionA.id), "10"); assert.equal(await stock(la.internal.id), "10"); assert.deepEqual(await costs(), originalCost);
  count = await save("operation", { ...count, lineIds: count.lineIds.map(row => ({ ...row, countedQuantity: "20" })) });
  assert.equal((await attempt("operation", count, "confirmarConteo", admin)).ok, false);
  await act("operation", count, "cancelar");
  const quarantineType = await prisma.inventoryOperationtype.create({ data: { name: "Revisar daño", code: "POL-Q", type: "quarantine", companyId: a.id, warehouseId: la.warehouse.id, sourceLocationId: receptionA.id } });
  let damaged = await save("operation", { ...defaults("operation"), operationTypeId: quarantineType.id, companyId: a.id, warehouseId: la.warehouse.id, type: "quarantine", backorderPolicy: "never", sourceLocationId: receptionA.id, destinationLocationId: null, quarantineReason: "Daño encontrado al revisar", lineIds: [{ ...line, productId: product.id, uomId: uom.id, plannedQuantity: "1" }] });
  damaged = await act("operation", damaged, "confirmarCuarentena");
  assert.equal(await stock(String(damaged.destinationLocationId)), "1"); assert.equal(await stock(receptionA.id), "9"); assert.deepEqual(await costs(), originalCost);
  const changed = await modelService("inventory.location").save(prisma, admin, { ...receptionA, type: "internal" }); assert.equal(changed.ok, false);
  const transferInput = { ...defaults("branchtransfer"), operationTypeKey: transferType.id, sourceLocationKey: la.internal.id, destinationWarehouseKey: lb.warehouse.id, scheduledDate: "2026-12-12T18:00:00.000Z", arrivalDate: "2026-12-13T18:00:00.000Z", lineIds: [{ ...trLine, productId: product.id, uomId: uom.id, plannedQuantity: "5" }] };
  let shipment = await save("branchtransfer", transferInput, auxiliary);
  assert.ok(String(shipment.name).startsWith(`${originPrefix}TRF-`));
  const missingDestination = await attempt("branchtransfer", shipment, "programar"); assert.equal(missingDestination.ok, false); if (!missingDestination.ok) assert.match(missingDestination.error, /recepción activa/i);
  const receptionB = await save("location", { ...defaults("location"), name: "Recepción B", type: "receiving", companyId: b.id, warehouseId: lb.warehouse.id }, manager);
  shipment = await act("branchtransfer", shipment, "programar"); shipment = await save("branchtransfer", { ...shipment, lineIds: shipment.lineIds.map(row => ({ ...row, sendQuantity: "5" })) }, auxiliary); shipment = await act("branchtransfer", shipment, "enviar", auxiliary, { decision: "create" });
  assert.equal((await attempt("branchtransfer", shipment, "recibirTodo", auxiliary)).ok, false); assert.equal((await attempt("branchtransfer", shipment, "recibirTodo", { ...reader, company: receiver.company })).ok, false);
  await prisma.inventoryLocation.update({ where: { id: receptionB.id }, data: { active: false } });
  assert.equal((await modelService("inventory.location").save(prisma, manager, { ...defaults("location"), name: "Otra recepción", type: "receiving", companyId: b.id, warehouseId: lb.warehouse.id })).ok, false);
  assert.equal((await attempt("branchtransfer", shipment, "recibirTodo", receiver)).ok, false); assert.equal(await stock(receptionB.id), "0");
  await prisma.inventoryLocation.update({ where: { id: receptionB.id }, data: { active: true } });
  shipment = await act("branchtransfer", shipment, "recibirLlegada", receiver, { items: JSON.stringify([{ productId: product.id, quantity: "2" }]) });
  assert.equal(shipment.state, "transit"); assert.equal(await stock(receptionB.id), "2");
  assert.equal(await prisma.inventoryOperationtype.count({ where: { warehouseId: lb.warehouse.id, code: "ERP-RCV" } }), 1);
  const race = await Promise.all([1, 2].map(() => attempt("branchtransfer", shipment, "recibirTodo", receiver))); assert.equal(race.filter(row => row.ok).length, 1, JSON.stringify(race));
  const latest = await modelService("inventory.branchtransfer").read(prisma, receiver, shipment.id); assert.ok(latest.ok); shipment = latest.values as Doc; assert.equal(shipment.state, "completed");
  assert.equal(await stock(receptionB.id), "5"); assert.equal(await stock(lb.internal.id), "0"); assert.deepEqual(await costs(), originalCost);
  assert.equal(await prisma.inventoryOperation.count({ where: { branchTransferKey: shipment.id, transferStage: "receive" } }), 2);
  // Cross-warehouse within one branch also lands in Receiving, never directly available.
  const otherWarehouse = await save("warehouse", { ...defaults("warehouse"), name: "Otro almacén A", code: "POL-A2", companyId: a.id });
  const otherInternal = await prisma.inventoryLocation.findFirstOrThrow({ where: { warehouseId: otherWarehouse.id, type: "internal" } });
  let crossDraft = await save("operation", { ...purchaseInput, type: "transfer", operationTypeId: transferType.id, sourceLocationId: la.internal.id, destinationLocationId: otherInternal.id, lineIds: [{ ...line, productId: product.id, uomId: uom.id, plannedQuantity: "1" }] });
  assert.equal((await attempt("operation", crossDraft, "programar")).ok, false);
  const otherReception = await save("location", { ...defaults("location"), name: "Recepción A2", type: "receiving", companyId: a.id, warehouseId: otherWarehouse.id });
  crossDraft = await act("operation", crossDraft, "programar"); assert.equal(crossDraft.destinationLocationId, otherReception.id);
  crossDraft = await save("operation", { ...crossDraft, lineIds: crossDraft.lineIds.map(row => ({ ...row, doneQuantity: "1" })) }); await act("operation", crossDraft, "confirmar");
  assert.equal(await stock(otherReception.id), "1"); assert.equal(await stock(otherInternal.id), "0"); assert.deepEqual(await costs(), originalCost);
  // No direct destinations/legacy quarantine route may override the receipt policy.
  assert.equal((await attempt("branchtransfer", shipment, "recibirEnCuarentena", receiver, { productId: product.id, quantity: "1" })).ok, false);
  // A real incoming purchase can be returned to its supplier before becoming available.
  const original = await prisma.inventoryMovement.findFirstOrThrow({ where: { operationId: purchase.id } });
  let supplierReturn = await save("stockreturn", { ...defaults("stockreturn"), originalMovementId: original.id, companyId: a.id, warehouseId: la.warehouse.id, productId: product.id, uomId: uom.id, type: "supplier", locationId: receptionA.id, quantity: "1", reason: "Rechazo al proveedor en revisión" });
  supplierReturn = await act("stockreturn", supplierReturn, "confirmar", admin);
  assert.ok(String(supplierReturn.name).startsWith(`${originPrefix}DEV-`));
  assert.equal(supplierReturn.state, "confirmed"); assert.equal(await stock(receptionA.id), "8");
  assert.deepEqual(await costs(), ["19", "133", "7"]);

  let returning = await save("branchtransfer", { ...transferInput, lineIds: [{ ...trLine, productId: product.id, uomId: uom.id, plannedQuantity: "1" }] }, auxiliary);
  returning = await act("branchtransfer", returning, "programar"); returning = await save("branchtransfer", { ...returning, lineIds: returning.lineIds.map(row => ({ ...row, sendQuantity: "1" })) }, auxiliary); returning = await act("branchtransfer", returning, "enviar", auxiliary, { decision: "create" });
  let rejection = await save("transitresolution", { ...defaults("transitresolution"), type: "rejection", transferId: returning.id, productId: product.id, uomId: uom.id, quantity: "1", reason: "Retorno comprobado", scheduledDate: "2026-12-13T18:00:00.000Z" }, receiver);
  assert.ok(String(rejection.name).startsWith(`${destinationPrefix}RES-`));
  rejection = await act("transitresolution", rejection, "rechazar", receiver);
  rejection = await act("transitresolution", rejection, "recibirRetorno", auxiliary, { quantity: "1" });
  assert.equal(rejection.state, "confirmed"); assert.equal(await stock(receptionA.id), "9"); assert.deepEqual(await costs(), ["19", "133", "7"]);

  const bulkProducts = await prisma.productProduct.createManyAndReturn({ data: Array.from({ length: 50 }, (_, index) => ({ name: `Recepción lote ${index}`, sku: `RECEIVING-BULK-${index}`, type: "goods" as const, uomId: uom.id })) });
  const openingType = await prisma.inventoryOperationtype.create({ data: { name: "Saldo inicial lote", code: "POL-OPEN", type: "opening", companyId: a.id, warehouseId: la.warehouse.id, destinationLocationId: la.internal.id } });
  let opening = await save("operation", { ...defaults("operation"), operationTypeId: openingType.id, companyId: a.id, warehouseId: la.warehouse.id, type: "opening", backorderPolicy: "never", sourceLocationId: null, destinationLocationId: la.internal.id, documentDate: "2026-12-12", openingReason: "Saldo de fixture", lineIds: bulkProducts.map(p => ({ ...line, productId: p.id, uomId: p.uomId, plannedQuantity: "1", inputUnitCost: "2" })) });
  opening = await act("operation", opening, "confirmarApertura", admin);
  assert.equal(opening.state, "confirmed");
  let bulk = await save("branchtransfer", { ...transferInput, lineIds: bulkProducts.map(p => ({ ...trLine, productId: p.id, uomId: p.uomId, plannedQuantity: "1" })) }, auxiliary);
  bulk = await act("branchtransfer", bulk, "programar"); bulk = await save("branchtransfer", { ...bulk, lineIds: bulk.lineIds.map(row => ({ ...row, sendQuantity: "1" })) }, auxiliary); bulk = await act("branchtransfer", bulk, "enviar", auxiliary, { decision: "create" });
  await setFieldRestrictions(prisma, admin, "inventory.auxiliar", [{ model: "inventory.location", field: "type", policy: { noRead: true, noWrite: true, invisible: false, readOnly: false } }]);
  assert.equal((await attempt("branchtransfer", bulk, "recibirTodo", receiver)).ok, false);
  await setFieldRestrictions(prisma, admin, "inventory.auxiliar", [{ model: "inventory.location", field: "type", policy: { noRead: false, noWrite: false, invisible: false, readOnly: false } }]);
  await setFieldRestrictions(prisma, admin, "inventory.auxiliar", [{ model: "inventory.operationline", field: "doneQuantity", policy: { noRead: false, noWrite: true, invisible: false, readOnly: false } }]);
  assert.equal((await attempt("branchtransfer", bulk, "recibirTodo", receiver)).ok, false);
  assert.equal(await prisma.inventoryStock.count({ where: { locationId: receptionB.id, productId: { in: bulkProducts.map(p => p.id) } } }), 0);
  assert.equal(await prisma.inventoryOperation.count({ where: { branchTransferKey: bulk.id, transferStage: "receive" } }), 0);
  await setFieldRestrictions(prisma, admin, "inventory.auxiliar", [{ model: "inventory.operationline", field: "doneQuantity", policy: { noRead: false, noWrite: false, invisible: false, readOnly: false } }]);
  const bulkCost = await prisma.inventoryValuation.findMany({ where: { productId: { in: bulkProducts.map(p => p.id) } }, orderBy: { productId: "asc" }, select: { productId: true, quantity: true, value: true, averageCost: true } });
  const started = performance.now(); bulk = await act("branchtransfer", bulk, "recibirTodo", receiver);
  assert.equal(bulk.state, "completed");
  const arrival = await prisma.inventoryOperation.findMany({ where: { branchTransferKey: bulk.id, transferStage: "receive" } }); assert.equal(arrival.length, 1);
  assert.ok(arrival[0].name.startsWith(`${destinationPrefix}INV-`));
  assert.equal(await prisma.inventoryMovement.count({ where: { operationId: arrival[0].id } }), 50);
  assert.equal(await prisma.inventoryStock.count({ where: { locationId: receptionB.id, quantity: "1", productId: { in: bulkProducts.map(p => p.id) } } }), 50);
  assert.deepEqual(await prisma.inventoryValuation.findMany({ where: { productId: { in: bulkProducts.map(p => p.id) } }, orderBy: { productId: "asc" }, select: { productId: true, quantity: true, value: true, averageCost: true } }), bulkCost);
  console.log(`✓ One-click 50-product Receiving (${Math.round(performance.now() - started)} ms), quarantine review, stale physical count rejection, supplier return before availability, NoRead and late rollback all verified.`);
  const secondShelf = await save("location", { ...defaults("location"), name: "Segundo estante B", type: "internal", companyId: b.id, warehouseId: lb.warehouse.id }, manager);
  await prisma.inventoryStoragerule.createMany({ data: bulkProducts.map((p, index) => ({ name: `Acomodo ${index}`, companyId: b.id, warehouseId: lb.warehouse.id, productId: p.id, destinationLocationId: index % 2 ? secondShelf.id : lb.internal.id })) });
  const arrivalRead = await withActor(receiver, () => modelService("inventory.operation").read(prisma, receiver, arrival[0].id)); assert.ok(arrivalRead.ok);
  const putawayStarted = performance.now();
  await act("operation", arrivalRead.values as Doc, "enviarAUbicacion", receiver);
  const putawayDocuments = await prisma.inventoryOperation.findMany({ where: { putawayOfId: arrival[0].id } }); assert.equal(putawayDocuments.length, 1);
  assert.ok(putawayDocuments[0].name.startsWith(`${destinationPrefix}INV-`));
  assert.equal(await prisma.inventoryMovement.count({ where: { operationId: putawayDocuments[0].id } }), 50);
  assert.equal(await prisma.inventoryStock.count({ where: { locationId: receptionB.id, productId: { in: bulkProducts.map(p => p.id) }, quantity: 0 } }), 50);
  assert.equal(await prisma.inventoryMovement.count({ where: { operationId: putawayDocuments[0].id, destinationLocationId: secondShelf.id } }), 25);
  assert.deepEqual(await prisma.inventoryValuation.findMany({ where: { productId: { in: bulkProducts.map(p => p.id) } }, orderBy: { productId: "asc" }, select: { productId: true, quantity: true, value: true, averageCost: true } }), bulkCost);
  assert.equal((await attempt("operation", arrivalRead.values as Doc, "enviarAUbicacion", receiver)).ok, false);
  console.log(`✓ Branch receipt putaway: 50 products to two final locations in one linked INV (${Math.round(performance.now() - putawayStarted)} ms), unchanged matrix quantity/value/AVCO and no duplicate dispatch.`);
  console.log("✓ Receiving policy: mandatory/unique/manual setup, purchase blocked availability, same-warehouse placement, cross-warehouse and branch ingress, automatic technical type, partial/full receipts, concurrency, historical identity, permissions and unchanged AVCO.");
}
