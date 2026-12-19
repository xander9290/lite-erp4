import assert from "node:assert/strict";
import type { Client } from "pg";
import type { PrismaClient } from "../src/generated/prisma/client";
import type { ModelActor } from "../src/lib/orm/context";
type Place = { warehouse: { id: string; companyId: string }; internal: { id: string }; supplier: { id: string } };
type Fixture = { connectionString: string; sql: string; schema: string; database: Client; prisma: PrismaClient; admin: ModelActor; auxiliary: ModelActor; reader: ModelActor; a: { id: string }; b: { id: string }; root: { id: string }; uom: { id: string }; la: Place; lb: Place };
type Doc = Record<string, unknown> & { id: string; revision: string; lineIds: Record<string, unknown>[] };

export async function verifyStorage(f: Fixture) {
  const { rehearseStorageMigration } = await import("./inventory-storage-migration"); await rehearseStorageMigration(f.connectionString, f.sql);
  const { prisma, admin, auxiliary, reader, a, b, root, uom, la, lb } = f;
  const { modelService, getModuleModel, withActor } = await import("../src/lib/modules/registry");
  const { setFieldRestrictions } = await import("../src/lib/access/admin");
  const defaults = (key: string): Record<string, unknown> => ({ ...getModuleModel(`inventory.${key}`)!.entry.contract.createDefaults() });
  const saveResult = (model: string, values: Record<string, unknown>, who = admin) => withActor(who, () => modelService(`inventory.${model}`).save(prisma, who, values));
  async function save(model: string, values: Record<string, unknown>, who = admin) { const result = await saveResult(model, values, who); assert.ok(result.ok, JSON.stringify(result)); return result.values as Doc; }
  async function load(id: string, who = auxiliary) { const result = await withActor(who, () => modelService("inventory.operation").read(prisma, who, id)); assert.ok(result.ok, JSON.stringify(result)); return result.values as Doc; }
  const result = (doc: Doc, action: string, who = auxiliary) => withActor(who, () => modelService("inventory.operation").action(prisma, who, { id: doc.id, revision: doc.revision, action }));
  async function act(doc: Doc, action: string, who = auxiliary) { const answer = await result(doc, action, who); assert.ok(answer.ok, JSON.stringify(answer)); return answer.values as Doc; }
  const warehouse = await save("warehouse", { ...defaults("warehouse"), name: "Almacén acomodo", code: "PUT", companyId: a.id });
  const loc = async (name: string, type: string) => save("location", { ...defaults("location"), name, type, companyId: a.id, warehouseId: warehouse.id });
  const receiving = await loc("Recepción PUT", "receiving"), shelf1 = await loc("Eléctricos", "internal"), shelf2 = await loc("General", "internal");
  const group = await loc("Agrupación", "grouping");
  const category = await prisma.productCategory.create({ data: { name: "Equipo PUT" } });
  const child = await prisma.productCategory.create({ data: { name: "Eléctricos PUT", parentId: category.id } });
  const p1 = await prisma.productProduct.create({ data: { name: "Cable", sku: "PUT-CABLE", type: "goods", uomId: uom.id, categoryId: child.id } });
  const p2 = await prisma.productProduct.create({ data: { name: "Motor", sku: "PUT-MOTOR", type: "goods", uomId: uom.id, categoryId: child.id } });
  const p3 = await prisma.productProduct.create({ data: { name: "Sin regla", sku: "PUT-NONE", type: "goods", uomId: uom.id } });
  const rule = (name: string, productId: string | null, categoryId: string | null, destinationLocationId = shelf1.id) => ({ ...defaults("storagerule"), name, companyId: a.id, warehouseId: warehouse.id, productId, categoryId, destinationLocationId });
  const parentRule = await save("storagerule", rule("Categoría raíz", null, category.id, shelf1.id));
  const categoryRule = await save("storagerule", rule("Categoría cercana", null, child.id, shelf2.id));
  const productRule = await save("storagerule", { ...rule("Cable específico", p1.id, null, shelf1.id), name: "" });
  assert.equal(productRule.name, "Almacén acomodo · Cable → Eléctricos");
  assert.equal(categoryRule.name, "Almacén acomodo · Eléctricos PUT → General");
  const naming = await withActor(admin, () => modelService("inventory.storagerule").react(prisma, admin, { field: "destinationLocationId", values: { warehouseId: warehouse.id, productId: p1.id, categoryId: null, destinationLocationId: shelf2.id } }));
  assert.ok(naming.ok, JSON.stringify(naming)); assert.equal(naming.patch.name, "Almacén acomodo · Cable → General");
  assert.equal((await saveResult("storagerule", rule("Duplicada", p1.id, null))).ok, false);
  assert.equal((await saveResult("storagerule", { ...rule("Ambigua", p2.id, child.id) })).ok, false);
  assert.equal((await saveResult("storagerule", rule("Agrupación prohibida", p2.id, null, group.id))).ok, false);
  assert.equal((await saveResult("storagerule", rule("Recepción no es final", p2.id, null, receiving.id))).ok, false);
  assert.equal((await saveResult("storagerule", rule("Otro almacén", p2.id, null, la.internal.id))).ok, false);
  assert.equal((await saveResult("storagerule", rule("Otro participante", p2.id, null, lb.internal.id))).ok, false);
  assert.equal((await saveResult("storagerule", rule("Auxiliar no configura", p2.id, null), auxiliary)).ok, false);
  const buyType = await prisma.inventoryOperationtype.create({ data: { name: "Comprar PUT", code: "PUT-BUY", type: "receipt", companyId: a.id, warehouseId: warehouse.id, sourceLocationId: la.supplier.id } });
  const moveType = await prisma.inventoryOperationtype.create({ data: { name: "Mover PUT", code: "PUT-MOVE", type: "transfer", companyId: a.id, warehouseId: warehouse.id } });
  const row = defaults("operationline"); delete row.operationId;
  async function purchase(products = [p1, p2, p3], amount = "10") {
    let doc = await save("operation", { ...defaults("operation"), operationTypeId: buyType.id, type: "receipt", companyId: a.id, warehouseId: warehouse.id, backorderPolicy: "never", sourceLocationId: la.supplier.id, scheduledDate: "2026-12-13T18:00:00Z", lineIds: products.map(p => ({ ...row, productId: p.id, uomId: uom.id, plannedQuantity: amount, inputUnitCost: "2" })) });
    doc = await act(doc, "programar");
    doc = await save("operation", { ...doc, lineIds: doc.lineIds.map(line => ({ ...line, doneQuantity: line.plannedQuantity })) });
    return act(doc, "confirmar");
  }
  const receipt = await load((await purchase()).id);
  const costBefore = await prisma.inventoryValuation.findMany({ where: { productId: { in: [p1.id, p2.id, p3.id] } }, orderBy: { productId: "asc" }, select: { productId: true, quantity: true, value: true, averageCost: true } });
  const status = await withActor(auxiliary, () => modelService("inventory.operation").react(prisma, auxiliary, { id: receipt.id, revision: receipt.revision, field: "state", values: Object.fromEntries(["state", "type", "companyId", "warehouseId", "destinationLocationId", "putawayOfId"].map(key => [key, receipt[key]])) }));
  assert.ok(status.ok, JSON.stringify(status));
  assert.match(String(status.preview.putawayStatus), /Sin regla/);
  assert.match(String(status.preview.putawayStatus), /Eléctricos/);
  assert.equal((await result(receipt, "enviarAUbicacion", reader)).ok, false);
  await act(receipt, "enviarAUbicacion");
  const documents = await prisma.inventoryOperation.findMany({ where: { putawayOfId: receipt.id }, include: { inventoryOperationlineOperationIdRecords: true } });
  assert.equal(documents.length, 1);
  assert.equal(documents[0].inventoryOperationlineOperationIdRecords.length, 2);
  assert.ok(documents[0].inventoryOperationlineOperationIdRecords.some(line => line.storageRuleSnapshot?.includes(`${productRule.name} · Producto → Eléctricos`)));
  const movements = await prisma.inventoryMovement.findMany({ where: { operationId: documents[0].id } });
  assert.deepEqual(new Set(movements.map(m => m.destinationLocationId)), new Set([shelf1.id, shelf2.id]));
  assert.equal(await prisma.inventoryStock.count({ where: { locationId: receiving.id, productId: p3.id, quantity: 10 } }), 1);
  assert.deepEqual(await prisma.inventoryValuation.findMany({ where: { productId: { in: [p1.id, p2.id, p3.id] } }, orderBy: { productId: "asc" }, select: { productId: true, quantity: true, value: true, averageCost: true } }), costBefore);
  assert.equal((await result(await load(receipt.id), "enviarAUbicacion")).ok, false); // only the unmatched product remains
  const fallbackRule = await save("storagerule", rule("Ahora tiene regla", p3.id, null, shelf2.id));
  await act(await load(receipt.id), "enviarAUbicacion");
  assert.equal((await result(await load(receipt.id), "enviarAUbicacion")).ok, false);
  assert.equal(await prisma.inventoryOperation.count({ where: { putawayOfId: receipt.id } }), 2);
  // Ordinary manual review consumes the first receipt FIFO; it cannot later be sent twice.
  const old = await purchase([p1], "5"), newer = await purchase([p1], "5");
  let manual = await save("operation", { ...defaults("operation"), operationTypeId: moveType.id, type: "transfer", companyId: a.id, warehouseId: warehouse.id, backorderPolicy: "ask", sourceLocationId: receiving.id, destinationLocationId: shelf2.id, scheduledDate: "2026-12-13T18:00:00Z", lineIds: [{ ...row, productId: p1.id, uomId: uom.id, plannedQuantity: "3" }] });
  manual = await act(manual, "programar"); manual = await save("operation", { ...manual, lineIds: manual.lineIds.map(line => ({ ...line, doneQuantity: "3" })) }); await act(manual, "confirmar");
  // Simulate pre-feature departures: attribution can be reconstructed without touching historical movements.
  const oldInput = await prisma.inventoryMovement.findFirstOrThrow({ where: { operationId: old.id } });
  await prisma.inventoryReceivingallocation.deleteMany({ where: { receiptMovementId: oldInput.id } });
  await act(await load(newer.id), "enviarAUbicacion");
  await act(await load(old.id), "enviarAUbicacion");
  const oldOut = await prisma.inventoryMovement.findMany({ where: { operation: { putawayOfId: old.id } } }); assert.equal(oldOut[0].quantity.toFixed(), "2");
  assert.equal(await prisma.inventoryStock.count({ where: { locationId: receiving.id, productId: p1.id, quantity: 0 } }), 1);
  // Inactive specific rules fall back to the nearest active category.
  await save("storagerule", { ...productRule, active: false });
  await save("storagerule", { ...categoryRule, active: false });
  const fallback = await purchase([p1], "1"); await act(fallback, "enviarAUbicacion");
  assert.equal(await prisma.inventoryMovement.count({ where: { operation: { putawayOfId: fallback.id }, destinationLocationId: shelf1.id } }), 1);
  // Duplicate inactive rules are still prohibited.
  assert.equal((await saveResult("storagerule", rule("Duplicada inactiva", p1.id, null))).ok, false);
  // Invalid active destination blocks instead of silently using the parent or Receiving.
  const invalid = await purchase([p3], "1");
  await save("location", { ...shelf2, active: false });
  assert.equal((await result(invalid, "enviarAUbicacion")).ok, false);
  assert.equal(await prisma.inventoryOperation.count({ where: { putawayOfId: invalid.id } }), 0);
  const inactiveShelf = await withActor(admin, () => modelService("inventory.location").read(prisma, admin, shelf2.id)); assert.ok(inactiveShelf.ok);
  await save("location", { ...inactiveShelf.values, active: true });
  const concurrent = await load(invalid.id);
  const race = await Promise.all([result(concurrent, "enviarAUbicacion"), result(concurrent, "enviarAUbicacion")]);
  assert.equal(race.filter(row => row.ok).length, 1, JSON.stringify(race));
  assert.equal(await prisma.inventoryOperation.count({ where: { putawayOfId: concurrent.id } }), 1);
  // A generated multi-destination document cannot be forged or edited through CRUD.
  const generated = await load(documents[0].id);
  assert.equal((await saveResult("operation", { ...generated, reference: "forged" })).ok, false);
  assert.equal((await saveResult("operation", { ...defaults("operation"), putawayOfId: receipt.id, operationTypeId: moveType.id })).ok, false);
  const atB: ModelActor = { ...auxiliary, company: { id: b.id, parentId: root.id, name: "B" } };
  assert.equal((await result(await load(invalid.id), "enviarAUbicacion", atB)).ok, false);
  // Field restrictions must deny before any hidden quantities or rule destinations can be applied.
  const restricted = await purchase([p3], "2");
  await setFieldRestrictions(prisma, admin, "inventory.auxiliar", [{ model: "inventory.storagerule", field: "destinationLocationId", policy: { noRead: true, noWrite: true, invisible: false, readOnly: false } }]);
  assert.equal((await result(restricted, "enviarAUbicacion")).ok, false);
  await setFieldRestrictions(prisma, admin, "inventory.auxiliar", [{ model: "inventory.storagerule", field: "destinationLocationId", policy: { noRead: false, noWrite: false, invisible: false, readOnly: false } }]);
  await act(await load(restricted.id), "enviarAUbicacion");
  const rollback = await purchase([p3], "2");
  const snapshot = async () => ({ stock: await prisma.inventoryStock.findMany({ where: { productId: p3.id }, orderBy: { id: "asc" } }), cost: await prisma.inventoryValuation.findMany({ where: { productId: p3.id } }), movements: await prisma.inventoryMovement.count({ where: { productId: p3.id } }), allocations: await prisma.inventoryReceivingallocation.count() });
  const beforeFailure = await snapshot();
  await f.database.query("CREATE FUNCTION fail_storage_movement() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Intentional storage rollback'; END $$; CREATE TRIGGER fail_storage_movement BEFORE INSERT ON inventory_movement FOR EACH ROW EXECUTE FUNCTION fail_storage_movement()");
  assert.equal((await result(rollback, "enviarAUbicacion")).ok, false);
  await f.database.query("DROP TRIGGER fail_storage_movement ON inventory_movement; DROP FUNCTION fail_storage_movement()");
  assert.deepEqual(await snapshot(), beforeFailure);
  assert.equal(await prisma.inventoryOperation.count({ where: { putawayOfId: rollback.id } }), 0);
  await act(await load(rollback.id), "enviarAUbicacion");
  const receiptMovement = await prisma.inventoryMovement.findFirstOrThrow({ where: { operationId: rollback.id } });
  const outgoingMovement = await prisma.inventoryMovement.findFirstOrThrow({ where: { operation: { putawayOfId: rollback.id } } });
  await assert.rejects(prisma.inventoryReceivingallocation.create({ data: { companyId: a.id, receiptMovementId: receiptMovement.id, outgoingMovementId: outgoingMovement.id, quantity: "100" } }));
  assert.ok(parentRule.id && fallbackRule.id);
  console.log("✓ Storage rules: product/category priority, inactive fallback, unmatched Receiving, one document/multiple destinations, repeated and concurrent clicks, historical/manual departures, exact unchanged AVCO, invalid destinations, immutable trace and permissions.");
}
