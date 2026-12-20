import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { parse } from "dotenv";
import { Client } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { addDays, today } from "../src/modules/purchase/lib/payments";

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
  const supplier = await prisma.directoryPartner.create({ data: { name: "Proveedor", partnerType: "company", isSupplier: true } });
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
  const draft = (patch: object = {}) => ({ ...defaults("order"), supplierId: supplier.id, companyId: a.id, warehouseId: warehouse.id, expectedDate: "2026-12-30", lineIds: [line()], ...patch });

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

  // Conditions live in the contact itself. Only Directory's Administrador edits them; Consulta never sees them.
  const partners = modelService("directory.partner");
  const buyer = await prisma.user.create({ data: { login: "dir_aux", name: "dir_aux", password: "fixture-only" } });
  await prisma.accessUserGroup.createMany({ data: ["directory.auxiliar", "company.read"].map(groupId => ({ userId: buyer.id, groupId })) });
  await prisma.companyCoreUser.create({ data: { recordId: buyer.id, companyCoreUserCompanyIdsLinkSourceRecords: { create: [{ targetId: a.id }] } } });
  const directoryAux = { ...admin, id: buyer.id };
  const option = (name: string, days: number, discount: string, profile = "supplier") => ({ profile, name, days, discount, notes: null });
  const readPartner = async (who: typeof admin, id: string) => { const result = await withActor(who, () => partners.read(prisma, who, id)); assert.ok(result.ok && result.values, JSON.stringify(result)); return result.values as Record<string, unknown>; };
  const savePartner = async (who: typeof admin, id: string, patch: object) => { const values = await readPartner(who, id); return withActor(who, () => partners.save(prisma, who, { ...values, ...patch })); };
  const conditions = async (patch: object) => { const result = await savePartner(admin, supplier.id, patch); assert.ok(result.ok, JSON.stringify(result)); return result.values as Record<string, unknown>; };
  const rejectPartner = async (id: string, patch: object, field: string) => { const result = await savePartner(admin, id, patch); assert.ok(!result.ok && result.fieldErrors?.[field as never], JSON.stringify({ field, result })); };
  await rejectPartner(supplier.id, { paymentIds: [option("", 0, "0")] }, "paymentIds.0.name");
  await rejectPartner(supplier.id, { paymentIds: [option("Regalo", 0, "101")] }, "paymentIds.0.discount");
  // Payment terms: name and days after the invoice date, chosen in the contact.
  const paymentTerms = modelService("directory.paymentterm");
  const saveTerm = (who: typeof admin, name: string, days: number, active = true) => withActor(who, () => paymentTerms.save(prisma, who, { name, days, active }));
  const term = async (name: string, days: number, active = true) => { const result = await saveTerm(admin, name, days, active); assert.ok(result.ok, JSON.stringify(result)); return result.values as Saved; };
  const fortnight = await term("Crédito a 15 días", 15), month = await term("Crédito a 30 días", 30), retired = await term("90 días", 90, false);
  assert.equal((await saveTerm(admin, "  Crédito a  15 días ", 20)).ok, false, "names are unique");
  assert.equal((await saveTerm(directoryAux, "Otro", 5)).ok, false, "Auxiliar only consults terms");
  await rejectPartner(supplier.id, { supplierPaymentTermId: retired.id }, "supplierPaymentTermId");
  await rejectPartner(customer.id, { customerPaymentTermId: month.id }, "customerCreditLimit");
  await rejectPartner(customer.id, { creditSuspended: true }, "suspendReason");
  const agreedPayments = [option("Pago puntual", 0, "8"), option("A 15 días", 15, "0")];
  await conditions({ supplierPaymentTermId: fortnight.id, supplierDiscount: "8", minimumOrder: "500", leadDays: 3, paymentIds: agreedPayments });
  await rejectPartner(supplier.id, { isSupplier: false }, "isSupplier");
  const sold = await savePartner(admin, customer.id, { paymentIds: [option("A 30 días", 30, "0")] });
  assert.ok(sold.ok && (sold.values as { paymentIds: { profile: string }[] }).paymentIds[0].profile === "customer", "a new line takes the only profile of the contact");
  for (const patch of [{ supplierDiscount: "50" }, { paymentIds: [] }]) assert.equal((await savePartner(directoryAux, supplier.id, patch).catch(() => ({ ok: false }))).ok, false, "Auxiliar only consults conditions");
  assert.ok((await savePartner(directoryAux, supplier.id, { street: "Centro" })).ok, "Auxiliar still edits the rest of the contact");
  const hidden = JSON.stringify(await readPartner(reader, supplier.id));
  assert.ok(!["supplierPaymentTermId", "supplierDiscount", "minimumOrder", "Pago puntual"].some(text => hidden.includes(text)), "conditions never reach Consulta");
  assert.equal((await quote(auxiliary, null)).discount, "8.00", "a buyer uses the conditions without opening Directory's records");

  // The server recalculates everything the browser may have altered.
  const order = await saved(auxiliary, draft({ total: "1", paymentTerms: "Contado", paymentDays: 1, minimumOrder: "0", paymentIds: [{ name: "Regalo", days: 365, discount: "100", dueDate: "2030-01-01", saving: "1", amount: "0", notes: null }], lineIds: [line({ subtotal: "1", unitCost: "1", taxDetail: "[]", packagingQuantity: "999" })] }));
  assert.match(String(order.name), /^A\/CEN\/OC-000001$/);
  assert.deepEqual([order.subtotal, order.taxTotal, order.total], ["1200.00", "192.00", "1392.00"]);
  assert.deepEqual(["packagingName", "packagingQuantity", "baseQuantity", "unitCost"].map(field => order.lineIds[0][field]), ["Caja", "12.000000", "120.000000", "10.000000"]);

  const agreedOf = (record: Saved) => ["paymentTerms", "paymentDays", "minimumOrder"].map(field => record[field]);
  const planOf = (record: Saved) => (record.paymentIds as Record<string, unknown>[]).map(row => [row.name, row.dueDate, row.saving, row.amount]).sort((x, y) => String(y[0]).localeCompare(String(x[0])));
  assert.deepEqual(planOf(order), [["Pago puntual", null, "111.36", "1280.64"], ["A 15 días", null, "0.00", "1392.00"]], "options are copied with amounts; dates wait for the confirmation");
  assert.deepEqual(agreedOf(order), ["Crédito a 15 días", 15, "500.00"], "conditions come from the supplier, never from the browser");
  const reacted = await withActor(auxiliary, () => orders.react(prisma, auxiliary, { field: "supplierId", values: { supplierId: supplier.id, expectedDate: null } }));
  assert.ok(reacted.ok, JSON.stringify(reacted));
  assert.equal(reacted.patch.paymentTerms, "Crédito a 15 días"); assert.match(String(reacted.patch.expectedDate), /^\d{4}-\d{2}-\d{2}$/);
  const dated = await withActor(auxiliary, () => orders.react(prisma, auxiliary, { field: "supplierId", values: { supplierId: supplier.id, expectedDate: "2026-12-30" } }));
  assert.ok(dated.ok && !("expectedDate" in dated.patch), "a captured date is kept");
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

  await conditions({ supplierPaymentTermId: month.id, paymentIds: [option("A 30 días", 30, "0")] });
  const other1 = await saved(auxiliary, draft());
  assert.equal(other1.paymentTerms, "Crédito a 30 días");
  assert.deepEqual(planOf(other1), [["A 30 días", null, "0.00", "1392.00"]]);
  const option1 = (other1.paymentIds as Record<string, unknown>[])[0];
  assert.equal((await withActor(auxiliary, () => modelService("purchase.orderterm").save(prisma, auxiliary, { ...option1, orderId: other1.id, discount: "50" }))).ok, false, "an option is never captured in the order");
  const kept = await saved(auxiliary, { ...returned, notes: "revisada" });
  assert.equal(kept.paymentTerms, "Crédito a 15 días", "a draft keeps its copy when saved again");
  // Catalogue changes after the last save do not alter what is confirmed.
  await prisma.productTax.update({ where: { id: vat.id }, data: { amount: "8" } });
  assert.equal(planOf(kept).length, 2);
  const before = today(), confirmed = await acted(admin, kept, "confirmar");
  assert.deepEqual(agreedOf(confirmed), ["Crédito a 15 días", 15, "500.00"]);
  assert.deepEqual(planOf(confirmed).map(row => row[3]), ["1280.64", "1392.00"]);
  // Tolerates midnight between both calls.
  assert.ok([before, today()].some(day => JSON.stringify(planOf(confirmed).map(row => row[1])) === JSON.stringify([day, addDays(day, 15)])), JSON.stringify(confirmed.paymentIds));
  assert.equal((await act(auxiliary, confirmed, "actualizarCondiciones")).ok, false);
  await conditions({ supplierPaymentTermId: null, paymentIds: [] });
  const halved = await saved(auxiliary, { ...other1, paymentIds: [], lineIds: [{ ...other1.lineIds[0], quantity: "5" }] });
  assert.deepEqual([planOf(halved).length, planOf(halved)[0][3]], [1, halved.total], "the server keeps the options and follows the new total");
  const refreshed = await acted(auxiliary, halved, "actualizarCondiciones");
  assert.deepEqual([...agreedOf(refreshed), planOf(refreshed)], ["Contado", 0, "500.00", []], "refreshed only on request");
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

  // Neither does its supplier.
  for (const field of ["active", "isSupplier"]) await rejectPartner(supplier.id, { [field]: false }, field);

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

  // Reception: the order keeps the only pending balance and Inventory gets one confirmed document per arrival.
  const freight = await prisma.productProduct.create({ data: { name: "Flete", sku: "FLE", uomId: unit.id, type: "service" } });
  const unpackaged = { packagingId: null, discount: "0" };
  const purchase = await saved(auxiliary, draft({ lineIds: [line({ receivedQuantity: "7", closedQuantity: "7" }), line({ ...unpackaged, productId: freight.id, quantity: "1", unitPrice: "100" }), line({ ...unpackaged, quantity: "5", unitPrice: "0" })] }));
  assert.ok(purchase.lineIds.every(row => row.receivedQuantity === "0.000000" && row.closedQuantity === "0.000000"), "nobody types what was received");
  const lineOf = (record: Saved, base: string) => record.lineIds.find(row => row.baseQuantity === base)!;
  const arrival = (record: Saved, quantities: Record<string, string>, document?: string) => ({ items: JSON.stringify(Object.entries(quantities).map(([base, quantity]) => ({ lineId: lineOf(record, base).id, quantity }))), document: document ?? null });
  const nothingPosted = async (message: string) => assert.equal(await prisma.inventoryMovement.count() + await prisma.inventoryOperation.count() + await prisma.purchaseReceipt.count(), 0, message);
  assert.equal((await act(auxiliary, purchase, "recibir", arrival(purchase, { "120.000000": "1" }))).ok, false, "a draft is not received");
  const expected = await acted(admin, purchase, "confirmar");
  const receive = (who: typeof admin, record: Saved, quantities: Record<string, string>, document?: string) => act(who, record, "recibir", arrival(record, quantities, document));
  assert.equal((await receive(auxiliary, expected, { "120.000000": "48" })).ok, false, "Inventory's Consulta cannot receive goods");
  await prisma.accessUserGroup.deleteMany({ where: { userId: auxiliary.id, groupId: "inventory.read" } });
  await prisma.accessUserGroup.create({ data: { userId: auxiliary.id, groupId: "inventory.auxiliar" } });
  const failure = async (quantities: Record<string, string>, text: RegExp) => { const result = await receive(auxiliary, expected, quantities); assert.ok(!result.ok && text.test(result.error), JSON.stringify(result)); };
  await failure({ "120.000000": "48" }, /recepción activa/);
  const location = (name: string, type: "receiving" | "supplier", warehouseId: string | null) => prisma.inventoryLocation.create({ data: { name, type, companyId: a.id, warehouseId } });
  const receiving = await location("Recepción", "receiving", warehouse.id), origin = await location("Proveedores", "supplier", null);
  await failure({ "120.000000": "48" }, /tipo de operación/);
  await prisma.inventoryOperationtype.create({ data: { name: "Compras", code: "REC", type: "receipt", companyId: a.id, warehouseId: warehouse.id, sourceLocationId: origin.id, destinationLocationId: receiving.id } });
  await failure({ "120.000000": "121" }, /más de lo pendiente/);
  await failure({ "120.000000": "1.5" }, /fracción mínima/);
  await failure({ "120.000000": "0" }, /al menos una/);
  await nothingPosted("a rejected arrival leaves nothing behind");

  const first = await receive(auxiliary, expected, { "120.000000": "48", "1.000000": "1" }, "REM-7");
  assert.ok(first.ok, JSON.stringify(first));
  const part = first.values as Saved;
  assert.deepEqual([part.state, lineOf(part, "120.000000").receivedQuantity, lineOf(part, "1.000000").receivedQuantity], ["partial", "48.000000", "1.000000"]);
  const documents = await prisma.inventoryOperation.findMany({ include: { inventoryOperationlineOperationIdRecords: true } });
  assert.equal(documents.length, 1, "a service has no inventory document");
  assert.match(documents[0].name, /^A\/CEN\/INV-000001$/);
  assert.deepEqual([documents[0].state, documents[0].type, documents[0].destinationLocationId, documents[0].reference], ["confirmed", "receipt", receiving.id, `${part.name} · REM-7`]);
  assert.deepEqual((await prisma.purchaseReceipt.findMany({ orderBy: { quantity: "desc" } })).map(row => [row.productId, row.operationId, row.supplierDocument]), [[screw.id, documents[0].id, "REM-7"], [freight.id, null, "REM-7"]]);
  const balance = async () => { const [stock, valuation] = [await prisma.inventoryStock.findFirstOrThrow({ where: { productId: screw.id } }), await prisma.inventoryValuation.findFirstOrThrow({ where: { productId: screw.id } })]; return [stock.quantity.toFixed(), valuation.quantity.toFixed(), valuation.value.toFixed()].map(Number); };
  assert.deepEqual(await balance(), [48, 48, 480], "the cost comes from the order");
  assert.equal((await receive(auxiliary, expected, { "120.000000": "48" })).ok, false, "an outdated order cannot be received twice");
  assert.equal((await act(admin, part, "cancelarConfirmada", { reason: "x" })).ok, false, "received goods are not cancelled");
  const edited = await saved(auxiliary, { ...part, notes: "Llegó una parte", lineIds: part.lineIds.map(row => ({ ...row, receivedQuantity: "0", closedQuantity: "1" })) });
  assert.deepEqual([lineOf(edited, "120.000000").receivedQuantity, lineOf(edited, "120.000000").closedQuantity], ["48.000000", "0.000000"], "saving never changes the progress");

  // Two people receive the same order at once: only one arrival is posted.
  const race = await Promise.all([auxiliary, admin].map(who => receive(who, edited, { "120.000000": "62", "5.000000": "5" })));
  assert.equal(race.filter(result => result.ok).length, 1, JSON.stringify(race));
  const second = race.find(result => result.ok)!;
  assert.ok(second.ok);
  const almost = second.values as Saved;
  assert.equal(almost.state, "partial");
  assert.deepEqual(await balance(), [115, 115, 1100], "goods without charge enter at zero cost, with their reason");
  assert.equal(await prisma.inventoryOperationline.count({ where: { costReason: { contains: String(part.name) } } }), 1);

  assert.equal((await act(auxiliary, almost, "cerrarFaltantes", { reason: "x" })).ok, false, "only Administrador closes shortages");
  const closed = await acted(admin, almost, "cerrarFaltantes", { reason: "Sin existencias del proveedor" });
  assert.deepEqual([closed.state, closed.closeReason, lineOf(closed, "120.000000").receivedQuantity, lineOf(closed, "120.000000").closedQuantity], ["received", "Sin existencias del proveedor", "110.000000", "10.000000"]);
  assert.deepEqual(await balance(), [115, 115, 1100], "closing does not move stock");
  assert.equal((await receive(admin, closed, { "120.000000": "1" })).ok, false);

  const receipts = modelService("purchase.receipt"), receipt = await prisma.purchaseReceipt.findFirstOrThrow({ where: { productId: screw.id } });
  assert.equal((await receipts.read(prisma, reader, receipt.id)).ok, true);
  assert.equal((await receipts.read(prisma, at(admin, b), receipt.id)).ok, false, "other branches see no receipts");
  const receiptRead = await receipts.read(prisma, admin, receipt.id);
  assert.ok(receiptRead.ok && receiptRead.values);
  assert.equal((await withActor(admin, () => receipts.save(prisma, admin, { ...receiptRead.values, quantity: "1" })).catch(() => ({ ok: false }))).ok, false, "receipts are immutable");
  // An order for services alone needs no warehouse document.
  const hired = await acted(admin, await saved(auxiliary, draft({ lineIds: [line({ ...unpackaged, productId: freight.id, quantity: "2", unitPrice: "100" })] })), "confirmar");
  const attended = await receive(auxiliary, hired, { "2.000000": "2" });
  assert.ok(attended.ok && (attended.values as Saved).state === "received", JSON.stringify(attended));
  assert.equal(await prisma.inventoryOperation.count(), 2);

  // Replenishment: what is already ordered covers the suggestion; a purchase rule prepares the order.
  const { replenishmentRequestSnapshot, prepareReplenishmentSource } = await import("../src/modules/inventory/lib/replenishment-requests");
  const north = await prisma.inventoryWarehouse.create({ data: { name: "Norte", code: "NOR", companyId: a.id } });
  const rule = await prisma.inventoryReplenishmentrule.create({ data: { companyId: a.id, warehouseId: north.id, productId: screw.id, minimumQuantity: "10", maximumQuantity: "100" } });
  const vendor = await prisma.directoryPartner.create({ data: { name: "Proveedor Norte", partnerType: "company", isSupplier: true } });
  await prisma.purchaseSupplierprice.create({ data: { matrixId: root.id, supplierId: vendor.id, productId: screw.id, packagingId: box.id, price: "96" } });
  const report = (who: typeof admin) => withActor(who, () => prisma.$transaction(tx => replenishmentRequestSnapshot(tx, who, rule.id), { isolationLevel: "RepeatableRead" }));
  const bought = (snapshot: Awaited<ReturnType<typeof report>>) => snapshot.sources.find(source => source.key === "purchase")!;
  const coverage = async (who: typeof admin) => { const snapshot = await report(who); return [snapshot.suggestedQuantity, bought(snapshot).coveredQuantity, snapshot.remainingQuantity]; };
  const reorder = (who: typeof admin, choice = vendor.id) => prepareReplenishmentSource(prisma, who, rule.id, "purchase", choice);
  assert.deepEqual(await coverage(auxiliary), ["100.000000", "0.000000", "100.000000"]);
  assert.ok(bought(await report(auxiliary)).create?.choices.some(choice => choice.id === vendor.id && /Caja \(12\)/.test(choice.detail ?? "")), "suppliers with a price are offered");
  await assert.rejects(reorder(auxiliary, customer.id), "only offered suppliers");
  const prepared = await reorder(auxiliary);
  assert.equal(prepared.kind, "created");
  const proposal = await prisma.purchaseOrder.findFirstOrThrow({ where: { warehouseId: north.id }, include: { purchaseOrderlineOrderIdRecords: true } });
  const [proposed] = proposal.purchaseOrderlineOrderIdRecords;
  assert.deepEqual([proposal.state, proposal.supplierId, proposed.packagingId, proposed.quantity.toFixed(), proposed.baseQuantity.toFixed(), proposed.unitPrice.toFixed()], ["draft", vendor.id, box.id, "9", "108", "96"], "whole boxes at the supplier's price");
  const again = await reorder(auxiliary);
  assert.ok(again.kind === "draft" && prepared.kind === "created" && again.href === prepared.href, "the draft is continued, never duplicated");
  assert.equal(await prisma.purchaseOrder.count({ where: { warehouseId: north.id } }), 1);
  assert.deepEqual(await coverage(auxiliary), ["100.000000", "0.000000", "100.000000"], "a draft does not cover");
  const opened = await orders.read(prisma, auxiliary, proposal.id);
  assert.ok(opened.ok && opened.values);
  const awaiting = await acted(auxiliary, await saved(auxiliary, { ...opened.values, expectedDate: "2026-12-30" }), "solicitar");
  assert.deepEqual(await coverage(auxiliary), ["100.000000", "108.000000", "0.000000"], "an order waiting for authorization covers");
  assert.equal((await reorder(auxiliary)).kind, "covered");
  await acted(auxiliary, awaiting, "cancelar", { reason: "Otro proveedor" });
  assert.deepEqual(await coverage(auxiliary), ["100.000000", "0.000000", "100.000000"], "a cancelled order stops covering");
  // Without access to Compras the shortage leaves purchases out, and says so.
  const keeper = await prisma.user.create({ data: { login: "inv_only", name: "inv_only", password: "fixture-only" } });
  await prisma.accessUserGroup.createMany({ data: ["inventory.auxiliar", "product.read", "company.read"].map(groupId => ({ userId: keeper.id, groupId })) });
  await prisma.companyCoreUser.create({ data: { recordId: keeper.id, companyCoreUserCompanyIdsLinkSourceRecords: { create: [{ targetId: a.id }] } } });
  const stocker = { id: keeper.id, sessionVersion: 0, company: { id: a.id, name: a.name, parentId: root.id } };
  const limited = await report(stocker);
  assert.deepEqual([bought(limited).coveredQuantity, bought(limited).create, limited.remainingQuantity, limited.incomplete], [null, null, "100.000000", ["Cubierto por compras"]]);
  await assert.rejects(reorder(stocker));

  // Printing: the saved order, with the supplier's data; Consulta gets it without prices.
  const { orderDocument } = await import("../src/modules/purchase/lib/print");
  const printed = await withActor(admin, () => orderDocument(prisma, admin, String(closed.id)));
  assert.ok(printed?.prices && printed.totals);
  assert.deepEqual([printed.name, printed.state, printed.supplier.name, printed.warehouse], [closed.name, "received", "Proveedor", "CEN · Central"]);
  assert.ok(printed.lines.some(row => row.sku === "TOR" && row.unit === "Pieza" && row.packaging === "Caja"), JSON.stringify(printed.lines));
  const plainPaper = await withActor(reader, () => orderDocument(prisma, reader, String(closed.id)));
  assert.ok(plainPaper && !plainPaper.prices && plainPaper.totals === null && plainPaper.payments.length === 0);
  assert.ok(plainPaper.lines.every(row => !("unitPrice" in row) && !("subtotal" in row)), "Consulta prints without prices");
  assert.equal(await withActor(at(admin, b), () => orderDocument(prisma, at(admin, b), String(closed.id))), null, "other branches cannot print it");

  // Scanning: the packaging barcode says how many come; the product's barcode or SKU, one unit.
  const { scanCode } = await import("../src/modules/purchase/lib/scan");
  await prisma.productPackaging.update({ where: { id: box.id }, data: { barcode: "7501000000012" } });
  const scan = (code: string) => withActor(auxiliary, () => prisma.$transaction(tx => scanCode(tx, auxiliary, supplier.id, code)));
  const boxed = await scan("750 1000 000012");
  assert.deepEqual([boxed.productId, boxed.packagingId, boxed.packagingQuantity, boxed.uomId], [screw.id, box.id, "12.000000", unit.id], "printed spaces are ignored");
  const single = await scan("TOR");
  assert.deepEqual([single.productId, single.packagingId, single.unitPrice], [screw.id, null, "9.500000"], "the SKU finds the product with its supplier price");
  await assert.rejects(scan("NO-EXISTE"), /No hay un producto/);
  await assert.rejects(scan("NOC"), /no se puede comprar/);
  console.log("Compras: precios, órdenes, importes, recepción, reabastecimiento, impresión, escaneo, autorización, permisos y guardas comprobados en un esquema temporal.");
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
