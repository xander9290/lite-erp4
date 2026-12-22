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
const schema = `sales_test_${randomBytes(8).toString("hex")}`;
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
  const { creditSummary, quoteLine, warehouseAvailability } = await import("../src/modules/sales/lib/quote");
  const { priceLists } = await import("../src/modules/sales/lib/prices"), { orderDefaults, productInfo } = await import("../src/modules/sales/lib/product-info");
  const { addDays, today } = await import("../src/modules/sales/lib/dates");
  shared = (await import("../src/lib/prisma")).prisma;
  const root = await prisma.companyCompany.create({ data: { name: "Matriz", code: "MAT" } });
  const other = await prisma.companyCompany.create({ data: { name: "Otra matriz", code: "OTR" } });
  const a = await prisma.companyCompany.create({ data: { name: "Sucursal A", code: "A", parentId: root.id } });
  const b = await prisma.companyCompany.create({ data: { name: "Sucursal B", code: "B", parentId: root.id } });
  const c = await prisma.companyCompany.create({ data: { name: "Sucursal C", code: "C", parentId: other.id } });
  const actor = async (login: string, group: string, isAdmin = false, groups = ["product.read", "company.read", "directory.read", "inventory.read"]) => {
    const user = await prisma.user.create({ data: { login, name: login, password: "fixture-only", isAdmin } });
    await prisma.accessUserGroup.createMany({ data: [`sales.${group}`, ...groups].map(groupId => ({ userId: user.id, groupId })) });
    await prisma.companyCoreUser.create({ data: { recordId: user.id, companyCoreUserCompanyIdsLinkSourceRecords: { create: [a, b, c].map(branch => ({ targetId: branch.id })) } } });
    return { id: user.id, sessionVersion: 0, company: { id: a.id, name: a.name, parentId: root.id } };
  };
  const admin = await actor("sell_admin", "admin", true), auxiliary = await actor("sell_aux", "auxiliar"), reader = await actor("sell_read", "read");
  const at = (who: typeof admin, branch: typeof a) => ({ ...who, company: { id: branch.id, name: branch.name, parentId: branch.parentId! } });

  const unit = await prisma.productUom.create({ data: { name: "Pieza", code: "PZA" } });
  const dozen = await prisma.productUom.create({ data: { name: "Docena", code: "DOC" } });
  const vat = await prisma.productTax.create({ data: { name: "IVA 16 %", amount: "16" } });
  const screw = await prisma.productProduct.create({ data: { name: "Tornillo", sku: "TOR", uomId: unit.id } });
  await prisma.productProductSaleTaxIdsLink.create({ data: { sourceId: screw.id, targetId: vat.id } });
  const box = await prisma.productPackaging.create({ data: { productId: screw.id, name: "Caja", quantity: "12" } });
  const blocked = await prisma.productProduct.create({ data: { name: "No vendible", sku: "NOV", uomId: unit.id, canSell: false } });
  const freight = await prisma.productProduct.create({ data: { name: "Flete", sku: "FLE", uomId: unit.id, type: "service" } });
  const month = await prisma.directoryPaymentterm.create({ data: { name: "Crédito a 30 días", days: 30 } });
  const customer = await prisma.directoryPartner.create({ data: { name: "Cliente", partnerType: "company", isCustomer: true, customerPaymentTermId: month.id, customerCreditLimit: "3000", customerDiscount: "10", saleUserId: admin.id } });
  const walkIn = await prisma.directoryPartner.create({ data: { name: "Mostrador", partnerType: "company", isCustomer: true } });
  const supplier = await prisma.directoryPartner.create({ data: { name: "Proveedor", partnerType: "company", isSupplier: true } });
  const warehouse = await prisma.inventoryWarehouse.create({ data: { name: "Central", code: "CEN", companyId: a.id } });
  const north = await prisma.inventoryWarehouse.create({ data: { name: "Norte", code: "NOR", companyId: b.id } });
  const deliveryType = (place: typeof warehouse) => prisma.inventoryOperationtype.create({ data: { name: "Entregas", code: "ENT", type: "delivery", warehouseId: place.id, companyId: place.companyId } });
  await deliveryType(warehouse); await deliveryType(north);
  const closed = await prisma.inventoryWarehouse.create({ data: { name: "Sin entregas", code: "SIN", companyId: a.id } });

  const orders = modelService("sales.order"), prices = modelService("sales.saleprice");
  const defaults = (name: string) => ({ ...getModuleModel(`sales.${name}`)!.entry.contract.createDefaults() }) as Record<string, unknown>;
  type Saved = Record<string, unknown> & { id: string; revision: string; lineIds: Record<string, unknown>[] };
  const save = (who: typeof admin, values: Record<string, unknown>) => withActor(who, () => orders.save(prisma, who, values));
  const saved = async (who: typeof admin, values: Record<string, unknown>) => { const result = await save(who, values); assert.ok(result.ok, JSON.stringify(result)); return result.values as Saved; };
  const rejects = async (values: Record<string, unknown>, field: string) => { const result = await save(auxiliary, values); assert.ok(!result.ok && result.fieldErrors?.[field as never], JSON.stringify({ field, result })); };
  const act = (who: typeof admin, record: Saved, action: string, params?: object) => withActor(who, () => orders.action(prisma, who, { id: record.id, revision: record.revision, action, ...(params ? { params } : {}) }));
  const acted = async (who: typeof admin, record: Saved, action: string, params?: object) => { const result = await act(who, record, action, params); assert.ok(result.ok, JSON.stringify(result)); return result.values as Saved; };
  const line = (patch: object = {}) => { const row = defaults("orderline"); delete row.orderId; return { ...row, productId: screw.id, packagingId: null, uomId: unit.id, quantity: "10", unitPrice: "100", ...patch }; };
  const draft = (patch: object = {}) => ({ ...defaults("order"), customerId: customer.id, companyId: a.id, warehouseId: warehouse.id, paymentMode: "credit", lineIds: [line()], ...patch });

  // Prices: named, one default per product and packaging inside a parent company; only Administrador changes them.
  const price = { ...defaults("saleprice"), productId: screw.id, packagingId: null, price: "100" };
  const listPrice = (who: typeof admin, patch: object = {}) => withActor(who, () => prices.save(prisma, who, { ...price, ...patch })).catch(() => ({ ok: false as const }));
  assert.equal((await listPrice(auxiliary)).ok, false, "Auxiliar only consults prices");
  assert.equal((await listPrice(admin)).ok, true);
  assert.equal((await listPrice(admin)).ok, false, "a name is unique, also without packaging");
  assert.equal((await listPrice(admin, { name: " público " })).ok, false, "case and spaces do not make another name");
  assert.equal((await listPrice(admin, { name: "Mayoreo", price: "90" })).ok, true);
  const stored = () => prisma.salesSaleprice.findMany({ where: { productId: screw.id, packagingId: null, isDefault: true }, select: { name: true } });
  assert.deepEqual(await stored(), [{ name: "Público" }], "the first price is the default");
  assert.equal((await listPrice(admin, { productId: blocked.id })).ok, false);
  const read = <T,>(run: (tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0]) => Promise<T>) => prisma.$transaction(run, { isolationLevel: "RepeatableRead" });
  const quote = (who: typeof admin, packagingId: string | null, customerId: string | null = customer.id) => read(tx => quoteLine(tx, who, { customerId, productId: screw.id, packagingId }));
  const single = await quote(auxiliary, null), boxed = await quote(auxiliary, box.id);
  assert.deepEqual([single.unitPrice, single.discount, boxed.unitPrice, boxed.packagingQuantity], ["100.000000", "10.00", "1200.000000", "12.000000"]);
  assert.equal((await quote(auxiliary, null, null)).discount, "0.00");
  assert.equal((await quote(at(auxiliary, b), null)).unitPrice, "100.000000", "branches of one parent share prices");
  assert.equal((await quote(at(admin, c), null)).unitPrice, null, "another parent company never sees them");
  await assert.rejects(quote(reader, null), "Consulta has no access to prices");

  const offered = async (packagingId: string | null) => (await read(tx => priceLists(tx, auxiliary, [{ productId: screw.id, packagingId }])))[0].map(option => [option.name, option.price, option.isDefault]);
  assert.deepEqual(await offered(null), [["Público", "100.000000", true], ["Mayoreo", "90.000000", false]]);
  assert.deepEqual(await offered(box.id), [["Público", "1200.000000", true], ["Mayoreo", "1080.000000", false]]);
  assert.equal((await listPrice(admin, { name: "Promoción", price: "80", isDefault: true })).ok, true);
  assert.deepEqual(await stored(), [{ name: "Promoción" }], "a new default replaces the previous one");
  assert.equal((await quote(auxiliary, null)).unitPrice, "80.000000");
  await prisma.salesSaleprice.deleteMany({ where: { name: "Promoción" } });
  await prisma.salesSaleprice.updateMany({ where: { name: "Público" }, data: { isDefault: true } });

  // A new quotation: who attends, and only the warehouses that deliver sales.
  const proposed = await read(tx => orderDefaults(tx, auxiliary));
  assert.deepEqual([proposed.userId, proposed.companyId, proposed.warehouses], [auxiliary.id, a.id, [{ id: warehouse.id, name: "Central" }]]);

  // The server recalculates everything the browser may have altered.
  const order = await saved(auxiliary, draft({ total: "1", salesAgentId: reader.id, attendedById: reader.id, paymentTerms: "Regalado", paymentDays: 365, lineIds: [line({ packagingId: box.id, quantity: "1", unitPrice: "1200", discount: "10", subtotal: "1", taxDetail: "[]", packagingQuantity: "999" })] }));
  assert.match(String(order.name), /^A\/CEN\/PV-000001$/);
  assert.deepEqual([order.subtotal, order.taxTotal, order.total, order.paymentTerms, order.paymentDays], ["1080.00", "172.80", "1252.80", "Crédito a 30 días", 30]);
  assert.deepEqual([order.salesAgentId, order.attendedById, order.validUntil], [admin.id, auxiliary.id, addDays(today(), 30)], "nobody types the agent or the attendant");
  assert.deepEqual(["packagingName", "packagingQuantity", "baseQuantity"].map(field => order.lineIds[0][field]), ["Caja", "12.000000", "12.000000"]);
  await prisma.directoryPaymentterm.update({ where: { id: month.id }, data: { name: "Treinta días" } });
  const renamed = await saved(auxiliary, { ...order, notes: "Entregar por la mañana" });
  assert.equal((await saved(admin, { ...renamed, attendedById: admin.id })).attendedById, auxiliary.id, "editing does not change who attended");
  assert.equal(renamed.paymentTerms, "Crédito a 30 días", "a draft keeps the agreed copy");
  const latest = await withActor(auxiliary, () => orders.read(prisma, auxiliary, renamed.id));
  assert.ok(latest.ok && latest.values);
  const cash = await saved(auxiliary, { ...latest.values, paymentMode: "cash" });
  assert.deepEqual([cash.paymentTerms, cash.paymentDays], ["Contado", 0]);

  await rejects(draft({ customerId: supplier.id }), "customerId");
  await rejects(draft({ warehouseId: closed.id }), "warehouseId");
  await rejects(draft({ customerId: walkIn.id }), "paymentMode");
  await rejects(draft({ lineIds: [line({ productId: blocked.id })] }), "lineIds.0.productId");
  await rejects(draft({ lineIds: [line({ uomId: dozen.id })] }), "lineIds.0.productId");
  await rejects(draft({ lineIds: [line({ quantity: "0.5" })] }), "lineIds.0.quantity");
  await rejects(draft({ lineIds: [line({ packagingId: box.id, quantity: "1.5" })] }), "lineIds.0.quantity");
  assert.equal((await save(auxiliary, draft({ state: "confirmed" }))).ok, false, "the state only changes with its actions");
  assert.equal((await save(auxiliary, draft({ warehouseId: north.id })).catch(() => ({ ok: false }))).ok, false, "the warehouse belongs to the active branch");
  assert.equal((await save(reader, draft()).catch(() => ({ ok: false }))).ok, false, "Consulta does not sell");
  const reaction = async (customerId: string) => { const result = await withActor(auxiliary, () => orders.react(prisma, auxiliary, { field: "customerId", values: { customerId } })); assert.ok(result.ok, JSON.stringify(result)); return result.patch; };
  assert.deepEqual(await reaction(customer.id), { paymentMode: "credit", paymentTerms: "Treinta días", paymentDays: 30, validUntil: addDays(today(), 30), salesAgentId: admin.id });
  assert.deepEqual(await reaction(walkIn.id), { paymentMode: "cash", paymentTerms: "Contado", paymentDays: 0, validUntil: today(), salesAgentId: null });

  // Confirming needs products and a current quotation.
  assert.equal((await act(auxiliary, await saved(auxiliary, draft({ lineIds: [] })), "confirmar")).ok, false);
  const expired = await act(auxiliary, await saved(auxiliary, draft({ validUntil: "2020-01-01" })), "confirmar");
  assert.ok(!expired.ok && expired.fieldErrors?.validUntil, JSON.stringify(expired));

  // Credit: limit 3000. Orders of 1160 fit twice; the third needs an authorization.
  const summary = (who = auxiliary) => read(tx => creditSummary(tx, who, customer.id, null));
  const first = await acted(auxiliary, await saved(auxiliary, draft()), "confirmar");
  assert.deepEqual([first.state, first.total, Boolean(first.confirmedAt)], ["confirmed", "1160.00", true]);
  const elsewhere = await acted(at(auxiliary, b), await saved(at(auxiliary, b), draft({ companyId: b.id, warehouseId: north.id })), "confirmar");
  assert.deepEqual([(await summary()).used, (await summary()).available], ["2320.00", "680.00"], "orders of every branch use the same credit");
  await assert.rejects(summary(reader), "Consulta never receives the credit");
  const third = await saved(auxiliary, draft());
  const refused = await act(auxiliary, third, "confirmar");
  assert.ok(!refused.ok && refused.fieldErrors?.paymentMode, JSON.stringify(refused));
  assert.equal((await act(auxiliary, third, "autorizarCredito", { reason: "x" })).ok, false, "only Administrador authorizes");
  const waiting = await acted(auxiliary, third, "solicitar");
  assert.equal((await save(auxiliary, { ...waiting, notes: "x" })).ok, false, "an order waiting for authorization is frozen");
  const authorized = await acted(admin, waiting, "autorizarCredito", { reason: "Cliente puntual" });
  assert.deepEqual([authorized.state, authorized.creditReason, (await summary()).available], ["confirmed", "Cliente puntual", "-480.00"]);
  const paid = await acted(auxiliary, await saved(auxiliary, draft({ paymentMode: "cash" })), "confirmar");
  assert.equal(paid.state, "confirmed", "cash is always allowed");
  assert.equal((await act(auxiliary, await saved(auxiliary, draft({ paymentMode: "cash" })), "solicitar")).ok, false, "nothing to authorize");

  // Cancelling releases the credit; only Administrador cancels what was confirmed.
  assert.equal((await act(auxiliary, authorized, "cancelarConfirmado", { reason: "x" })).ok, false);
  await acted(admin, authorized, "cancelarConfirmado", { reason: "El cliente desistió" });
  await acted(admin, first, "cancelarConfirmado", { reason: "El cliente desistió" });
  assert.equal((await summary()).available, "1840.00");
  // Two sellers confirm at once: together they exceed the limit, so only one is accepted.
  const pair = [await saved(auxiliary, draft()), await saved(admin, draft())];
  const race = await Promise.all([act(auxiliary, pair[0], "confirmar"), act(admin, pair[1], "confirmar")]);
  assert.equal(race.filter(result => result.ok).length, 1, JSON.stringify(race));
  // A suspended customer only buys in cash, and nobody authorizes it from the order.
  await prisma.directoryPartner.update({ where: { id: customer.id }, data: { creditSuspended: true, suspendReason: "Prueba" } });
  const stopped = await saved(auxiliary, draft());
  assert.equal((await act(auxiliary, stopped, "confirmar")).ok, false);
  assert.equal((await act(admin, stopped, "autorizarCredito", { reason: "x" })).ok, false);
  assert.equal((await reaction(customer.id)).paymentMode, "cash");
  await prisma.directoryPartner.update({ where: { id: customer.id }, data: { creditSuspended: false, suspendReason: null } });

  // Confirmed: fixed products and conditions; only the follow-up may change.
  const followed = await saved(auxiliary, { ...paid, customerReference: "OC-77", expectedDate: "2030-01-15" });
  assert.deepEqual([followed.customerReference, followed.total], ["OC-77", "1160.00"]);
  for (const patch of [{ applyTaxes: false }, { paymentMode: "credit" }, { lineIds: [{ ...followed.lineIds[0], quantity: "1" }] }, { lineIds: [] }]) {
    assert.equal((await save(admin, { ...followed, ...patch }).catch(() => ({ ok: false }))).ok, false, JSON.stringify(patch));
  }
  assert.equal(await prisma.inventoryOperation.count(), 0, "selling creates no stock documents yet");

  // Branches and Consulta.
  assert.equal((await withActor(admin, () => orders.read(prisma, admin, elsewhere.id))).ok, false, "superusers also respect the active branch");
  const plain = await withActor(reader, () => orders.read(prisma, reader, followed.id));
  assert.ok(plain.ok && plain.values);
  const values = plain.values as Saved;
  assert.ok(!["total", "subtotal", "paymentTerms"].some(field => field in values) && !("unitPrice" in values.lineIds[0]), "Consulta sees no prices");

  // Availability: internal stock of the warehouse, without services; unavailable when it cannot be read.
  const place = (type: "internal" | "receiving", name: string) => prisma.inventoryLocation.create({ data: { name, type, companyId: a.id, warehouseId: warehouse.id } });
  const shelf = await place("internal", "Estante"), dock = await place("receiving", "Anden");
  await prisma.inventoryStock.createMany({ data: [[shelf.id, "7"], [dock.id, "5"]].map(([locationId, quantity]) => ({ productId: screw.id, locationId, companyId: a.id, quantity, forecast: quantity })) });
  const stock = (who: typeof admin) => read(tx => warehouseAvailability(tx, who, warehouse.id, [screw.id, freight.id]));
  assert.deepEqual(await stock(auxiliary), { [screw.id]: "7.000000" });
  assert.equal(await stock(await actor("sell_blind", "auxiliar", false, ["product.read", "company.read", "directory.read"])), null, "without Inventario there is no figure, not a zero");

  // Product of a line: sister branches show only warehouse and quantity; other parent companies, nothing.
  const rack = await prisma.inventoryLocation.create({ data: { name: "Rack", type: "internal", companyId: b.id, warehouseId: north.id } });
  const far = await prisma.inventoryWarehouse.create({ data: { name: "Ajeno", code: "AJE", companyId: c.id } });
  const alien = await prisma.inventoryLocation.create({ data: { name: "Ajena", type: "internal", companyId: c.id, warehouseId: far.id } });
  await prisma.inventoryStock.createMany({ data: [[rack.id, b.id, "3"], [alien.id, c.id, "50"]].map(([locationId, companyId, quantity]) => ({ productId: screw.id, locationId, companyId, quantity, forecast: quantity })) });
  const info = (who: typeof admin, warehouseId = warehouse.id) => read(tx => productInfo(tx, who, { warehouseId, productId: screw.id, packagingId: null }));
  const seen = await info(auxiliary);
  const promised = await prisma.salesOrderline.aggregate({ where: { productId: screw.id, order: { warehouseId: warehouse.id, state: "confirmed" } }, _sum: { baseQuantity: true } });
  assert.deepEqual([seen.quantity, seen.committed, seen.prices?.length], ["7.000000", promised._sum.baseQuantity!.toFixed(6), 2]);
  assert.deepEqual(seen.elsewhere, [{ id: north.id, warehouse: "Norte", branch: "Sucursal B", quantity: "3.000000" }]);
  assert.equal((await info(reader)).prices, null, "Consulta sees stock without prices");
  await assert.rejects(info(auxiliary, north.id), "the warehouse of the line belongs to the active branch");

  // Catalogues keep what a sale in progress needs.
  const products = modelService("product.product"), partners = modelService("directory.partner");
  const edit = async (service: typeof products, id: string, patch: object) => {
    const current = await withActor(admin, () => service.read(prisma, admin, id));
    assert.ok(current.ok && current.values, JSON.stringify(current));
    return withActor(admin, () => service.save(prisma, admin, { ...current.values, ...patch }));
  };
  const kept = await edit(products, screw.id, { active: false }), profile = await edit(partners, customer.id, { isCustomer: false });
  assert.ok(!kept.ok && kept.fieldErrors?.active, JSON.stringify(kept));
  assert.ok(!profile.ok && profile.fieldErrors?.isCustomer, JSON.stringify(profile));
  console.log("Ventas: precios con nombre, pedidos, agente, almacén, importes, crédito, autorización, existencias, permisos y guardas comprobados en un esquema temporal.");
} finally {
  await prisma.$disconnect();
  await shared?.$disconnect();
  if (created) {
    assert.match(schema, /^sales_test_[a-f0-9]{16}$/);
    await database.query(`DROP SCHEMA "${schema}" CASCADE`);
  }
  await database.end();
  if (previousConnection === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = previousConnection;
}
