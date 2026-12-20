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
