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
  const { orderPrices, productPriceTable, savePriceTable } = await import("../src/modules/sales/lib/prices"), { priceChoices } = await import("../src/modules/sales/lib/price-options"), { orderDefaults, productInfo } = await import("../src/modules/sales/lib/product-info");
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

  const orders = modelService("sales.order");
  const defaults = (name: string) => ({ ...getModuleModel(`sales.${name}`)!.entry.contract.createDefaults() }) as Record<string, unknown>;
  type Saved = Record<string, unknown> & { id: string; revision: string; lineIds: Record<string, unknown>[] };
  const save = (who: typeof admin, values: Record<string, unknown>) => withActor(who, () => orders.save(prisma, who, values));
  const saved = async (who: typeof admin, values: Record<string, unknown>) => { const result = await save(who, values); assert.ok(result.ok, JSON.stringify(result)); return result.values as Saved; };
  const rejects = async (values: Record<string, unknown>, field: string) => { const result = await save(auxiliary, values); assert.ok(!result.ok && result.fieldErrors?.[field as never], JSON.stringify({ field, result })); };
  const act = (who: typeof admin, record: Saved, action: string, params?: object) => withActor(who, () => orders.action(prisma, who, { id: record.id, revision: record.revision, action, ...(params ? { params } : {}) }));
  const acted = async (who: typeof admin, record: Saved, action: string, params?: object) => { const result = await act(who, record, action, params); assert.ok(result.ok, JSON.stringify(result)); return result.values as Saved; };
  const line = (patch: object = {}) => { const row = defaults("orderline"); delete row.orderId; return { ...row, productId: screw.id, packagingId: null, uomId: unit.id, quantity: "10", unitPrice: "100", ...patch }; };
  const draft = (patch: object = {}) => ({ ...defaults("order"), customerId: customer.id, companyId: a.id, warehouseId: warehouse.id, paymentMode: "credit", lineIds: [line()], ...patch });

  // Lists: always one active default; only Administrador changes lists and prices.
  const read = <T,>(run: (tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0]) => Promise<T>) => prisma.$transaction(run, { isolationLevel: "RepeatableRead" });
  const lists = modelService("sales.pricelist");
  const list = (who: typeof admin, patch: object) => withActor(who, () => lists.save(prisma, who, { ...defaults("pricelist"), ...patch })).catch(() => ({ ok: false as const, values: undefined }));
  const listed = async (patch: object) => { const result = await list(admin, patch); assert.ok(result.ok, JSON.stringify(result)); return result.values as Saved; };
  assert.equal((await list(auxiliary, { name: "Público" })).ok, false, "Auxiliar only consults lists");
  const publicList = await listed({ name: "Público" });
  assert.equal(publicList.isDefault, true, "the first list is the default");
  const wholesale = await listed({ name: "Mayoreo" });
  assert.equal(wholesale.isDefault, false);
  assert.equal((await list(admin, { name: " mayoreo " })).ok, false, "case and spaces do not make another list");
  assert.equal((await list(admin, { ...publicList, active: false })).ok, false, "the default stays active");
  const offer = await listed({ name: "Promoción", isDefault: true });
  assert.deepEqual(await prisma.salesPricelist.findMany({ where: { isDefault: true }, select: { name: true } }), [{ name: "Promoción" }], "a new default replaces the previous one");
  const current = await withActor(admin, () => lists.read(prisma, admin, publicList.id));
  assert.ok(current.ok && current.values);
  await listed({ ...current.values, isDefault: true });
  await prisma.salesPricelist.update({ where: { id: offer.id }, data: { active: false } });

  // Prices of a product: the whole table at once, all or nothing.
  const row = (pricelist: { id: string }, minQuantity: string, amount: string) => ({ pricelistId: pricelist.id, minQuantity, price: amount });
  type Rows = Parameters<typeof savePriceTable>[3];
  const table = (who: typeof admin) => read(tx => productPriceTable(tx, who, screw.id));
  const store = async (who: typeof admin, rows: Rows, shown?: Rows, productId = screw.id) => {
    const seen = shown ?? (await table(admin)).prices.map(({ pricelistId, minQuantity, price }) => ({ pricelistId, minQuantity, price }));
    return withActor(who, () => prisma.$transaction(tx => savePriceTable(tx, who, productId, seen, rows), { isolationLevel: "Serializable", timeout: 15000 }));
  };
  const steps = [row(publicList, "1", "100"), row(wholesale, "10", "90"), row(wholesale, "50", "80")];
  await store(admin, steps);
  const written = await prisma.salesSaleprice.findMany({ orderBy: { id: "asc" }, select: { id: true, updatedAt: true } });
  assert.equal(written.length, 3);
  await store(admin, steps);
  assert.deepEqual(await prisma.salesSaleprice.findMany({ orderBy: { id: "asc" }, select: { id: true, updatedAt: true } }), written, "unchanged prices are not written again");
  await assert.rejects(store(auxiliary, [row(publicList, "1", "1")]), "Auxiliar does not change prices");
  await assert.rejects(store(admin, [], []), /Otra persona/, "somebody else's change is not overwritten");
  await assert.rejects(store(admin, [...steps, row(wholesale, "10.0", "70")]), /mismo precio de venta/);
  await assert.rejects(store(admin, [...steps, row(offer, "1", "70")]), "an inactive list is not assigned");
  await assert.rejects(store(admin, [row(publicList, "1", "5")], [], blocked.id), "a product that is not sold has no prices");
  assert.equal((await table(admin)).prices.length, 3, "a rejected table changes nothing");
  assert.deepEqual([(await table(admin)).canWrite, (await table(auxiliary)).canWrite], [true, false]);
  await assert.rejects(table(reader), "Consulta has no access to prices");

  // The customer's list: one more commercial condition, changed only by Administrador.
  const directoryAux = await actor("dir_aux", "auxiliar", false, ["product.read", "company.read", "directory.auxiliar", "inventory.read"]);
  const assign = async (who: typeof admin, salePriceListId: string | null) => {
    const contacts = modelService("directory.partner"), contact = await withActor(who, () => contacts.read(prisma, who, customer.id));
    assert.ok(contact.ok && contact.values, JSON.stringify(contact));
    return withActor(who, () => contacts.save(prisma, who, { ...contact.values, salePriceListId }));
  };
  const refusedList = await assign(directoryAux, wholesale.id);
  assert.ok(!refusedList.ok && refusedList.fieldErrors?.["salePriceListId" as never], JSON.stringify(refusedList));
  const assigned = await assign(admin, wholesale.id);
  assert.ok(assigned.ok, JSON.stringify(assigned));

  const proposedFor = async (who: typeof admin, customerId: string | null, quantity: string, contents = "1") => {
    const offered = await read(tx => orderPrices(tx, who, customerId, [screw.id]));
    return priceChoices(offered.products[screw.id], offered.customerListId, quantity, contents)?.proposal ?? null;
  };
  assert.equal(await proposedFor(auxiliary, walkIn.id, "100"), "100.000000", "without a list, the default one");
  assert.deepEqual([await proposedFor(auxiliary, customer.id, "1"), await proposedFor(auxiliary, customer.id, "10"), await proposedFor(auxiliary, customer.id, "50")], ["100.000000", "90.000000", "80.000000"]);
  assert.equal(await proposedFor(auxiliary, customer.id, "1", "12"), "1080.000000", "a packaging counts its units");
  assert.equal(await proposedFor(at(auxiliary, b), null, "1"), "100.000000", "branches of one parent share prices");
  assert.equal(await proposedFor(at(admin, c), null, "1"), null, "another parent company never sees them");
  await assert.rejects(proposedFor(reader, null, "1"), "Consulta has no access to prices");
  const shownList = async (customerId: string) => (await read(tx => orderPrices(tx, auxiliary, customerId, []))).list;
  assert.deepEqual([await shownList(customer.id), await shownList(walkIn.id)], [{ name: "Mayoreo", assigned: true }, { name: "Público", assigned: false }]);
  const quote = (who: typeof admin, packagingId: string | null, customerId: string | null = customer.id) => read(tx => quoteLine(tx, who, { customerId, productId: screw.id, packagingId }));
  const single = await quote(auxiliary, null), boxed = await quote(auxiliary, box.id);
  assert.deepEqual([single.discount, single.packagingQuantity, boxed.packagingQuantity], ["10.00", "1.000000", "12.000000"]);
  assert.equal((await quote(auxiliary, null, null)).discount, "0.00");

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
  const info = (who: typeof admin, warehouseId = warehouse.id) => read(tx => productInfo(tx, who, { warehouseId, productId: screw.id }));
  const seen = await info(auxiliary);
  const promised = await prisma.salesOrderline.aggregate({ where: { productId: screw.id, order: { warehouseId: warehouse.id, state: "confirmed" } }, _sum: { baseQuantity: true } });
  assert.deepEqual([seen.quantity, seen.committed, seen.prices?.length], ["7.000000", promised._sum.baseQuantity!.toFixed(6), 3]);
  assert.deepEqual(seen.elsewhere, [{ id: north.id, warehouse: "Norte", branch: "Sucursal B", quantity: "3.000000" }]);
  assert.equal((await info(reader)).prices, null, "Consulta sees stock without prices");
  await assert.rejects(info(auxiliary, north.id), "the warehouse of the line belongs to the active branch");

  // Deliveries: from the usual location first, partial, never more than pending or than the stock.
  const store2 = await place("internal", "Bodega"), clients = await prisma.inventoryLocation.create({ data: { name: "Clientes", type: "customer", companyId: a.id } });
  await prisma.inventoryStock.create({ data: { productId: screw.id, locationId: store2.id, companyId: a.id, quantity: "4", forecast: "4" } });
  await prisma.inventoryValuation.create({ data: { matrixId: root.id, productId: screw.id, quantity: "19", value: "950", averageCost: "50" } });
  const stockist = await actor("sell_stock", "auxiliar", false, ["product.read", "company.read", "directory.read", "inventory.auxiliar"]);
  const sold = await acted(stockist, await saved(stockist, draft({ paymentMode: "cash", lineIds: [line({ quantity: "20" }), line({ productId: freight.id, quantity: "1", unitPrice: "50" })] })), "confirmar");
  const items = (record: Saved, quantities: Record<string, string>) => ({ items: JSON.stringify(Object.entries(quantities).map(([productId, quantity]) => ({ lineId: record.lineIds.find(row => row.productId === productId)!.id, quantity }))), document: "Guía 7" });
  const deliver = (who: typeof admin, record: Saved, quantities: Record<string, string>) => act(who, record, "entregar", items(record, quantities)).catch(() => ({ ok: false as const, values: undefined }));
  assert.equal((await deliver(stockist, sold, { [screw.id]: "1" })).ok, false, "the delivery type needs a customer location");
  await prisma.inventoryOperationtype.updateMany({ where: { warehouseId: warehouse.id, type: "delivery" }, data: { sourceLocationId: shelf.id, destinationLocationId: clients.id } });
  assert.equal((await deliver(auxiliary, sold, { [screw.id]: "1" })).ok, false, "delivering needs Inventory permissions");
  for (const quantity of ["0", "-1", "0.5", "21", "12"]) assert.equal((await deliver(stockist, sold, { [screw.id]: quantity })).ok, false, `rejected quantity ${quantity}`);
  assert.equal(await prisma.inventoryMovement.count(), 0, "a rejected delivery changes nothing");
  assert.equal((await act(admin, sold, "cerrarPendientes", { reason: "x" })).ok, false, "nothing was delivered yet");
  const sent = await deliver(stockist, sold, { [screw.id]: "9", [freight.id]: "1" });
  assert.ok(sent.ok, JSON.stringify(sent));
  const partly = sent.values as Saved;
  assert.deepEqual([partly.state, ...partly.lineIds.map(row => row.deliveredQuantity)].sort(), ["partial", "9.000000", "1.000000"].sort());
  const moves = await prisma.inventoryMovement.findMany({ orderBy: { posting: "asc" }, include: { operation: true } });
  assert.deepEqual(moves.map(move => [move.sourceLocationId, move.destinationLocationId, move.type, move.quantity.toFixed(0), move.value.toFixed(0)]), [[shelf.id, clients.id, "delivery", "7", "350"], [store2.id, clients.id, "delivery", "2", "100"]]);
  assert.deepEqual([moves[0].operation.state, moves[0].operation.reference, moves[0].operation.sourceLocationId, moves[0].operationId === moves[1].operationId], ["confirmed", `${sold.name} · Guía 7`, null, true]);
  assert.deepEqual(await stock(stockist), { [screw.id]: "2.000000" }, "Recepción is never delivered");
  const cost = await prisma.inventoryValuation.findFirstOrThrow({ where: { productId: screw.id } });
  assert.deepEqual([cost.quantity.toFixed(0), cost.value.toFixed(0), cost.averageCost.toFixed(0)], ["10", "500", "50"]);
  const history = await prisma.salesDelivery.findMany({ where: { orderId: sold.id } });
  assert.deepEqual(history.map(row => [row.productId === freight.id, row.operationId === null, row.quantity.toFixed(0)]).sort(), [[false, false, "9"], [true, true, "1"]]);
  const deliveries = modelService("sales.delivery");
  assert.equal((await withActor(reader, () => deliveries.read(prisma, reader, history[0].id))).ok, true, "Consulta follows deliveries");
  assert.equal((await withActor(at(admin, b), () => deliveries.read(prisma, at(admin, b), history[0].id))).ok, false, "other branches do not");
  assert.equal((await act(admin, partly, "cancelarConfirmado", { reason: "x" })).ok, false, "a delivered order is not cancelled");
  assert.equal((await save(admin, { ...partly, lineIds: partly.lineIds.map(row => ({ ...row, deliveredQuantity: "0" })) }).then(result => result.ok ? (result.values as Saved).lineIds[0].deliveredQuantity : null).catch(() => null)) === "0.000000", false, "nobody types what was delivered");
  // Two people deliver the last pieces at once: only one leaves the warehouse.
  const latestSold = async () => { const result = await withActor(admin, () => orders.read(prisma, admin, sold.id)); assert.ok(result.ok && result.values); return result.values as Saved; };
  const now = await latestSold(), both = await Promise.all([deliver(stockist, now, { [screw.id]: "2" }), deliver(admin, now, { [screw.id]: "2" })]);
  assert.equal(both.filter(result => result.ok).length, 1, JSON.stringify(both));
  assert.deepEqual(await stock(stockist), { [screw.id]: "0.000000" });
  const waitingRest = await latestSold();
  assert.equal((await act(stockist, waitingRest, "cerrarPendientes", { reason: "x" })).ok, false, "only Administrador closes what is pending");
  const finished = await acted(admin, waitingRest, "cerrarPendientes", { reason: "El cliente ya no lo quiere" });
  assert.deepEqual([finished.state, finished.lineIds.find(row => row.productId === screw.id)!.closedQuantity], ["delivered", "9.000000"]);
  assert.equal((await deliver(admin, finished, { [screw.id]: "1" })).ok, false);
  // Delivered credit is still owed; what was closed without delivering is released.
  const debt = Number((await summary(admin)).used);
  await prisma.directoryPartner.update({ where: { id: customer.id }, data: { customerCreditLimit: "100000" } });
  await prisma.inventoryStock.updateMany({ where: { locationId: shelf.id }, data: { quantity: "5", forecast: "5" } });
  const owed = await acted(stockist, await saved(stockist, draft()), "confirmar"), half = await deliver(stockist, owed, { [screw.id]: "5" });
  assert.ok(half.ok, JSON.stringify(half));
  assert.equal(Number((await summary(admin)).used) - debt, 1160);
  await acted(admin, half.values as Saved, "cerrarPendientes", { reason: "Sin existencias" });
  assert.equal(Number((await summary(admin)).used) - debt, 580);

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
  console.log("Ventas: listas de precios, lista del cliente, pedidos, agente, almacén, importes, crédito, autorización, existencias, entregas, permisos y guardas comprobados en un esquema temporal.");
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
