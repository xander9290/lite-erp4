import assert from "node:assert/strict";
import type { Client } from "pg";
import type { PrismaClient } from "../src/generated/prisma/client";
import type { ModelActor } from "../src/lib/orm/context";

type Place = { warehouse: { id: string; companyId: string }; internal: { id: string }; supplier: { id: string } };
type Fixture = { connectionString: string; sql: string; schema: string; database: Client; prisma: PrismaClient; admin: ModelActor; auxiliary: ModelActor; reader: ModelActor; a: { id: string }; b: { id: string }; root: { id: string }; uom: { id: string }; la: Place; lb: Place };
type Doc = Record<string, unknown> & { id: string; revision: string; lineIds: Record<string, unknown>[] };

export async function verifyLocationHierarchy(f: Fixture) {
  const { prisma, admin, auxiliary, reader, a, b, root, uom, la } = f;
  assert.match(f.schema, /^inventory_flow_test_[0-9a-f]{16}$/);
  const { rehearseLocationHierarchyMigration } = await import("./inventory-location-hierarchy-migration"); await rehearseLocationHierarchyMigration(f.connectionString, f.sql);
  const { modelService, getModuleModel, withActor } = await import("../src/lib/modules/registry");
  const { stockHierarchyPage } = await import("../src/modules/inventory/lib/stock-hierarchy");
  const { setFieldRestrictions } = await import("../src/lib/access/admin");
  const defaults = (key: string): Record<string, unknown> => ({ ...getModuleModel(`inventory.${key}`)!.entry.contract.createDefaults() });
  const saveResult = (model: string, values: Record<string, unknown>, who = admin) => withActor(who, () => modelService(`inventory.${model}`).save(prisma, who, values));
  async function save(model: string, values: Record<string, unknown>, who = admin) { const result = await saveResult(model, values, who); assert.ok(result.ok, JSON.stringify(result)); return result.values as Doc; }
  async function load(model: string, id: string, who = admin) { const result = await withActor(who, () => modelService(`inventory.${model}`).read(prisma, who, id)); assert.ok(result.ok, JSON.stringify(result)); return result.values as Doc; }
  async function act(doc: Doc, action: string, who = auxiliary) { const result = await withActor(who, () => modelService("inventory.operation").action(prisma, who, { id: doc.id, revision: doc.revision, action })); assert.ok(result.ok, JSON.stringify(result)); return result.values as Doc; }
  const warehouse = await save("warehouse", { ...defaults("warehouse"), name: "Almacén jerárquico", code: "HIER-A", companyId: a.id });
  const location = (name: string, type: string, parentId: string | null = null, warehouseId = warehouse.id, companyId = a.id) => ({ ...defaults("location"), name, type, parentId, warehouseId, companyId });
  let store = await save("location", location("Existencias", "grouping"));
  let corridor = await save("location", location("Pasillo A", "grouping", store.id));
  let shelf1 = await save("location", location("Estante A1", "internal", corridor.id));
  const shelf2 = await save("location", location("Estante A2", "internal", corridor.id));
  const receiving = await save("location", location("Recepción", "receiving"));
  const rootLeaf = await prisma.inventoryLocation.findFirstOrThrow({ where: { warehouseId: warehouse.id, type: "internal", parentId: null } });
  assert.equal(rootLeaf.type, "internal");
  const labels = await withActor(auxiliary, () => prisma.$transaction(tx => modelService("inventory.location").lookupInTransaction(tx, auxiliary, { id: shelf1.id, query: "", page: 1, pageSize: 1 })));
  assert.equal(labels.items[0].label, "Existencias / Pasillo A / Estante A1");
  assert.equal((await saveResult("location", { ...store, parentId: corridor.id })).ok, false);
  assert.equal((await saveResult("location", { ...store, parentId: store.id })).ok, false);
  assert.equal((await saveResult("location", location("Hija de operativa", "internal", shelf1.id))).ok, false);
  const depth3 = await save("location", location("Agrupación nivel 3", "grouping", corridor.id));
  const depth4 = await save("location", location("Ubicación nivel 4", "internal", depth3.id));
  assert.equal((await saveResult("location", location("Nivel 5", "internal", depth4.id))).ok, false);
  const otherRoot = await save("location", location("Otra raíz", "grouping"));
  assert.equal((await saveResult("location", { ...store, parentId: otherRoot.id })).ok, false); // would move depth4 below the fourth level
  assert.equal((await saveResult("location", { ...corridor, type: "internal" })).ok, false);
  assert.equal((await modelService("inventory.location").remove(prisma, admin, { id: store.id, revision: store.revision })).ok, false);
  const otherWarehouse = await save("warehouse", { ...defaults("warehouse"), name: "Otro almacén", code: "HIER-2", companyId: a.id });
  const otherGroup = await save("location", location("Grupo ajeno al almacén", "grouping", null, otherWarehouse.id));
  assert.equal((await saveResult("location", { ...shelf1, parentId: otherGroup.id })).ok, false);
  assert.equal((await saveResult("location", { ...store, warehouseId: otherWarehouse.id })).ok, false);
  const atB: ModelActor = { ...admin, company: { id: b.id, name: "B", parentId: root.id } };
  const branchWarehouse = await save("warehouse", { ...defaults("warehouse"), name: "Sucursal B", code: "HIER-B", companyId: b.id }, atB);
  const branchGroup = await save("location", location("Grupo sucursal B", "grouping", null, branchWarehouse.id, b.id), atB);
  assert.equal((await saveResult("location", { ...shelf1, parentId: branchGroup.id })).ok, false);

  const product = await prisma.productProduct.create({ data: { name: "Tornillo M8", sku: "HIER-M8", type: "goods", uomId: uom.id } });
  const row = defaults("operationline"); delete row.operationId;
  const purchaseType = await prisma.inventoryOperationtype.create({ data: { name: "Comprar jerarquía", code: "HIER-BUY", type: "receipt", companyId: a.id, warehouseId: warehouse.id, sourceLocationId: la.supplier.id, destinationLocationId: rootLeaf.id } });
  const transferType = await prisma.inventoryOperationtype.create({ data: { name: "Acomodar jerarquía", code: "HIER-MOVE", type: "transfer", companyId: a.id, warehouseId: warehouse.id } });
  const op = (type: string, typeId: string, source: string, destination: string | null, qty: string) => ({ ...defaults("operation"), operationTypeId: typeId, type, companyId: a.id, warehouseId: warehouse.id, backorderPolicy: "ask", sourceLocationId: source, destinationLocationId: destination, scheduledDate: "2026-12-12T18:00:00.000Z", lineIds: [{ ...row, productId: product.id, uomId: uom.id, plannedQuantity: qty, inputUnitCost: type === "receipt" ? "2" : null }] });
  async function execute(values: Record<string, unknown>) { let doc = await act(await save("operation", values), "programar"); doc = await save("operation", { ...doc, lineIds: doc.lineIds.map(item => ({ ...item, doneQuantity: item.plannedQuantity })) }); return act(doc, "confirmar"); }
  await execute(op("receipt", purchaseType.id, la.supplier.id, rootLeaf.id, "65"));
  await execute(op("transfer", transferType.id, receiving.id, shelf1.id, "30"));
  await execute(op("transfer", transferType.id, receiving.id, shelf2.id, "20"));
  const quarantineType = await prisma.inventoryOperationtype.create({ data: { name: "Revisión observada", code: "HIER-Q", type: "quarantine", companyId: a.id, warehouseId: warehouse.id, sourceLocationId: receiving.id } });
  const damaged = await save("operation", { ...op("quarantine", quarantineType.id, receiving.id, null, "5"), quarantineReason: "Mercancía observada al revisar" });
  await act(damaged, "confirmarCuarentena");
  const query = (extra: Record<string, unknown> = {}, who = reader) => withActor(who, () => prisma.$transaction(tx => stockHierarchyPage(tx, who, { warehouseId: warehouse.id, ...extra }), { isolationLevel: "RepeatableRead" }));
  let whole = await query(); assert.equal(whole.total, 1); assert.deepEqual([whole.rows[0].quantity, whole.rows[0].availableQuantity, whole.rows[0].receivingQuantity, whole.rows[0].quarantineQuantity], ["65.000000", "50.000000", "10.000000", "5.000000"]);
  let summary = await query({ locationId: store.id }); assert.equal(summary.rows[0].quantity, "50.000000"); assert.equal(summary.rows[0].availableQuantity, "50.000000");
  assert.equal((await query({ locationId: corridor.id })).rows[0].quantity, "50.000000");
  assert.equal((await query({ locationId: shelf1.id })).rows[0].quantity, "30.000000");
  const detail = await query({ locationId: store.id, mode: "detail" }); assert.equal(detail.total, 2); assert.equal(detail.rows.length, 2); assert.ok(detail.rows.every(item => item.location?.startsWith("Existencias / Pasillo A / Estante")));
  assert.equal((await query({ query: "HIER-M8" })).total, 1); assert.equal((await query({ query: "no-such-sku" })).total, 0);
  assert.equal((await query({ query: "%" })).total, 0);
  const snapshot = async () => ({ stock: await prisma.inventoryStock.findMany({ where: { productId: product.id }, orderBy: { id: "asc" } }), cost: await prisma.inventoryValuation.findMany({ where: { productId: product.id } }), movements: await prisma.inventoryMovement.findMany({ where: { productId: product.id }, orderBy: { id: "asc" } }) });
  const before = await snapshot();
  const corridorB = await save("location", location("Pasillo B", "grouping", store.id));
  shelf1 = await save("location", { ...await load("location", shelf1.id), parentId: corridorB.id });
  assert.deepEqual(await snapshot(), before); // physical versions, values and old name snapshots do not change
  assert.equal((await query({ locationId: corridor.id })).rows[0].quantity, "20.000000");
  assert.equal((await query({ locationId: store.id })).rows[0].quantity, "50.000000");
  assert.equal((await query({ locationId: shelf1.id, mode: "detail" })).rows[0].location, "Existencias / Pasillo B / Estante A1");
  assert.equal((await saveResult("location", { ...shelf1, type: "grouping" })).ok, false);
  assert.equal((await saveResult("operation", op("transfer", transferType.id, shelf1.id, store.id, "1"))).ok, false);
  await assert.rejects(prisma.inventoryStock.create({ data: { productId: product.id, locationId: store.id, companyId: a.id } }));
  assert.equal(await prisma.inventoryStock.count({ where: { location: { type: "grouping" } } }), 0);
  // No cascade: old links to inactive parents remain valid and stock availability stays unchanged.
  corridor = await save("location", { ...await load("location", corridor.id), active: false });
  await save("location", { ...await load("location", shelf2.id), name: "Estante A2 revisado" });
  assert.equal((await saveResult("location", { ...shelf1, parentId: corridor.id })).ok, false);
  assert.equal((await query({ locationId: corridor.id })).rows[0].availableQuantity, "20.000000");
  // Concurrent opposite reparentings cannot commit a cycle.
  const ca = await save("location", location("Concurrente A", "grouping")), cb = await save("location", location("Concurrente B", "grouping"));
  const race = await Promise.all([saveResult("location", { ...ca, parentId: cb.id }), saveResult("location", { ...cb, parentId: ca.id })]); assert.equal(race.filter(result => result.ok).length, 1, JSON.stringify(race));
  await assert.rejects(query({ warehouseId: branchWarehouse.id })); await assert.rejects(query({ locationId: branchGroup.id }));
  await setFieldRestrictions(prisma, admin, "inventory.read", [{ model: "inventory.stock", field: "quantity", policy: { noRead: true, noWrite: true, invisible: false, readOnly: false } }]);
  await assert.rejects(query());
  await setFieldRestrictions(prisma, admin, "inventory.read", [{ model: "inventory.stock", field: "quantity", policy: { noRead: false, noWrite: false, invisible: false, readOnly: false } }]);
  await setFieldRestrictions(prisma, admin, "inventory.read", [{ model: "inventory.location", field: "parentId", policy: { noRead: true, noWrite: true, invisible: false, readOnly: false } }]);
  await assert.rejects(query({ locationId: store.id }));
  await setFieldRestrictions(prisma, admin, "inventory.read", [{ model: "inventory.location", field: "parentId", policy: { noRead: false, noWrite: false, invisible: false, readOnly: false } }]);
  const extra = await prisma.productProduct.createManyAndReturn({ data: Array.from({ length: 26 }, (_, index) => ({ name: `Paginación ${index}`, sku: `HIER-PAGE-${index}`, type: "goods" as const, uomId: uom.id })) });
  await prisma.inventoryStock.createMany({ data: extra.map(item => ({ productId: item.id, locationId: shelf2.id, companyId: a.id, quantity: "1", forecast: "1" })) });
  const page1 = await query({ locationId: store.id, pageSize: 25, page: 1 }), page2 = await query({ locationId: store.id, pageSize: 25, page: 2 });
  assert.equal(page1.total, 27); assert.equal(page1.rows.length, 25); assert.equal(page2.rows.length, 2);
  assert.equal(new Set([...page1.rows, ...page2.rows].map(item => item.id)).size, 27);
  whole = await query({ query: "HIER-M8" }); summary = await query({ locationId: store.id, query: "HIER-M8" }); assert.equal(whole.rows[0].quantity, "65.000000"); assert.equal(summary.rows[0].quantity, "50.000000");
  store = await load("location", store.id); assert.equal(store.type, "grouping");
  console.log("✓ Location hierarchy: four levels, same warehouse/branch, cycles and concurrent moves, inactive parents, full routes, grouping without stock, exact 65/50/10/5 summaries, drill-down, unchanged history/AVCO, search/pagination and permission isolation.");
}
