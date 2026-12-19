import assert from "node:assert/strict";
import type { PrismaClient } from "../src/generated/prisma/client";
import type { ModelActor } from "../src/lib/orm/context";
type Fixture = { prisma: PrismaClient; admin: ModelActor; auxiliary: ModelActor; reader: ModelActor; a: { id: string }; b: { id: string }; root: { id: string }; uom: { id: string }; la: { warehouse: { id: string }; internal: { id: string } }; lb: { warehouse: { id: string } } };
export async function verifyReplenishment(f: Fixture) {
  const { prisma, admin, auxiliary, reader, a, b, root, uom, la, lb } = f;
  const { modelService, withActor, getModuleModel } = await import("../src/lib/modules/registry");
  const { setFieldRestrictions } = await import("../src/lib/access/admin");
  const { replenishmentForRule } = await import("../src/modules/inventory/lib/replenishment");
  const service = modelService("inventory.replenishmentrule");
  const product = await prisma.productProduct.create({ data: { name: "Producto reabastecimiento", sku: "REP-01", type: "goods", uomId: uom.id } });
  const defaults = getModuleModel("inventory.replenishmentrule")!.entry.contract.createDefaults();
  const values = { ...defaults, companyId: a.id, warehouseId: la.warehouse.id, productId: product.id, minimumQuantity: "10", maximumQuantity: "30", supplyMethod: "purchase", sourceWarehouseId: null, active: true };
  const save = (input: Record<string, unknown>, actor = admin) => withActor(actor, () => service.save(prisma, actor, input));
  const read = async (id: string, actor = auxiliary) => {
    const record = await withActor(actor, () => service.read(prisma, actor, id));
    if (!record.ok) return record;
    try {
      const data = await withActor(actor, () => prisma.$transaction(tx => replenishmentForRule(tx, actor, id), { isolationLevel: "RepeatableRead" }));
      return { ...record, values: { ...record.values, ...data } };
    } catch { return { ok: false as const, error: "No disponible" }; }
  };
  assert.equal((await save(values, auxiliary)).ok, false);
  assert.equal((await save(values, reader)).ok, false);
  assert.equal((await save({ ...values, maximumQuantity: "10" })).ok, false);
  assert.equal((await save({ ...values, minimumQuantity: "0.5" })).ok, false);
  assert.equal((await save({ ...values, supplyMethod: "transfer", sourceWarehouseId: la.warehouse.id })).ok, false);
  assert.equal((await save({ ...values, supplyMethod: "transfer", sourceWarehouseId: lb.warehouse.id })).ok, false);
  await prisma.user.update({ where: { id: admin.id }, data: { isAdmin: false } });
  const created = await save(values); assert.ok(created.ok, JSON.stringify(created)); const id = String(created.values.id);
  await prisma.user.update({ where: { id: admin.id }, data: { isAdmin: true } });
  assert.equal((await save(values)).ok, false);
  const report = await withActor(auxiliary, () => service.list(prisma, auxiliary, { query: "", page: 1, pageSize: 10, sort: "id", direction: "asc", filters: [] }, { domain: d => d.eq("id", id) }));
  assert.ok(report.ok, JSON.stringify(report)); assert.equal(report.data.rows[0].suggestedQuantity, "30.000000");
  let result = await read(id); assert.ok(result.ok, JSON.stringify(result)); assert.equal(result.values.suggestedQuantity, "30.000000");
  assert.equal((await read(id, reader)).ok, false);
  const atB = { ...admin, company: { id: b.id, name: "B", parentId: root.id } };
  assert.equal((await read(id, atB)).ok, false);
  const receiving = await prisma.inventoryLocation.findFirst({ where: { companyId: a.id, warehouseId: la.warehouse.id, type: "receiving" } }) ?? await prisma.inventoryLocation.create({ data: { name: "Recepción REP", companyId: a.id, warehouseId: la.warehouse.id, type: "receiving" } });
  const quarantine = await prisma.inventoryLocation.findFirst({ where: { companyId: a.id, warehouseId: la.warehouse.id, type: "quarantine" } }) ?? await prisma.inventoryLocation.create({ data: { name: "Cuarentena REP", companyId: a.id, warehouseId: la.warehouse.id, type: "quarantine" } });
  for (const [locationId, amount] of [[la.internal.id, "8"], [receiving.id, "5"], [quarantine.id, "100"]]) await prisma.inventoryStock.create({ data: { companyId: a.id, productId: product.id, locationId, quantity: amount, forecast: amount } });
  result = await read(id); assert.ok(result.ok, JSON.stringify(result)); assert.equal(result.values.availableQuantity, "8.000000"); assert.equal(result.values.receivingQuantity, "5.000000"); assert.equal(result.values.suggestedQuantity, "22.000000");
  const transfer = await prisma.inventoryBranchtransfer.create({ data: { name: "REP-TRF", state: "transit", companyId: b.id, destinationCompanyId: a.id, matrixId: root.id, operationTypeKey: "fixture", sourceLocationKey: "fixture", destinationWarehouseKey: la.warehouse.id, scheduledDate: new Date("2026-12-14T10:00:00Z"), arrivalDate: new Date("2026-12-14T12:00:00Z") } });
  const line = await prisma.inventoryBranchtransferline.create({ data: { transferId: transfer.id, productId: product.id, uomId: uom.id, plannedQuantity: "12", sentQuantity: "12", incomingQuantity: "12", transitQuantity: "12" } });
  result = await read(id); assert.ok(result.ok, JSON.stringify(result)); assert.equal(result.values.incomingQuantity, "12.000000"); assert.equal(result.values.consideredQuantity, "20.000000"); assert.equal(result.values.suggestedQuantity, "0.000000");
  // Unsent planned transfers and received/rejected/lost amounts must not cover stock.
  await prisma.inventoryBranchtransfer.update({ where: { id: transfer.id }, data: { state: "scheduled" } });
  result = await read(id); assert.ok(result.ok); assert.equal(result.values.incomingQuantity, "0.000000");
  await prisma.inventoryBranchtransfer.update({ where: { id: transfer.id }, data: { state: "transit" } });
  await prisma.inventoryBranchtransferline.update({ where: { id: line.id }, data: { incomingQuantity: "2", receivedQuantity: "6", rejectedQuantity: "3", lostQuantity: "1", transitQuantity: "5", returnQuantity: "3" } });
  result = await read(id); assert.ok(result.ok); assert.equal(result.values.consideredQuantity, "10.000000"); assert.equal(result.values.suggestedQuantity, "20.000000");
  await setFieldRestrictions(prisma, admin, "inventory.auxiliar", [{ model: "inventory.stock", field: "quantity", policy: { noRead: true, noWrite: true, invisible: false, readOnly: false } }]);
  assert.equal((await read(id)).ok, false);
  await setFieldRestrictions(prisma, admin, "inventory.auxiliar", [{ model: "inventory.stock", field: "quantity", policy: { noRead: false, noWrite: false, invisible: false, readOnly: false } }]);
  await setFieldRestrictions(prisma, admin, "inventory.auxiliar", [{ model: "inventory.branchtransferline", field: "incomingQuantity", policy: { noRead: true, noWrite: true, invisible: false, readOnly: false } }]);
  assert.equal((await read(id)).ok, false);
  await setFieldRestrictions(prisma, admin, "inventory.auxiliar", [{ model: "inventory.branchtransferline", field: "incomingQuantity", policy: { noRead: false, noWrite: false, invisible: false, readOnly: false } }]);
  const other = await prisma.productProduct.create({ data: { name: "Regla concurrente", sku: "REP-RACE", type: "goods", uomId: uom.id } });
  const race = await Promise.all([save({ ...values, productId: other.id }), save({ ...values, productId: other.id })]);
  assert.equal(race.filter(item => item.ok).length, 1);
  result = await read(id, admin); assert.ok(result.ok);
  const inactive = await save({ ...values, id, revision: result.values.revision, active: false }); assert.ok(inactive.ok, JSON.stringify(inactive));
  assert.equal((await save(values)).ok, false); // Includes inactive duplicates.
  result = await read(id); assert.ok(result.ok); assert.equal(result.values.suggestionStatus, "Inactiva");
  await assert.rejects(prisma.inventoryReplenishmentrule.create({ data: { companyId: a.id, warehouseId: lb.warehouse.id, productId: product.id, minimumQuantity: "0", maximumQuantity: "2" } }));
  await assert.rejects(prisma.inventoryReplenishmentrule.update({ where: { id }, data: { minimumQuantity: "30", maximumQuantity: "10" } }));
  console.log("✓ Reabastecimiento: mínimo inclusivo, exclusiones, tránsito enviado, parciales/incidencias, límites UdM, duplicados inactivos, permisos, NoRead y aislamiento incluido superusuario.");
}
