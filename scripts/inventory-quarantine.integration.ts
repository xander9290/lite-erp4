import assert from "node:assert/strict";
import type { PrismaClient } from "../src/generated/prisma/client";
import type { ModelActor } from "../src/lib/orm/context";
import { rehearseQuarantineMigration } from "./inventory-quarantine-migration";
import { receivedLines, review, reviewDraft } from "./inventory-review";

type Place = { warehouse: { id: string; companyId: string }; internal: { id: string }; receiving: { id: string }; supplier: { id: string }; customer: { id: string } };
type Doc = Record<string, unknown> & { id: string; revision: string; lineIds: Record<string, unknown>[] };
type Fixture = { prisma: PrismaClient; admin: ModelActor; auxiliary: ModelActor; reader: ModelActor; a: { id: string }; b: { id: string }; root: { id: string }; uom: { id: string }; la: Place; lb: Place; connectionString: string; schema: string; sql: string; checks: string };

/** Runs only under the outer fixture's disposable PostgreSQL schema. */
export async function verifyQuarantine(f: Fixture) {
  const { prisma, admin, auxiliary, reader, a, b, root, uom, la, lb } = f;
  await rehearseQuarantineMigration(f.connectionString, f.schema, f.sql, f.checks);
  const { modelService, getModuleModel, withActor } = await import("../src/lib/modules/registry");
  const operation = modelService("inventory.operation"), locations = modelService("inventory.location"), transfers = modelService("inventory.branchtransfer");
  const defaults = (key: string): Record<string, unknown> => ({ ...getModuleModel(`inventory.${key}`)!.entry.contract.createDefaults() });
  const product = await prisma.productProduct.create({ data: { sku: "Q-MAIN", name: "Mercancía revisable", type: "goods", uomId: uom.id } });
  async function type(place: Place, kind: "receipt" | "delivery" | "transfer" | "quarantine" | "release", code: string) {
    return prisma.inventoryOperationtype.create({ data: { name: code, code, companyId: place.warehouse.companyId, warehouseId: place.warehouse.id, type: kind,
      sourceLocationId: kind === "receipt" ? place.supplier.id : kind === "release" ? null : place.internal.id,
      destinationLocationId: kind === "receipt" ? place.receiving.id : kind === "release" ? place.internal.id : kind === "delivery" ? place.customer.id : null,
    } });
  }
  const receipt = await type(la, "receipt", "Q-RECEIPT"), delivery = await type(la, "delivery", "Q-DELIVERY"), transferType = await type(la, "transfer", "Q-TRANSFER");
  const ingress = await type(la, "quarantine", "Q-IN"), release = await type(la, "release", "Q-OUT");
  const managerUser = await prisma.user.create({ data: { login: "quarantine_manager", name: "Quarantine manager", password: "fixture-only" } });
  await prisma.accessUserGroup.createMany({ data: ["inventory.admin", "product.read", "company.read"].map(groupId => ({ userId: managerUser.id, groupId })) });
  await prisma.companyCoreUser.create({ data: { recordId: managerUser.id, companyCoreUserCompanyIdsLinkSourceRecords: { create: { targetId: a.id } } } });
  const manager: ModelActor = { id: managerUser.id, sessionVersion: 0, company: auxiliary.company };
  const atB = { ...auxiliary, company: { id: b.id, name: "Sucursal B", parentId: root.id } };
  function line(amount: string, destinationKind: "internal" | "quarantine" = "internal", cost: string | null = null, selected = product) {
    const values = defaults("operationline"); delete values.operationId;
    return { ...values, productId: selected.id, uomId: selected.uomId, plannedQuantity: amount, destinationKind, inputUnitCost: cost };
  }
  function input(selectedType: typeof receipt, amount: string, cost: string | null = null, selected = product) {
    return { ...defaults("operation"), operationTypeId: selectedType.id, companyId: selectedType.companyId, warehouseId: selectedType.warehouseId, type: selectedType.type,
      backorderPolicy: selectedType.backorderPolicy, sourceLocationId: selectedType.sourceLocationId, destinationLocationId: selectedType.destinationLocationId,
      scheduledDate: "2026-12-15T18:00:00.000Z", lineIds: [line(amount, "internal", cost, selected)] };
  }
  async function save(values: Record<string, unknown>, who = auxiliary): Promise<Doc> {
    const result = await withActor(who, () => operation.save(prisma, who, values));
    assert.ok(result.ok, JSON.stringify(result)); return result.values as Doc;
  }
  async function act(record: Doc, action: string, who = auxiliary, params?: Record<string, unknown>): Promise<Doc> {
    const result = await withActor(who, () => operation.action(prisma, who, { id: record.id, revision: record.revision, action, ...(params ? { params } : {}) }));
    assert.ok(result.ok, JSON.stringify(result)); return result.values as Doc;
  }
  const deny = async (record: Doc, action: string, who = auxiliary) => assert.equal((await withActor(who, () => operation.action(prisma, who, { id: record.id, revision: record.revision, action }))).ok, false);
  const physical = (locationId: string, selected = product) => prisma.inventoryStock.findUniqueOrThrow({ where: { locationId_productId: { locationId, productId: selected.id } } });
  const valuation = (selected = product) => prisma.inventoryValuation.findUniqueOrThrow({ where: { matrixId_productId: { matrixId: root.id, productId: selected.id } } });
  const quarantine = (place = la) => prisma.inventoryLocation.findFirstOrThrow({ where: { warehouseId: place.warehouse.id, type: "quarantine" } });
  const localTypes = modelService("inventory.operationtype");
  assert.equal((await locations.save(prisma, auxiliary, { ...defaults("location"), name: "Manual no autorizada", type: "quarantine", warehouseId: la.warehouse.id, companyId: a.id })).ok, false);
  // Purchases no longer classify apt/quarantine on arrival: every line lands in Recepción and is split on review.
  let mixed = await save({ ...input(receipt, "8", "25"), lineIds: [line("8", "internal", "25"), line("2", "quarantine", "25")] });
  assert.deepEqual(mixed.lineIds.map(row => row.destinationKind), ["internal", "internal"]); assert.equal(mixed.destinationLocationId, la.receiving.id);
  mixed = await act(mixed, "programar");
  assert.equal((await physical(la.receiving.id)).incoming.toFixed(), "10");
  assert.equal(await prisma.inventoryStock.count({ where: { locationId: la.internal.id, productId: product.id } }), 0);
  mixed = await save({ ...mixed, lineIds: mixed.lineIds.map(row => ({ ...row, doneQuantity: row.plannedQuantity })) });
  mixed = await act(mixed, "confirmar");
  assert.equal(await prisma.inventoryLocation.count({ where: { warehouseId: la.warehouse.id, type: "quarantine" } }), 0);
  assert.equal((await physical(la.receiving.id)).quantity.toFixed(), "10"); assert.equal((await physical(la.receiving.id)).incoming.toFixed(), "0");
  const piece = (quantity: string, selected = product) => [{ productId: selected.id, uomId: selected.uomId, quantity }];
  const unexplained = await reviewDraft(prisma, { place: la, who: auxiliary, lines: piece("2"), quarantineReason: null });
  await deny(unexplained, "confirmarCuarentena"); // A physical quarantine review requires an explicit reason.
  await act(unexplained, "cancelar");
  const apt = await review(prisma, { place: la, who: auxiliary, lines: piece("8") });
  const damaged = await review(prisma, { place: la, who: auxiliary, lines: piece("2"), quarantineReason: "Dos piezas con daño visible" });
  const q = await quarantine();
  assert.equal((await physical(la.receiving.id)).quantity.toFixed(), "0");
  assert.equal((await physical(la.internal.id)).quantity.toFixed(), "8"); assert.equal((await physical(q.id)).quantity.toFixed(), "2");
  assert.equal((await valuation()).quantity.toFixed(), "10"); assert.equal((await valuation()).value.toFixed(), "250");
  assert.equal((await physical(la.internal.id)).incoming.toFixed(), "0");
  assert.equal(await prisma.inventoryOperation.count({ where: { backorderOfId: mixed.id } }), 0);
  assert.equal(await prisma.inventoryMovement.count({ where: { operationId: mixed.id, destinationLocationId: la.receiving.id } }), 2);
  const movements = await prisma.inventoryMovement.findMany({ where: { operationId: { in: [apt.id, damaged.id] } } });
  assert.equal(movements.length, 2); assert.deepEqual(movements.map(row => row.destinationLocationId).sort(), [la.internal.id, q.id].sort());
  const stockList = await withActor(reader, () => modelService("inventory.stock").list(prisma, reader, { query: "", page: 1, pageSize: 50, sort: "id", direction: "asc", filters: [{ field: "productId", operator: "eq", value: product.id }] }));
  assert.ok(stockList.ok, JSON.stringify(stockList));
  const blocked = stockList.data.rows.find(row => row.locationId === q.id)!;
  assert.equal(blocked.availableQuantity, "0.000000"); assert.equal(blocked.quarantineQuantity, "2.000000"); assert.equal(blocked.availableForecast, "0.000000");
  assert.equal("value" in blocked, false);
  for (const selectedType of [delivery, transferType]) assert.equal((await operation.save(prisma, admin, { ...input(selectedType, "1"), sourceLocationId: q.id, destinationLocationId: selectedType.type === "delivery" ? la.customer.id : la.internal.id })).ok, false);
  const qRead = await locations.read(prisma, auxiliary, q.id); assert.ok(qRead.ok);
  assert.equal((await locations.save(prisma, admin, { ...qRead.values, type: "internal" })).ok, false);
  assert.equal((await localTypes.save(prisma, admin, { ...defaults("operationtype"), name: "Salida inválida", code: "Q-BYPASS", warehouseId: la.warehouse.id, companyId: a.id, type: "transfer", sourceLocationId: q.id, destinationLocationId: la.internal.id })).ok, false);
  console.log("✓ A purchase of 10 is fully received in Recepción and reviewed as 8 apt + 2 quarantine, forecasts nothing available before review, preserves AVCO and blocks ordinary exits/type conversion.");

  let damage = await save(input(ingress, "3"));
  await deny(damage, "programar"); await deny(damage, "confirmar"); await deny(damage, "confirmarCuarentena");
  assert.equal((await operation.save(prisma, auxiliary, { ...damage, lineIds: damage.lineIds.map(row => ({ ...row, doneQuantity: "1" })) })).ok, false);
  const beforeCost = await valuation(), beforeStock = await physical(la.internal.id);
  damage = await act(await save({ ...damage, quarantineReason: "Daño detectado en almacén" }), "confirmarCuarentena");
  assert.equal((await physical(la.internal.id)).quantity.toFixed(), "5"); assert.equal((await physical(q.id)).quantity.toFixed(), "5");
  assert.equal((await physical(la.internal.id)).physicalVersion, beforeStock.physicalVersion + 1);
  assert.equal((await valuation()).value.toFixed(), beforeCost.value.toFixed()); assert.equal((await valuation()).averageCost.toFixed(), beforeCost.averageCost.toFixed());
  assert.equal((await operation.save(prisma, auxiliary, { ...damage, quarantineReason: "Alterado" })).ok, false);
  let approved = await save({ ...input(release, "2"), quarantineReason: "Revisión favorable de dos piezas" });
  await deny(approved, "liberarCuarentena"); await deny(approved, "liberarCuarentena", reader); await deny(approved, "confirmar");
  approved = await act(approved, "liberarCuarentena", manager);
  assert.equal((await physical(q.id)).quantity.toFixed(), "3"); assert.equal((await physical(la.internal.id)).quantity.toFixed(), "7");
  assert.equal((await valuation()).value.toFixed(), "250"); assert.equal((await valuation()).quantity.toFixed(), "10");
  const oversized = await save({ ...input(release, "4"), quarantineReason: "Cantidad excesiva" });
  await deny(oversized, "liberarCuarentena", manager);
  assert.equal((await physical(q.id)).quantity.toFixed(), "3");
  assert.equal((await operation.read(prisma, atB, approved.id)).ok, false);
  console.log("✓ Aux reports warehouse damage, only business Administrator releases explicit partial quantities, no negative stock and unchanged matrix value/average.");

  const inactiveRead = await locations.read(prisma, auxiliary, q.id); assert.ok(inactiveRead.ok);
  const deactivated = await locations.save(prisma, auxiliary, { ...inactiveRead.values, active: false }); assert.ok(deactivated.ok);
  const inactiveIngress = await save({ ...input(ingress, "1"), quarantineReason: "Ingreso con cuarentena inactiva" });
  await deny(inactiveIngress, "confirmarCuarentena");
  assert.equal(await prisma.inventoryLocation.count({ where: { warehouseId: la.warehouse.id, type: "quarantine" } }), 1);
  assert.equal((await quarantine()).active, false);
  const reactivated = await locations.save(prisma, auxiliary, { ...deactivated.values, active: true }); assert.ok(reactivated.ok);
  await assert.rejects(prisma.inventoryLocation.create({ data: { name: "Duplicada", companyId: a.id, warehouseId: la.warehouse.id, type: "quarantine" } }));
  await assert.rejects(prisma.inventoryLocation.create({ data: { name: "Sin almacén", companyId: a.id, type: "quarantine" } }));
  let partial = await act(await save(input(receipt, "2", "30")), "programar");
  assert.equal((await physical(la.internal.id)).incoming.toFixed(), "0");
  partial = await save({ ...partial, lineIds: partial.lineIds.map(row => ({ ...row, doneQuantity: "1" })) });
  partial = await act(partial, "confirmarParcial", auxiliary, { decision: "create" });
  const pending = await prisma.inventoryOperation.findFirstOrThrow({ where: { backorderOfId: partial.id } });
  const pendingRead = await operation.read(prisma, auxiliary, pending.id); assert.ok(pendingRead.ok);
  const pendingDoc = pendingRead.values as Doc;
  assert.equal(pendingDoc.destinationLocationId, la.receiving.id); assert.equal((await physical(la.internal.id)).incoming.toFixed(), "0");
  assert.equal((await physical(la.receiving.id)).incoming.toFixed(), "1");
  await act(await save({ ...pendingDoc, lineIds: pendingDoc.lineIds.map(row => ({ ...row, doneQuantity: "1" })) }), "confirmar");
  await review(prisma, { place: la, who: auxiliary, lines: piece("2"), quarantineReason: "Recepción parcial bloqueada" });
  assert.equal((await physical(q.id)).quantity.toFixed(), "5");
  console.log("✓ Inactive quarantine requires explicit reactivation, SQL enforces one location including inactive, partial purchase backorders keep Recepción as destination without available forecast.");

  const transferProduct = await prisma.productProduct.create({ data: { sku: "Q-BRANCH", name: "Recepción dañada entre sucursales", type: "goods", uomId: uom.id } });
  let purchased = await act(await save(input(receipt, "10", "12", transferProduct)), "programar");
  purchased = await save({ ...purchased, lineIds: purchased.lineIds.map(row => ({ ...row, doneQuantity: "10" })) }); await review(prisma, { place: la, who: auxiliary, lines: receivedLines(await act(purchased, "confirmar")) });
  const lineDefaults = defaults("branchtransferline"); delete lineDefaults.transferId;
  let shipmentResult = await transfers.save(prisma, auxiliary, { ...defaults("branchtransfer"), operationTypeKey: transferType.id, sourceLocationKey: la.internal.id, destinationWarehouseKey: lb.warehouse.id, scheduledDate: "2026-12-15T18:00:00.000Z", arrivalDate: "2026-12-16T18:00:00.000Z", lineIds: [{ ...lineDefaults, productId: transferProduct.id, uomId: uom.id, plannedQuantity: "10" }] });
  assert.ok(shipmentResult.ok, JSON.stringify(shipmentResult));
  let shipment = shipmentResult.values as Doc;
  async function transferAction(action: string, who = auxiliary, params?: Record<string, unknown>) {
    const result = await withActor(who, () => transfers.action(prisma, who, { id: shipment.id, revision: shipment.revision, action, ...(params ? { params } : {}) }));
    assert.ok(result.ok, JSON.stringify(result)); shipment = result.values as Doc;
  }
  await transferAction("programar");
  shipmentResult = await transfers.save(prisma, auxiliary, { ...shipment, lineIds: shipment.lineIds.map(row => ({ ...row, sendQuantity: "10" })) }); assert.ok(shipmentResult.ok); shipment = shipmentResult.values as Doc;
  await transferAction("enviar", auxiliary, { decision: "create" });
  const transferCost = await valuation(transferProduct);
  // The old shortcut straight into quarantine is gone; the whole arrival waits in the recipient Recepción.
  assert.equal((await withActor(atB, () => transfers.action(prisma, atB, { id: shipment.id, revision: shipment.revision, action: "recibirEnCuarentena", params: { productId: transferProduct.id, quantity: "2" } }))).ok, false);
  await transferAction("recibir", atB, { productId: transferProduct.id, quantity: "8" });
  await transferAction("recibirTodo", atB);
  assert.equal((await physical(lb.receiving.id, transferProduct)).quantity.toFixed(), "10");
  await review(prisma, { place: lb, who: atB, lines: piece("8", transferProduct) });
  const localReview = await review(prisma, { place: lb, who: atB, lines: piece("2", transferProduct), quarantineReason: "Dos piezas aceptadas con daño" });
  assert.equal(shipment.state, "completed"); assert.equal(shipment.lineIds[0].receivedQuantity, "10.000000");
  const qb = await quarantine(lb);
  assert.equal((await physical(qb.id, transferProduct)).quantity.toFixed(), "2"); assert.equal((await physical(lb.internal.id, transferProduct)).quantity.toFixed(), "8");
  assert.equal((await valuation(transferProduct)).value.toFixed(), transferCost.value.toFixed());
  assert.equal((await valuation(transferProduct)).quantity.toFixed(), transferCost.quantity.toFixed());
  const localReceipt = await prisma.inventoryOperation.findUniqueOrThrow({ where: { id: localReview.id } });
  assert.equal(localReceipt.destinationLocationId, qb.id);
  assert.equal(localReceipt.quarantineReason, "Dos piezas aceptadas con daño");
  assert.equal((await operation.read(prisma, auxiliary, localReceipt.id)).ok, false);
  console.log("✓ Branch shipment 10 is received whole and reviewed as 8 apt + 2 quarantine without a backorder or double value; recipient provisions only its own warehouse quarantine.");

  const releaseOne = await save({ ...input(release, "3"), quarantineReason: "Revisión A" }), releaseTwo = await save({ ...input(release, "3"), quarantineReason: "Revisión B" });
  const race = await Promise.all([releaseOne, releaseTwo].map(doc => withActor(manager, () => operation.action(prisma, manager, { id: doc.id, revision: doc.revision, action: "liberarCuarentena" }))));
  assert.equal(race.filter(result => result.ok).length, 1, JSON.stringify(race));
  assert.equal((await physical(q.id)).quantity.toFixed(), "2");
  const rollbackWarehouse = await prisma.inventoryWarehouse.create({ data: { code: "Q-ROLL", name: "Rollback", companyId: a.id } });
  const rollbackInternal = await prisma.inventoryLocation.create({ data: { name: "Rollback interna", type: "internal", companyId: a.id, warehouseId: rollbackWarehouse.id } });
  const rollbackReceiving = await prisma.inventoryLocation.create({ data: { name: "Rollback recepción", type: "receiving", companyId: a.id, warehouseId: rollbackWarehouse.id } });
  const rollbackPlace = { warehouse: rollbackWarehouse, internal: rollbackInternal, receiving: rollbackReceiving, supplier: la.supplier, customer: la.customer };
  const rollbackType = await type(rollbackPlace, "receipt", "Q-ROLL-REC");
  const rollbackProduct = await prisma.productProduct.create({ data: { sku: "Q-ROLLBACK", name: "Rollback cuarentena", type: "goods", uomId: uom.id } });
  let rollback = await act(await save(input(rollbackType, "1", "10", rollbackProduct)), "programar");
  rollback = await save({ ...rollback, lineIds: rollback.lineIds.map(row => ({ ...row, doneQuantity: "1" })) });
  await act(rollback, "confirmar");
  let rollbackIngress = await reviewDraft(prisma, { place: rollbackPlace, who: auxiliary, lines: piece("1", rollbackProduct), quarantineReason: "Ensayo rollback" });
  async function unchanged() {
    assert.equal(await prisma.inventoryLocation.count({ where: { warehouseId: rollbackWarehouse.id, type: "quarantine" } }), 0);
    assert.equal(await prisma.inventoryMovement.count({ where: { operationId: rollbackIngress.id } }), 0);
    assert.equal((await physical(rollbackReceiving.id, rollbackProduct)).quantity.toFixed(), "1");
    assert.equal((await valuation(rollbackProduct)).value.toFixed(), "10");
  }
  // First the location itself cannot be created; then it can, but persisting the executed line fails afterwards.
  await prisma.accessModelOverride.create({ data: { groupId: "inventory.auxiliar", model: "inventory.location", read: true, create: false, write: true, unlink: false } });
  await deny(rollbackIngress, "confirmarCuarentena"); await unchanged();
  await prisma.accessModelOverride.delete({ where: { groupId_model: { groupId: "inventory.auxiliar", model: "inventory.location" } } });
  await prisma.accessModelOverride.create({ data: { groupId: "inventory.auxiliar", model: "inventory.operationline", read: true, create: true, write: false, unlink: false } });
  await deny(rollbackIngress, "confirmarCuarentena"); await unchanged();
  await prisma.accessModelOverride.delete({ where: { groupId_model: { groupId: "inventory.auxiliar", model: "inventory.operationline" } } });
  rollbackIngress = await act(rollbackIngress, "confirmarCuarentena");
  assert.equal(rollbackIngress.state, "confirmed");
  assert.equal(await prisma.inventoryLocation.count({ where: { warehouseId: rollbackWarehouse.id, type: "quarantine" } }), 1);
  console.log("✓ Concurrent releases cannot reuse blocked units; provisioning and late line-permission failures roll back location, value, stock and postings.");
  const raceWarehouse = await prisma.inventoryWarehouse.create({ data: { code: "Q-RACE", name: "Primera llegada concurrente", companyId: a.id } });
  const raceInternal = await prisma.inventoryLocation.create({ data: { name: "Carrera interna", type: "internal", companyId: a.id, warehouseId: raceWarehouse.id } });
  const raceReceiving = await prisma.inventoryLocation.create({ data: { name: "Carrera recepción", type: "receiving", companyId: a.id, warehouseId: raceWarehouse.id } });
  const racePlace = { warehouse: raceWarehouse, internal: raceInternal, receiving: raceReceiving, supplier: la.supplier, customer: la.customer };
  const raceType = await type(racePlace, "receipt", "Q-RACE-REC");
  const raceProducts = await prisma.productProduct.createManyAndReturn({ data: [1, 2].map(index => ({ name: `Carrera cuarentena ${index}`, sku: `Q-FIRST-${index}`, type: "goods" as const, uomId: uom.id })) });
  const raceReviews: Doc[] = [];
  for (const selected of raceProducts) {
    let doc = await act(await save(input(raceType, "1", "10", selected)), "programar");
    doc = await save({ ...doc, lineIds: doc.lineIds.map(row => ({ ...row, doneQuantity: "1" })) }); await act(doc, "confirmar");
    raceReviews.push(await reviewDraft(prisma, { place: racePlace, who: auxiliary, lines: piece("1", selected), quarantineReason: "Revisión simultánea" }));
  }
  const provisionRace = await Promise.all(raceReviews.map(doc => withActor(auxiliary, () => operation.action(prisma, auxiliary, { id: doc.id, revision: doc.revision, action: "confirmarCuarentena" }))));
  assert.ok(provisionRace.some(result => result.ok), JSON.stringify(provisionRace));
  assert.equal(await prisma.inventoryLocation.count({ where: { warehouseId: raceWarehouse.id, type: "quarantine" } }), 1);
  for (const [index, result] of provisionRace.entries()) if (!result.ok) await act(raceReviews[index], "confirmarCuarentena"); // Explicit operator retry after a known aborted transaction.
  const racedLocation = await quarantine(racePlace);
  for (const selected of raceProducts) assert.equal((await physical(racedLocation.id, selected)).quantity.toFixed(), "1");

  const adjustment = await prisma.inventoryLocation.create({ data: { name: "Ajuste de conteo para cuarentena", companyId: a.id, type: "adjustment" } });
  const countType = await prisma.inventoryOperationtype.create({ data: { name: "Conteo de aptas", code: "Q-COUNT", type: "count", companyId: a.id, warehouseId: la.warehouse.id, sourceLocationId: la.internal.id, destinationLocationId: adjustment.id } });
  let count = await act(await save({ ...input(countType, "0"), countReason: "Verificación de versión física" }), "iniciarConteo");
  await act(await save({ ...input(ingress, "1"), quarantineReason: "Separación durante conteo" }), "confirmarCuarentena");
  await act(await save({ ...input(release, "1"), quarantineReason: "Liberación durante conteo" }), "liberarCuarentena", manager);
  count = await save({ ...count, lineIds: count.lineIds.map(row => ({ ...row, countedQuantity: row.baseQuantity })) });
  await deny(count, "confirmarConteo", manager); await act(count, "cancelar", manager);
  console.log("✓ First reviews of different products create one quarantine under concurrency; quarantine/release physical round trips invalidate an active count even when balance returns to its base.");

  const fractionalUnit = await prisma.productUom.create({ data: { name: "Fracción cuarentena", code: "Q-FRAC", quantityStep: "0.001" } });
  const fractionalProduct = await prisma.productProduct.create({ data: { name: "Fraccionario en cuarentena", sku: "Q-FRACTION", type: "goods", uomId: fractionalUnit.id } });
  assert.equal((await operation.save(prisma, auxiliary, { ...input(ingress, "0.0001", null, fractionalProduct), quarantineReason: "Fracción inválida" })).ok, false);
  let free = await act(await save({ ...input(receipt, "1.234", "0", fractionalProduct), lineIds: [{ ...line("1.234", "internal", "0", fractionalProduct), costReason: "Muestra gratuita" }] }), "programar");
  free = await save({ ...free, lineIds: free.lineIds.map(row => ({ ...row, doneQuantity: "1.234" })) }); free = await act(free, "confirmar");
  await review(prisma, { place: la, who: auxiliary, lines: receivedLines(free), quarantineReason: "Daño en muestra gratuita" });
  await act(await save({ ...input(release, "0.123", null, fractionalProduct), quarantineReason: "Fracción revisada" }), "liberarCuarentena", manager);
  assert.equal((await physical(q.id, fractionalProduct)).quantity.toFixed(), "1.111");
  assert.equal((await valuation(fractionalProduct)).value.toFixed(), "0");
  const bulk = await prisma.productProduct.createManyAndReturn({ data: Array.from({ length: 50 }, (_, index) => ({ name: `Cuarentena lote ${index}`, sku: `Q-BULK-${index}`, type: "goods" as const, uomId: uom.id })) });
  let bulkReceipt = await act(await save({ ...input(receipt, "1", "1", bulk[0]), lineIds: bulk.map(selected => line("1", "internal", "1", selected)) }), "programar");
  bulkReceipt = await save({ ...bulkReceipt, lineIds: bulkReceipt.lineIds.map(row => ({ ...row, doneQuantity: "1" })) });
  bulkReceipt = await act(bulkReceipt, "confirmar");
  const ingressStart = performance.now(); await review(prisma, { place: la, who: auxiliary, lines: receivedLines(bulkReceipt), quarantineReason: "Lote recibido para revisión" }); const ingressMs = Math.round(performance.now() - ingressStart);
  const bulkRelease = await save({ ...input(release, "1", null, bulk[0]), quarantineReason: "Lote revisado", lineIds: bulk.map(selected => line("1", "internal", null, selected)) });
  const releaseStart = performance.now(); await act(bulkRelease, "liberarCuarentena", manager); const releaseMs = Math.round(performance.now() - releaseStart);
  const productIds = bulk.map(selected => selected.id);
  assert.equal(await prisma.inventoryStock.count({ where: { locationId: q.id, productId: { in: productIds }, quantity: "0" } }), 50);
  assert.equal(await prisma.inventoryStock.count({ where: { locationId: la.internal.id, productId: { in: productIds }, quantity: "1" } }), 50);
  assert.equal(await prisma.inventoryValuation.count({ where: { matrixId: root.id, productId: { in: productIds }, quantity: "1", value: "1", averageCost: "1" } }), 50);
  console.log(`✓ Exact fractional/zero-cost quarantine and atomic 50-product quarantine review (${ingressMs} ms) / release (${releaseMs} ms) preserve value within document timeout.`);
}
