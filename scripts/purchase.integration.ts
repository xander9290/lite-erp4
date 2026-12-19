import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { parse } from "dotenv";
import { Client } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const variables = parse(await readFile(".env.local"));
const connectionString = process.env.DATABASE_URL ?? variables.DATABASE_URL;
assert.ok(connectionString);
const schema = `purchase_test_${randomBytes(8).toString("hex")}`;
const previousConnection = process.env.DATABASE_URL;
const url = new URL(connectionString);
url.searchParams.set("schema", schema);
process.env.DATABASE_URL = url.toString();
const database = new Client({ connectionString });
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }, { schema }) });
let shared: PrismaClient | undefined;
let created = false;
try {
  const diff = spawnSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "diff", "--config", "prisma7.config.ts", "--from-empty", "--to-schema", "prisma/models", "--script"], { encoding: "utf8", env: { ...process.env, DATABASE_URL: connectionString } });
  assert.equal(diff.status, 0, diff.stderr);
  const sql = diff.stdout.replace(/^CREATE SCHEMA IF NOT EXISTS "public";\s*/m, "");
  assert.doesNotMatch(sql, /\bCREATE SCHEMA\b|"public"\./i);
  await database.connect();
  await database.query(`CREATE SCHEMA "${schema}"`);
  created = true;
  await database.query(`SET search_path TO "${schema}"`);
  await database.query(sql);
  const { modelService, withActor, getModuleModel } = await import("../src/lib/modules/registry");
  const { quoteLine } = await import("../src/modules/purchase/lib/quote");
  shared = (await import("../src/lib/prisma")).prisma;
  const root = await prisma.companyCompany.create({ data: { name: "Matriz", code: "MAT" } });
  const other = await prisma.companyCompany.create({ data: { name: "Otra matriz", code: "OTR" } });
  const a = await prisma.companyCompany.create({ data: { name: "Sucursal A", code: "A", parentId: root.id } });
  const b = await prisma.companyCompany.create({ data: { name: "Sucursal B", code: "B", parentId: root.id } });
  const c = await prisma.companyCompany.create({ data: { name: "Sucursal C", code: "C", parentId: other.id } });
  const actor = async (login: string, group: string, isAdmin = false) => {
    const user = await prisma.user.create({ data: { login, name: login, password: "fixture-only", isAdmin } });
    await prisma.accessUserGroup.createMany({ data: [`purchase.${group}`, "product.read", "company.read", "directory.read", "inventory.read"].map(groupId => ({ userId: user.id, groupId })) });
    await prisma.companyCoreUser.create({ data: { recordId: user.id, companyCoreUserCompanyIdsLinkSourceRecords: { create: [a, b, c].map(branch => ({ targetId: branch.id })) } } });
    return { id: user.id, sessionVersion: 0, company: { id: a.id, name: a.name, parentId: root.id } };
  };
  const admin = await actor("buy_admin", "admin", true), auxiliary = await actor("buy_aux", "auxiliar"), reader = await actor("buy_read", "read");
  const at = (who: typeof admin, branch: typeof a) => ({ ...who, company: { id: branch.id, name: branch.name, parentId: branch.parentId! } });

  const unit = await prisma.productUom.create({ data: { name: "Pieza", code: "PZA" } });
  const dozen = await prisma.productUom.create({ data: { name: "Docena", code: "DOC" } });
  const vat = await prisma.productTax.create({ data: { name: "IVA 16 %", amount: "16" } });
  const screw = await prisma.productProduct.create({ data: { name: "Tornillo", sku: "TOR", uomId: unit.id } });
  await prisma.productProductPurchaseTaxIdsLink.create({ data: { sourceId: screw.id, targetId: vat.id } });
  const box = await prisma.productPackaging.create({ data: { productId: screw.id, name: "Caja", quantity: "12" } });
  const blocked = await prisma.productProduct.create({ data: { name: "No comprable", sku: "NOC", uomId: unit.id, canPurchase: false } });
  const credit = await prisma.directoryPaymentterm.create({ data: { name: "30 días", days: 30 } });
  const retired = await prisma.directoryPaymentterm.create({ data: { name: "90 días", days: 90, active: false } });
  const supplier = await prisma.directoryPartner.create({ data: { name: "Proveedor", partnerType: "company", isSupplier: true, supplierPaymentTermId: credit.id } });
  const customer = await prisma.directoryPartner.create({ data: { name: "Cliente", partnerType: "company", isCustomer: true } });
  const warehouse = await prisma.inventoryWarehouse.create({ data: { name: "Central", code: "CEN", companyId: a.id } });
  const foreign = await prisma.inventoryWarehouse.create({ data: { name: "Ajeno", code: "AJE", companyId: b.id } });

  const orders = modelService("purchase.order"), prices = modelService("purchase.supplierprice");
  const defaults = (name: string) => ({ ...getModuleModel(`purchase.${name}`)!.entry.contract.createDefaults() }) as Record<string, unknown>;
  type Saved = Record<string, unknown> & { id: string; revision: string; lineIds: Record<string, unknown>[] };
  const save = (who: typeof admin, values: Record<string, unknown>) => withActor(who, () => orders.save(prisma, who, values));
  const saved = async (who: typeof admin, values: Record<string, unknown>) => { const result = await save(who, values); assert.ok(result.ok, JSON.stringify(result)); return result.values as Saved; };
  const rejects = async (values: Record<string, unknown>, field: string) => { const result = await save(auxiliary, values); assert.ok(!result.ok && result.fieldErrors?.[field as never], JSON.stringify({ field, result })); };
  const act = (who: typeof admin, record: Saved, action: string, params?: object) => withActor(who, () => orders.action(prisma, who, { id: record.id, revision: record.revision, action, ...(params ? { params } : {}) }));
  const acted = async (who: typeof admin, record: Saved, action: string, params?: object) => { const result = await act(who, record, action, params); assert.ok(result.ok, JSON.stringify(result)); return result.values as Saved; };
  const line = (patch: object = {}) => { const row = defaults("orderline"); delete row.orderId; return { ...row, productId: screw.id, packagingId: box.id, uomId: unit.id, quantity: "10", unitPrice: "120", ...patch }; };
  const draft = (patch: object = {}) => ({ ...defaults("order"), supplierId: supplier.id, companyId: a.id, warehouseId: warehouse.id, paymentTermId: credit.id, expectedDate: "2026-12-30", lineIds: [line()], ...patch });

  // Prices: one per supplier, product and packaging inside a parent company; they only propose.
  const price = { ...defaults("supplierprice"), supplierId: supplier.id, productId: screw.id, packagingId: null, price: "9.5" };
  const listed = await withActor(auxiliary, () => prices.save(prisma, auxiliary, price));
  assert.ok(listed.ok, JSON.stringify(listed));
  assert.equal((await withActor(auxiliary, () => prices.save(prisma, auxiliary, price))).ok, false, "a missing packaging is also unique");
  const quote = (who: typeof admin, packagingId: string | null) => prisma.$transaction(tx => quoteLine(tx, who, { supplierId: supplier.id, productId: screw.id, packagingId }), { isolationLevel: "RepeatableRead" });
  assert.deepEqual([(await quote(auxiliary, null)).unitPrice, (await quote(auxiliary, box.id)).unitPrice], ["9.500000", "114.000000"]);
  assert.equal((await quote(at(auxiliary, b), null)).unitPrice, "9.500000", "branches of one parent share prices");
  assert.equal((await quote(at(admin, c), null)).unitPrice, null, "another parent company never sees them");
  await assert.rejects(quote(reader, null), "Consulta has no access to prices");

  // The server recalculates everything the browser may have altered.
  const order = await saved(auxiliary, draft({ total: "1", paymentTerms: "Contado", paymentDays: 1, lineIds: [line({ subtotal: "1", unitCost: "1", taxDetail: "[]", packagingQuantity: "999" })] }));
  assert.match(String(order.name), /^A\/CEN\/OC-000001$/);
  assert.deepEqual([order.subtotal, order.taxTotal, order.total], ["1200.00", "192.00", "1392.00"]);
  assert.deepEqual(["packagingName", "packagingQuantity", "baseQuantity", "unitCost"].map(field => order.lineIds[0][field]), ["Caja", "12.000000", "120.000000", "10.000000"]);

  assert.deepEqual([order.paymentTerms, order.paymentDays], ["30 días", 30], "name and days come from the catalogue");
  const reacted = await withActor(auxiliary, () => orders.react(prisma, auxiliary, { field: "supplierId", values: { supplierId: supplier.id } }));
  assert.ok(reacted.ok, JSON.stringify(reacted)); assert.equal(reacted.patch.paymentTermId, credit.id);
  await rejects(draft({ paymentTermId: retired.id }), "paymentTermId");
  await rejects(draft({ supplierId: customer.id }), "supplierId");
  await rejects(draft({ lineIds: [line({ productId: blocked.id, packagingId: null })] }), "lineIds.0.productId");
  await rejects(draft({ lineIds: [line({ quantity: "1.5" })] }), "lineIds.0.quantity");
  await rejects(draft({ lineIds: [line({ packagingId: null, quantity: "1.5" })] }), "lineIds.0.quantity");
  await rejects(draft({ lineIds: [line({ uomId: dozen.id })] }), "lineIds.0.productId");
  assert.equal((await save(auxiliary, draft({ warehouseId: foreign.id, companyId: b.id }))).ok, false, "only the active branch buys");
  assert.equal((await save(auxiliary, { ...order, state: "confirmed" })).ok, false, "state changes only through actions");
  assert.equal((await save(reader, draft())).ok, false);

  // Draft -> submitted -> confirmed. Auxiliar prepares, Administrador confirms.
  const empty = await saved(auxiliary, draft({ lineIds: [] }));
  assert.equal((await act(auxiliary, empty, "solicitar")).ok, false, "an order needs products");
  assert.equal((await act(auxiliary, order, "confirmar")).ok, false);
  const submitted = await acted(auxiliary, order, "solicitar");
  assert.equal((await save(auxiliary, { ...submitted, notes: "cambio" })).ok, false);
  assert.equal((await save(auxiliary, { ...submitted, lineIds: [{ ...submitted.lineIds[0], quantity: "11" }] })).ok, false);
  const returned = await acted(auxiliary, submitted, "volverABorrador");

  // Catalogue changes after the last save do not alter what is confirmed.
  await prisma.productTax.update({ where: { id: vat.id }, data: { amount: "8" } });
  await prisma.directoryPaymentterm.update({ where: { id: credit.id }, data: { name: "Crédito", days: 15 } });
  const confirmed = await acted(admin, returned, "confirmar");
  assert.deepEqual([confirmed.paymentTerms, confirmed.paymentDays], ["30 días", 30]);
  assert.deepEqual([confirmed.state, confirmed.total, confirmed.lineIds[0].taxDetail], ["confirmed", "1392.00", order.lineIds[0].taxDetail]);
  assert.ok(confirmed.confirmedAt);
  assert.equal(await prisma.inventoryMovement.count() + await prisma.inventoryStock.count(), 0, "an order never moves stock");
  assert.equal((await save(auxiliary, { ...confirmed, supplierId: customer.id })).ok, false);
  assert.equal((await save(auxiliary, { ...confirmed, lineIds: [] })).ok, false);
  const followed = await saved(auxiliary, { ...confirmed, expectedDate: "2027-01-05", supplierReference: "COT-9" });
  assert.deepEqual([followed.expectedDate, followed.total], ["2027-01-05", "1392.00"]);

  // Products keep their meaning while an order is in progress.
  const products = modelService("product.product"), productRead = await products.read(prisma, admin, screw.id);
  assert.ok(productRead.ok && productRead.values);
  const productValues = productRead.values as Record<string, unknown>;
  for (const [patch, field] of [[{ active: false }, "active"], [{ uomId: dozen.id, packagingIds: [] }, "uomId"]] as const) {
    const result = await products.save(prisma, admin, { ...productValues, ...patch });
    assert.ok(!result.ok && result.fieldErrors?.[field], JSON.stringify(result));
  }

  // Visibility: other branches see nothing; Consulta sees the order without prices.
  assert.equal((await orders.read(prisma, at(admin, b), followed.id)).ok, false);
  const readable = await orders.read(prisma, reader, followed.id);
  assert.ok(readable.ok && readable.values, JSON.stringify(readable));
  assert.ok(!JSON.stringify(readable.values).includes("1392.00") && !JSON.stringify(readable.values).includes("unitPrice"), "prices never reach Consulta");

  assert.equal((await act(auxiliary, followed, "cancelar", { reason: "x" })).ok, false);
  assert.equal((await act(auxiliary, followed, "cancelarConfirmada", { reason: "x" })).ok, false);
  const cancelled = await acted(admin, followed, "cancelarConfirmada", { reason: "Sin existencias" });
  assert.deepEqual([cancelled.state, cancelled.cancelReason], ["cancelled", "Sin existencias"]);
  assert.equal((await save(auxiliary, { ...cancelled, notes: "tarde" })).ok, false);
  const plain = await saved(auxiliary, draft({ applyTaxes: false, lineIds: [line({ packagingId: null, quantity: "3", unitPrice: "10", discount: "10" })] }));
  assert.deepEqual([plain.subtotal, plain.taxTotal, plain.total, plain.lineIds[0].unitCost], ["27.00", "0.00", "27.00", "9.000000"]);
  console.log("Compras: precios, órdenes, importes, autorización, permisos y guardas comprobados en un esquema temporal.");
} finally {
  await prisma.$disconnect();
  await shared?.$disconnect();
  if (created) {
    assert.match(schema, /^purchase_test_[a-f0-9]{16}$/);
    await database.query(`DROP SCHEMA "${schema}" CASCADE`);
  }
  await database.end();
  if (previousConnection === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = previousConnection;
}
