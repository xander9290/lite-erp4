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
const schema = `invoicing_test_${randomBytes(8).toString("hex")}`;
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
  shared = (await import("../src/lib/prisma")).prisma;
  const root = await prisma.companyCompany.create({ data: { name: "Matriz", code: "MAT" } });
  const a = await prisma.companyCompany.create({ data: { name: "Sucursal A", code: "A", parentId: root.id } });
  const b = await prisma.companyCompany.create({ data: { name: "Sucursal B", code: "B", parentId: root.id } });
  const actor = async (login: string, group: string, isAdmin = false) => {
    const user = await prisma.user.create({ data: { login, name: login, password: "fixture-only", isAdmin } });
    const purchase = `purchase.${group}`;
    await prisma.accessUserGroup.createMany({ data: [`invoicing.${group}`, purchase, "inventory.auxiliar", "product.read", "company.read", "directory.read", `sales.${group}`].map(groupId => ({ userId: user.id, groupId })) });
    await prisma.companyCoreUser.create({ data: { recordId: user.id, companyCoreUserCompanyIdsLinkSourceRecords: { create: [a, b].map(branch => ({ targetId: branch.id })) } } });
    return { id: user.id, sessionVersion: 0, company: { id: a.id, name: a.name, parentId: root.id } };
  };
  const admin = await actor("bill_admin", "admin", true), auxiliary = await actor("bill_aux", "auxiliar"), reader = await actor("bill_read", "read");
  const at = (who: typeof admin, branch: typeof a) => ({ ...who, company: { id: branch.id, name: branch.name, parentId: root.id } });

  const unit = await prisma.productUom.create({ data: { name: "Pieza", code: "PZA" } });
  const vat = await prisma.productTax.create({ data: { name: "IVA 16 %", amount: "16" } });
  const screw = await prisma.productProduct.create({ data: { name: "Tornillo", sku: "TOR", uomId: unit.id } });
  await prisma.productProductPurchaseTaxIdsLink.create({ data: { sourceId: screw.id, targetId: vat.id } });
  const box = await prisma.productPackaging.create({ data: { productId: screw.id, name: "Caja", quantity: "12" } });
  const freight = await prisma.productProduct.create({ data: { name: "Flete", sku: "FLE", uomId: unit.id, type: "service" } });
  const supplier = await prisma.directoryPartner.create({ data: { name: "Proveedor", partnerType: "company", isSupplier: true, vat: "PRO010101AB1" } });
  const stranger = await prisma.directoryPartner.create({ data: { name: "Otro proveedor", partnerType: "company", isSupplier: true } });
  const warehouse = await prisma.inventoryWarehouse.create({ data: { name: "Central", code: "CEN", companyId: a.id } });
  const receiving = await prisma.inventoryLocation.create({ data: { name: "Recepción", type: "receiving", companyId: a.id, warehouseId: warehouse.id } });
  const origin = await prisma.inventoryLocation.create({ data: { name: "Proveedores", type: "supplier", companyId: a.id } });
  await prisma.inventoryOperationtype.create({ data: { name: "Compras", code: "REC", type: "receipt", companyId: a.id, warehouseId: warehouse.id, sourceLocationId: origin.id, destinationLocationId: receiving.id } });

  type Saved = Record<string, unknown> & { id: string; revision: string; lineIds: Record<string, unknown>[] };
  const loaded = (result: { ok: boolean }) => { assert.ok(result.ok && "values" in result && result.values, JSON.stringify(result)); return (result as unknown as { values: Saved }).values; };
  const defaults = (id: string) => ({ ...getModuleModel(id)!.entry.contract.createDefaults() }) as Record<string, unknown>;
  const service = (id: string) => {
    const records = modelService(id);
    const save = (who: typeof admin, values: Record<string, unknown>) => withActor(who, () => records.save(prisma, who, values));
    const act = (who: typeof admin, record: Saved, action: string, params?: object) => withActor(who, () => records.action(prisma, who, { id: record.id, revision: record.revision, action, ...(params ? { params } : {}) }));
    return {
      save, act, read: (who: typeof admin, recordId: string) => withActor(who, () => records.read(prisma, who, recordId)),
      saved: async (who: typeof admin, values: Record<string, unknown>) => { const result = await save(who, values); assert.ok(result.ok, JSON.stringify(result)); return result.values as Saved; },
      acted: async (who: typeof admin, record: Saved, action: string, params?: object) => { const result = await act(who, record, action, params); assert.ok(result.ok, JSON.stringify(result)); return result.values as Saved; },
    };
  };
  const orders = service("purchase.order"), invoices = service("invoicing.supplierinvoice"), payments = service("invoicing.supplierpayment");
  const current = async (id: string) => { const result = await invoices.read(admin, id); assert.ok(result.ok && result.values, JSON.stringify(result)); return result.values as Saved; };

  // A purchase order: 10 boxes of 12 at 120 each, plus a freight service. Half arrives.
  const orderLine = (patch: object) => { const row = defaults("purchase.orderline"); delete row.orderId; return { ...row, ...patch }; };
  const order = await orders.acted(admin, await orders.saved(auxiliary, { ...defaults("purchase.order"), supplierId: supplier.id, companyId: a.id, warehouseId: warehouse.id, expectedDate: "2026-12-30", lineIds: [
    orderLine({ productId: screw.id, packagingId: box.id, uomId: unit.id, quantity: "10", unitPrice: "120" }),
    orderLine({ productId: freight.id, packagingId: null, uomId: unit.id, quantity: "1", unitPrice: "100" }),
  ] }), "confirmar");
  const lineOf = (record: Saved, productId: string) => record.lineIds.find(row => row.productId === productId)!;
  const draftInvoice = (patch: object = {}) => ({ ...defaults("invoicing.supplierinvoice"), companyId: a.id, orderId: order.id, supplierId: supplier.id, supplierFolio: " a-100 ", invoiceDate: "2026-12-20", ...patch });
  assert.equal((await invoices.save(auxiliary, draftInvoice())).ok, false, "an order without receipts is not invoiced");
  const arrived = await orders.acted(auxiliary, order, "recibir", { items: JSON.stringify([{ lineId: lineOf(order, screw.id).id, quantity: "48" }, { lineId: lineOf(order, freight.id).id, quantity: "1" }]), document: null });
  assert.equal(arrived.state, "partial");

  // Draft: copies of the order, folios as printed, and what was received at the order's price.
  const draft = await invoices.saved(auxiliary, draftInvoice({ supplierId: stranger.id, paymentDays: 99 }));
  assert.match(String(draft.name), /^FP-000001$/);
  assert.deepEqual([draft.supplierFolio, draft.supplierId, draft.paymentDays, draft.state], ["A-100", supplier.id, 0, "draft"], "the server copies the order, never the browser");
  assert.equal((await invoices.save(auxiliary, { ...draft, state: "confirmed" })).ok, false, "state changes only through actions");
  assert.equal((await invoices.save(auxiliary, { ...draft, uuid: "no-es-uuid" })).ok, false);
  const filled = await invoices.acted(auxiliary, draft, "traerRecibido");
  assert.deepEqual(filled.lineIds.map(row => [row.productId, row.quantity, row.unitPrice, row.subtotal]).sort(), [[freight.id, "1.000000", "100.000000", "100.00"], [screw.id, "48.000000", "10.000000", "480.00"]].sort());
  assert.deepEqual([filled.subtotal, filled.taxTotal, filled.total, filled.difference], ["580.00", "76.80", "656.80", "-656.80"]);
  const screwLine = filled.lineIds.find(row => row.productId === screw.id)!;
  const tampered = await invoices.save(auxiliary, { ...filled, lineIds: filled.lineIds.map(row => row === screwLine ? { ...row, quantity: "49" } : { ...row, subtotal: "1" }) });
  assert.ok(!tampered.ok && JSON.stringify(tampered).includes("Sólo quedan 48"), JSON.stringify(tampered));
  assert.equal((await invoices.save(auxiliary, { ...filled, lineIds: [...filled.lineIds, { ...screwLine, id: undefined, revision: undefined, quantity: "1" }] })).ok, false, "each order line only once");

  // Confirmation: only Administrador, and only when the totals agree or the difference is explained.
  assert.equal((await invoices.act(admin, filled, "confirmar")).ok, false, "a difference needs a reason");
  const agreed = await invoices.saved(auxiliary, { ...filled, supplierTotal: "656.80" });
  assert.equal(agreed.difference, "0.00");
  assert.equal((await invoices.act(auxiliary, agreed, "confirmar")).ok, false, "Auxiliar does not confirm");
  const confirmed = await invoices.acted(admin, agreed, "confirmar");
  assert.deepEqual([confirmed.state, confirmed.dueDate], ["confirmed", "2026-12-20"], "without credit days it is due on the invoice date");
  assert.ok(confirmed.confirmedAt);
  assert.deepEqual([confirmed.paidAmount, confirmed.balance, confirmed.paymentState], ["0.00", "656.80", "pending"], "the debt is the supplier's total");
  assert.equal((await invoices.save(auxiliary, { ...confirmed, balance: "1", paymentState: "paid" })).ok, false, "balances change only through payments");
  assert.equal((await invoices.save(auxiliary, { ...confirmed, supplierTotal: "1" })).ok, false, "a confirmed invoice is fixed");
  assert.equal((await invoices.saved(auxiliary, { ...confirmed, notes: "Revisada" })).notes, "Revisada", "its notes stay editable");

  // Nothing is invoiced twice, and the supplier's folio is not repeated.
  const second = await invoices.saved(auxiliary, draftInvoice({ supplierFolio: "A-101" }));
  const nothing = await invoices.act(auxiliary, second, "traerRecibido");
  assert.ok(!nothing.ok && /ya está en otras facturas/.test(nothing.error), JSON.stringify(nothing));
  const repeated = await invoices.save(auxiliary, draftInvoice({ supplierFolio: "a-100" }));
  assert.ok(!repeated.ok && repeated.fieldErrors?.supplierFolio, JSON.stringify(repeated));
  const rest = await orders.acted(auxiliary, loaded(await orders.read(auxiliary, order.id)), "recibir", { items: JSON.stringify([{ lineId: lineOf(order, screw.id).id, quantity: "12" }]), document: null });
  assert.equal(rest.state, "partial");
  const partly = await invoices.acted(auxiliary, second, "traerRecibido");
  assert.deepEqual(partly.lineIds.map(row => [row.productId, row.quantity]), [[screw.id, "12.000000"]], "only what arrived later");

  // Visibility: other branches see nothing; Consulta sees invoices without amounts.
  assert.equal((await invoices.read(at(admin, b), confirmed.id)).ok, false);
  const readable = await invoices.read(reader, confirmed.id);
  assert.ok(readable.ok && readable.values, JSON.stringify(readable));
  assert.ok(!JSON.stringify(readable.values).includes("656.80") && !JSON.stringify(readable.values).includes("unitPrice"), "amounts never reach Consulta");
  assert.equal((await invoices.save(reader, draftInvoice({ supplierFolio: "A-200" }))).ok, false);

  // The supplier's XML only proposes data: issuer, type and currency are checked; nothing is saved.
  const { invoiceFromXml } = await import("../src/modules/invoicing/lib/invoice-xml");
  const xml = (rfc: string, attributes = 'TipoDeComprobante="I" Moneda="MXN"') => `<cfdi:Comprobante xmlns:cfdi="http://www.sat.gob.mx/cfd/4" Version="4.0" Serie="B" Folio="7" Fecha="2026-12-22T09:00:00" SubTotal="100" Total="116" ${attributes}><cfdi:Emisor Rfc="${rfc}"/><cfdi:Complemento><tfd:TimbreFiscalDigital UUID="aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee"/></cfdi:Complemento></cfdi:Comprobante>`;
  const fromXml = (who: typeof admin, text: string) => withActor(who, () => prisma.$transaction(tx => invoiceFromXml(tx, who, order.id, text), { isolationLevel: "RepeatableRead" }));
  const proposed = await fromXml(auxiliary, xml("PRO010101AB1"));
  assert.deepEqual([proposed.supplierFolio, proposed.uuid, proposed.invoiceDate, proposed.supplierTotal, proposed.warnings], ["B-7", "AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE", "2026-12-22", "116.00", []]);
  await assert.rejects(fromXml(auxiliary, xml("OTR010101AB1")), /no es el proveedor/);
  await assert.rejects(fromXml(auxiliary, xml("PRO010101AB1", 'TipoDeComprobante="E" Moneda="MXN"')), /nota de crédito/);
  await assert.rejects(fromXml(auxiliary, xml("PRO010101AB1", 'TipoDeComprobante="I" Moneda="USD"')), /sólo se registran facturas en MXN/);
  await assert.rejects(fromXml(reader, xml("PRO010101AB1")), "Consulta does not register invoices");
  assert.equal(await prisma.invoicingSupplierinvoice.count({ where: { uuid: { not: null } } }), 0, "reading the XML saves nothing");

  // Payments: Auxiliar prepares, Administrador confirms; each one lowers the balance of its invoices.
  const payment = (patch: object = {}) => ({ ...defaults("invoicing.supplierpayment"), companyId: a.id, supplierId: supplier.id, paymentDate: "2026-12-21", amount: "500", ...patch });
  const paymentLine = (patch: object) => { const row = defaults("invoicing.supplierpaymentline"); delete row.paymentId; return { ...row, ...patch }; };
  const first = await payments.acted(auxiliary, await payments.saved(auxiliary, payment({ state: "confirmed" })), "traerPendientes");
  assert.match(String(first.name), /^PP-000001$/);
  assert.deepEqual([first.state, first.amount, first.allocatedTotal, first.lineIds.map(row => [row.invoiceId, row.amount, row.invoiceBalance])], ["draft", "500.00", "500.00", [[confirmed.id, "500.00", "656.80"]]], "a given amount is spread over the oldest invoices");
  assert.equal((await payments.save(auxiliary, { ...first, lineIds: [{ ...first.lineIds[0], amount: "700" }] })).ok, false, "never above the balance");
  assert.equal((await payments.save(auxiliary, payment({ supplierId: stranger.id, lineIds: [paymentLine({ invoiceId: confirmed.id, amount: "1" })] }))).ok, false, "only invoices of the same supplier");
  assert.equal((await payments.save(auxiliary, payment({ lineIds: [paymentLine({ invoiceId: second.id, amount: "1" })] }))).ok, false, "only confirmed invoices");
  assert.equal((await payments.act(auxiliary, first, "confirmar")).ok, false, "Auxiliar does not confirm");
  const unbalanced = await payments.saved(auxiliary, { ...first, amount: "600" });
  const mismatch = await payments.act(admin, unbalanced, "confirmar");
  assert.ok(!mismatch.ok && mismatch.fieldErrors?.amount, "the payment must equal what it applies");
  const paid1 = await payments.acted(admin, await payments.saved(auxiliary, { ...unbalanced, amount: "500" }), "confirmar");
  assert.equal(paid1.state, "confirmed");
  const afterFirst = await current(confirmed.id);
  assert.deepEqual([afterFirst.paidAmount, afterFirst.balance, afterFirst.paymentState], ["500.00", "156.80", "partial"]);
  assert.equal((await payments.save(auxiliary, { ...paid1, amount: "1" })).ok, false, "a confirmed payment is fixed");
  const blocked = await invoices.act(admin, afterFirst, "cancelarConfirmada", { reason: "x" });
  assert.ok(!blocked.ok && /pagos confirmados/.test(blocked.error), "an invoice with payments is not cancelled");

  // Two payments of the whole balance at once: only one is confirmed.
  const rest1 = await payments.acted(auxiliary, await payments.saved(auxiliary, payment({ amount: "0" })), "traerPendientes");
  const rest2 = await payments.acted(auxiliary, await payments.saved(auxiliary, payment({ amount: "0" })), "traerPendientes");
  assert.deepEqual([rest1.amount, rest1.lineIds[0].amount], ["156.80", "156.80"], "without an amount, everything pending is paid");
  const race = await Promise.all([rest1, rest2].map(record => payments.act(admin, record, "confirmar")));
  assert.equal(race.filter(result => result.ok).length, 1, JSON.stringify(race));
  const settled = await current(confirmed.id);
  assert.deepEqual([settled.paidAmount, settled.balance, settled.paymentState], ["656.80", "0.00", "paid"]);
  const nothingDue = await payments.act(auxiliary, await payments.saved(auxiliary, payment()), "traerPendientes");
  assert.ok(!nothingDue.ok && /no tiene facturas/.test(nothingDue.error), JSON.stringify(nothingDue));

  // Consulta sees payments without amounts; another branch sees nothing.
  const readablePayment = await withActor(reader, () => modelService("invoicing.supplierpayment").read(prisma, reader, paid1.id));
  assert.ok(readablePayment.ok && !JSON.stringify(readablePayment.values).includes("500.00"), "amounts never reach Consulta");
  assert.equal((await withActor(at(admin, b), () => modelService("invoicing.supplierpayment").read(prisma, at(admin, b), paid1.id))).ok, false);

  // Cancelling a confirmed payment gives the balance back.
  const winner = race[0].ok ? rest1 : rest2;
  const latest = async (id: string) => loaded(await withActor(admin, () => modelService("invoicing.supplierpayment").read(prisma, admin, id)));
  assert.equal((await payments.act(auxiliary, await latest(winner.id), "cancelarConfirmado", { reason: "x" })).ok, false);
  await payments.acted(admin, await latest(winner.id), "cancelarConfirmado", { reason: "Rebotado" });
  await payments.acted(admin, await latest(paid1.id), "cancelarConfirmado", { reason: "Error de captura" });
  const reopened = await current(confirmed.id);
  assert.deepEqual([reopened.paidAmount, reopened.balance, reopened.paymentState], ["0.00", "656.80", "pending"]);

  // Cancelling frees the quantities and the folio.
  assert.equal((await invoices.act(auxiliary, reopened, "cancelarConfirmada", { reason: "x" })).ok, false);
  await invoices.acted(admin, reopened, "cancelarConfirmada", { reason: "Factura sustituida" });
  const freed = await invoices.acted(auxiliary, loaded(await invoices.read(auxiliary, partly.id)), "traerRecibido");
  assert.deepEqual(freed.lineIds.map(row => [row.productId, row.quantity]).sort(), [[freight.id, "1.000000"], [screw.id, "60.000000"]].sort());
  assert.ok((await invoices.save(auxiliary, draftInvoice({ supplierFolio: "A-100" }))).ok, "a cancelled invoice's folio can be used again");
  assert.equal(await prisma.inventoryMovement.count(), 2, "invoices never move stock");

  // Customer invoices: only what was delivered, at the order's price; Auxiliar confirms, Administrador cancels.
  const month = await prisma.directoryPaymentterm.create({ data: { name: "30 días", days: 30 } });
  const customer = await prisma.directoryPartner.create({ data: { name: "Cliente", partnerType: "company", isCustomer: true, customerPaymentTermId: month.id, customerCreditLimit: "100000" } });
  const shelf = await prisma.inventoryLocation.create({ data: { name: "Existencias", type: "internal", companyId: a.id, warehouseId: warehouse.id } });
  const clients = await prisma.inventoryLocation.create({ data: { name: "Clientes", type: "customer", companyId: a.id } });
  await prisma.inventoryStock.create({ data: { productId: screw.id, locationId: shelf.id, companyId: a.id, quantity: "50", forecast: "50" } });
  await prisma.inventoryOperationtype.create({ data: { name: "Entregas", code: "ENT", type: "delivery", companyId: a.id, warehouseId: warehouse.id, sourceLocationId: shelf.id, destinationLocationId: clients.id } });
  await prisma.productProductSaleTaxIdsLink.create({ data: { sourceId: screw.id, targetId: vat.id } });
  const sales = service("sales.order"), bills = service("invoicing.customerinvoice");
  const saleLine = (patch: object) => { const row = defaults("sales.orderline"); delete row.orderId; return { ...row, packagingId: null, uomId: unit.id, ...patch }; };
  const sale = await sales.acted(auxiliary, await sales.saved(auxiliary, { ...defaults("sales.order"), customerId: customer.id, companyId: a.id, warehouseId: warehouse.id, paymentMode: "credit", lineIds: [
    saleLine({ productId: screw.id, packagingId: box.id, quantity: "2", unitPrice: "240", discount: "10" }), saleLine({ productId: freight.id, quantity: "1", unitPrice: "100" }),
  ] }), "confirmar");
  const bill = (patch: object = {}) => ({ ...defaults("invoicing.customerinvoice"), companyId: a.id, orderId: sale.id, customerId: customer.id, invoiceDate: "2026-12-21", ...patch });
  assert.equal((await bills.save(auxiliary, bill())).ok, false, "nothing was delivered yet");
  const sent = await sales.acted(auxiliary, sale, "entregar", { items: JSON.stringify([{ lineId: lineOf(sale, screw.id).id, quantity: "10" }]), document: null });
  assert.equal(sent.state, "partial");
  const opened = await bills.saved(auxiliary, bill({ customerId: stranger.id, paymentDays: 5, state: "confirmed", balance: "9" }));
  assert.deepEqual([opened.name, opened.customerId, opened.paymentDays, opened.paymentMode, opened.state, opened.balance], ["FC-000001", customer.id, 30, "credit", "draft", "0.00"], "the server copies the order");
  const billed = await bills.acted(auxiliary, opened, "traerEntregado");
  assert.deepEqual(billed.lineIds.map(row => [row.productId, row.quantity, row.unitPrice, row.discount, row.subtotal]), [[screw.id, "10.000000", "20.000000", "10.00", "180.00"]]);
  assert.deepEqual([billed.subtotal, billed.taxTotal, billed.total], ["180.00", "28.80", "208.80"]);
  assert.equal((await bills.save(auxiliary, { ...billed, lineIds: [{ ...billed.lineIds[0], quantity: "11" }] })).ok, false, "never more than delivered");
  const cheap = await bills.saved(auxiliary, { ...billed, lineIds: [{ ...billed.lineIds[0], unitPrice: "1", discount: "99" }] });
  assert.equal(cheap.total, "208.80", "price and discount are the order's");
  assert.equal((await bills.act(reader, cheap, "confirmar")).ok, false, "Consulta does not confirm");
  const owed = await bills.acted(auxiliary, cheap, "confirmar");
  assert.deepEqual([owed.state, owed.dueDate, owed.paidAmount, owed.balance, owed.paymentState], ["confirmed", "2027-01-20", "0.00", "208.80", "pending"]);
  assert.equal((await bills.save(auxiliary, { ...owed, balance: "0", paymentState: "paid" })).ok, false);
  const fiscal = await bills.saved(auxiliary, { ...owed, uuid: "aaaaaaaa-bbbb-cccc-dddd-ffffffffffff" });
  assert.equal(fiscal.uuid, "AAAAAAAA-BBBB-CCCC-DDDD-FFFFFFFFFFFF", "the fiscal folio is captured after confirming");
  const hidden = await bills.read(reader, fiscal.id);
  assert.ok(hidden.ok && hidden.values && !JSON.stringify(hidden.values).includes("208.80") && !JSON.stringify(hidden.values).includes("unitPrice"), "amounts never reach Consulta");
  assert.equal((await bills.read(at(admin, b), fiscal.id)).ok, false, "other branches do not see it");
  // Two drafts of the same pending quantity: only one keeps it.
  const spare = await Promise.all([bills.saved(auxiliary, bill()), bills.saved(auxiliary, bill())]);
  assert.equal((await bills.act(auxiliary, spare[0], "traerEntregado")).ok, false, "everything delivered is invoiced");
  await sales.acted(auxiliary, loaded(await sales.read(auxiliary, sale.id)), "entregar", { items: JSON.stringify([{ lineId: lineOf(sale, screw.id).id, quantity: "14" }, { lineId: lineOf(sale, freight.id).id, quantity: "1" }]), document: null });
  const both = await Promise.all(spare.map(record => bills.act(auxiliary, record, "traerEntregado")));
  assert.equal(both.filter(result => result.ok).length, 1, JSON.stringify(both));
  assert.equal((await bills.act(auxiliary, fiscal, "cancelarConfirmada", { reason: "x" })).ok, false, "only Administrador cancels a confirmed invoice");
  const voided = await bills.acted(admin, fiscal, "cancelarConfirmada", { reason: "Error" });
  assert.deepEqual([voided.state, voided.balance], ["cancelled", "0.00"]);
  const loser = loaded(await bills.read(auxiliary, spare[both[0].ok ? 1 : 0].id));
  assert.deepEqual((await bills.acted(auxiliary, loser, "traerEntregado")).lineIds.map(row => row.quantity), ["10.000000"], "cancelling frees its quantities");

  // Collections: Auxiliar confirms, Administrador cancels; credit follows what is really owed.
  const receipts = service("invoicing.customerpayment");
  const { customerCredit, needsAuthorization } = await import("../src/modules/sales/lib/credit");
  const credit = () => prisma.$transaction(tx => customerCredit(tx, customer.id));
  const orderOf = async () => loaded(await sales.read(admin, sale.id));
  const drafts = await prisma.invoicingCustomerinvoice.findMany({ where: { orderId: sale.id, state: "draft" }, select: { id: true } });
  assert.equal((await orderOf()).total, "601.12");
  assert.deepEqual([(await credit()).used, (await orderOf()).invoiceBalance], ["601.12", "0.00"], "a cancelled invoice owes nothing, the order still does");
  const open: Saved[] = [];
  for (const { id } of drafts) open.push(await bills.acted(auxiliary, loaded(await bills.read(auxiliary, id)), "confirmar"));
  assert.deepEqual([(await credit()).used, (await orderOf()).invoiceBalance, (await orderOf()).firstDueDate], ["601.12", "601.12", "2027-01-20"], "invoicing does not count twice");
  const receipt = (patch: object = {}) => ({ ...defaults("invoicing.customerpayment"), companyId: a.id, customerId: customer.id, paymentDate: "2026-12-22", amount: "0", ...patch });
  assert.equal((await receipts.save(auxiliary, receipt({ customerId: supplier.id }))).ok, false, "only from customers");
  const partialReceipt = await receipts.acted(auxiliary, await receipts.saved(auxiliary, receipt({ amount: "101.12" })), "traerPendientes");
  assert.deepEqual([partialReceipt.name, partialReceipt.allocatedTotal], ["CB-000001", "101.12"]);
  assert.equal((await credit()).used, "601.12", "a draft collects nothing");
  assert.equal((await receipts.act(reader, partialReceipt, "confirmar")).ok, false);
  const collected = await receipts.acted(auxiliary, partialReceipt, "confirmar");
  let state = await orderOf();
  assert.deepEqual([(await credit()).used, state.collectedAmount, state.invoiceBalance, state.collectionState], ["500.00", "101.12", "500.00", "partial"], "each collection releases credit");
  assert.equal((await sales.save(admin, { ...state, collectedAmount: "601.12", collectionState: "paid" })).ok, false, "nobody types what was collected");
  const touched = loaded(await bills.read(admin, String(collected.lineIds[0].invoiceId)));
  assert.equal((await bills.act(admin, touched, "cancelarConfirmada", { reason: "x" })).ok, false, "an invoice with collections is not cancelled");
  // The rest twice at once: only one is confirmed.
  const halves = [await receipts.acted(auxiliary, await receipts.saved(auxiliary, receipt()), "traerPendientes"), await receipts.acted(auxiliary, await receipts.saved(auxiliary, receipt()), "traerPendientes")];
  assert.equal(halves[0].amount, "500.00", "without an amount, everything pending");
  const attempts = await Promise.all(halves.map(record => receipts.act(auxiliary, record, "confirmar")));
  assert.equal(attempts.filter(result => result.ok).length, 1, JSON.stringify(attempts));
  state = await orderOf();
  assert.deepEqual([(await credit()).used, state.collectionState, state.firstDueDate], ["0.00", "paid", null]);
  // Cancelling the collection owes again; an overdue invoice needs an authorization.
  assert.equal((await receipts.act(auxiliary, collected, "cancelarConfirmado", { reason: "x" })).ok, false, "only Administrador");
  await receipts.acted(admin, collected, "cancelarConfirmado", { reason: "Rebotado" });
  assert.deepEqual([(await credit()).used, (await credit()).overdue], ["101.12", false]);
  const next = { paymentMode: "credit", customerId: customer.id, total: "1" };
  assert.equal(await prisma.$transaction(tx => needsAuthorization(next, { tx })), null);
  await prisma.salesOrder.update({ where: { id: sale.id }, data: { firstDueDate: new Date("2026-01-01") } });
  assert.equal(await prisma.$transaction(tx => needsAuthorization(next, { tx })), "overdue");
  assert.equal(await prisma.$transaction(tx => needsAuthorization({ ...next, paymentMode: "cash" }, { tx })), null, "cash is always sold");
  const secret = await receipts.read(reader, collected.id);
  assert.ok(secret.ok && !JSON.stringify(secret.values).includes("101.12"), "amounts never reach Consulta");
  assert.equal((await receipts.read(at(admin, b), collected.id)).ok, false);

  // Stamping: one configuration per parent company, only for Administrador; the token is never stored.
  const stamping = service("invoicing.stamping");
  const config = await stamping.saved(admin, { ...defaults("invoicing.stamping"), rfc: " aaa010101aaa ", fiscalRegime: "601", zipCode: "44100" });
  assert.deepEqual([config.provider, config.environment, config.rfc], ["sw", "test", "AAA010101AAA"]);
  assert.equal((await stamping.save(admin, { ...defaults("invoicing.stamping") })).ok, false, "only one per parent company");
  assert.equal((await stamping.save(admin, { ...config, fiscalRegime: "60" })).ok, false);
  assert.equal((await stamping.read(at(admin, b), config.id)).ok, true, "its branches share it");
  await assert.rejects(async () => { const result = await stamping.read(auxiliary, config.id); assert.ok(result.ok); }, "Auxiliar does not open it");

  // Stamping an invoice, with a simulated provider: no network and no real stamp.
  const { stampInvoice, stampedXml, printableCfdi } = await import("../src/modules/invoicing/lib/stamping");
  const target = String(collected.lineIds[0].invoiceId), stampId = "2CA12FD1-5224-4522-9997-9BA3ED31C4BE";
  let answer: () => Promise<Response> = async () => { throw new Error("not expected"); };
  const requests: { customId: string | null; body: string }[] = [];
  const fetcher = (async (_url: string, init: RequestInit) => { requests.push({ customId: new Headers(init.headers).get("customid"), body: String(init.body) }); return answer(); }) as unknown as typeof fetch;
  const stampAs = (who: typeof admin, id = target) => withActor(who, () => stampInvoice(prisma, who, id, { env: { SW_SAPIEN_TEST_TOKEN: "fixture" }, fetcher }));
  const respond = (status: number, body: unknown) => { answer = async () => new Response(JSON.stringify(body), { status }); };
  const billOf = async () => loaded(await bills.read(admin, target));
  await assert.rejects(stampAs(auxiliary), /RFC del cliente.*Clave SAT del producto/, "everything missing is listed");
  assert.deepEqual([requests.length, (await billOf()).stampState], [0, "none"], "nothing is sent while something is missing");
  await prisma.invoicingStamping.updateMany({ data: { legalName: "ESCUELA KEMPER URGATE", rfc: "EKU9003173C9" } });
  await prisma.directoryPartner.update({ where: { id: customer.id }, data: { vat: "URE180429TM6", fiscalName: "UNIVERSIDAD ROBOTICA ESPAÑOLA", zipNumber: "65000", fiscalRegime: "r601", cfdiUse: "G03" } });
  await prisma.productProduct.updateMany({ data: { satCode: "31161500" } });
  await prisma.productUom.updateMany({ data: { satCode: "H87" } });
  await assert.rejects(stampAs(reader), "Consulta does not stamp");
  await assert.rejects(stampAs(at(admin, b)), "another branch does not stamp it");
  respond(400, { status: "error", message: "CFDI40147", data: null });
  assert.deepEqual([(await stampAs(auxiliary)).stamped, (await billOf()).stampState], [false, "none"], "a refusal lets the data be corrected");
  // Without an answer the same voucher is repeated with the same ID.
  answer = async () => { throw new Error("offline"); };
  assert.equal((await stampAs(auxiliary)).stamped, false);
  let waiting = await billOf();
  assert.equal(waiting.stampState, "pending");
  assert.equal((await bills.act(admin, waiting, "cancelarConfirmada", { reason: "x" })).ok, false, "not cancelled while the result is unknown");
  assert.equal((await bills.act(admin, waiting, "descartarTimbrado", { reason: "x" })).ok, false, "it can still be repeated safely");
  assert.equal((await bills.save(admin, { ...waiting, stampState: "stamped" })).ok, false, "nobody types the stamp");
  respond(400, { status: "error", message: "307. El comprobante contiene un timbre previo.", data: { uuid: stampId, cfdi: "<cfdi:Comprobante/>", qrCode: "aaaa" } });
  const twice = await Promise.allSettled([stampAs(auxiliary), stampAs(admin)]);
  assert.ok(twice.some(result => result.status === "fulfilled" && result.value.stamped), JSON.stringify(twice));
  const [, unanswered, resent] = requests;
  assert.deepEqual(resent, unanswered, "the repeated attempt is identical");
  assert.notEqual(requests[0].customId, unanswered.customId, "a corrected voucher is a new attempt");
  waiting = await billOf();
  assert.deepEqual([waiting.stampState, waiting.uuid, await prisma.invoicingCustomerstamp.count({ where: { invoiceId: target, state: "stamped" } })], ["stamped", stampId, 1]);
  await assert.rejects(stampAs(auxiliary), /ya tiene folio fiscal/);
  assert.equal((await bills.save(admin, { ...waiting, uuid: null })).ok, false, "the fiscal folio is fixed");
  assert.equal((await bills.act(admin, waiting, "cancelarConfirmada", { reason: "x" })).ok, false, "a stamped invoice is still valid at the SAT");
  const seen = <T,>(who: typeof admin, run: (tx: Parameters<typeof stampedXml>[0]) => Promise<T>) => withActor(who, () => prisma.$transaction(run));
  assert.equal((await seen(auxiliary, tx => stampedXml(tx, auxiliary, target)))?.xml, "<cfdi:Comprobante/>");
  assert.equal(await seen(reader, tx => stampedXml(tx, reader, target)), null, "the XML has amounts");
  const paper = await seen(auxiliary, tx => printableCfdi(tx, auxiliary, target));
  assert.deepEqual([paper?.test, paper?.voucher.MetodoPago, paper?.voucher.Total], [true, "PPD", waiting.total]);
  assert.equal((await service("invoicing.customerstamp").read(auxiliary, String((await prisma.invoicingCustomerstamp.findFirstOrThrow()).id))).ok, false, "no group opens the attempts");

  // Cancelling at the SAT: requested by Administrador, final only when the SAT says so.
  const { syncCancellation } = await import("../src/modules/invoicing/lib/stamping");
  const substituteId = "3CA12FD1-5224-4522-9997-9BA3ED31C4BE", calls: string[] = [];
  let cancelAnswer: () => Response = () => { throw new Error("offline"); }, sat = "";
  const cancelFetcher = (async (url: string) => { calls.push(url); return url.includes("/cancel/") ? cancelAnswer() : new Response(sat); }) as unknown as typeof fetch;
  const syncAs = (who: typeof admin) => withActor(who, () => syncCancellation(prisma, who, target, { env: { SW_SAPIEN_TEST_TOKEN: "fixture" }, fetcher: cancelFetcher }));
  const folio = (code: string) => { cancelAnswer = () => new Response(JSON.stringify({ status: "success", data: { acuse: "<Acuse/>", uuid: { [stampId]: code } } })); };
  const askSat = async (satReason: string, who = admin) => bills.act(who, await billOf(), "cancelarAnteSat", { satReason, reason: "Datos equivocados" });
  assert.equal((await askSat("s02", auxiliary)).ok, false, "only Administrador requests it");
  assert.equal((await askSat("s02")).ok, false, "an invoice with collections is not cancelled");
  for (const row of await prisma.invoicingCustomerpayment.findMany({ where: { state: "confirmed" }, select: { id: true } })) await receipts.acted(admin, loaded(await receipts.read(admin, row.id)), "cancelarConfirmado", { reason: "Cancelar factura" });
  await assert.rejects(syncAs(admin), /no tiene una cancelación/);
  assert.equal((await askSat("s01")).ok, false, "reason 01 needs the substitute");
  // The substitute takes the quantities of the invoice it replaces, once.
  assert.equal((await bills.save(auxiliary, bill({ replacesId: voided.id }))).ok, false, "only a valid stamped invoice is replaced");
  const correct = await bills.acted(auxiliary, await bills.saved(auxiliary, bill({ replacesId: target })), "traerEntregado");
  assert.equal(correct.total, (await billOf()).total);
  const again = await bills.saved(auxiliary, bill({ replacesId: target }));
  assert.equal((await bills.act(auxiliary, again, "traerEntregado")).ok, false, "a second substitute has nothing left");
  await bills.acted(auxiliary, correct, "confirmar");
  respond(200, { status: "success", data: { uuid: substituteId, cfdi: "<cfdi:Comprobante/>", selloCFDI: "xxxxxxxxuDu8/g==" } });
  assert.equal((await stampAs(auxiliary, correct.id)).stamped, true);
  assert.equal(JSON.parse(requests.at(-1)!.body).CfdiRelacionados[0].CfdiRelacionado[0].UUID, stampId);
  assert.equal((await askSat("s02")).ok, false, "a replaced invoice uses reason 01");
  await prisma.invoicingCustomerstamp.updateMany({ where: { invoiceId: target, state: "stamped" }, data: { stampData: JSON.stringify({ selloCFDI: "yyyyyyyyuDu8/g==" }) } });
  assert.ok((await askSat("s01")).ok);
  assert.equal((await billOf()).stampState, "cancelling");
  const late = await receipts.acted(auxiliary, await receipts.saved(auxiliary, receipt()), "traerPendientes");
  assert.equal((await receipts.act(auxiliary, late, "confirmar")).ok, false, "nothing is collected while it is being cancelled");
  assert.equal((await syncAs(auxiliary)).status, "pending", "without an answer it stays in process");
  assert.ok(calls[0].endsWith(`/cfdi33/cancel/EKU9003173C9/${stampId}/01/${substituteId}`), calls[0]);
  folio("205");
  assert.equal((await syncAs(auxiliary)).status, "refused");
  assert.equal((await billOf()).stampState, "stamped", "a refused request leaves it valid");
  assert.ok((await askSat("s01")).ok);
  folio("201"); sat = "<a:Estado>Vigente</a:Estado><a:EstatusCancelacion>En proceso</a:EstatusCancelacion>";
  assert.deepEqual([(await syncAs(auxiliary)).status, (await billOf()).state], ["pending", "confirmed"], "the customer has not accepted yet");
  const sentRequests = calls.filter(url => url.includes("/cancel/")).length;
  sat = "<a:Estado>Cancelado</a:Estado><a:EstatusCancelacion>Cancelado con aceptación</a:EstatusCancelacion>";
  assert.equal((await syncAs(auxiliary)).status, "cancelled");
  assert.equal(calls.filter(url => url.includes("/cancel/")).length, sentRequests, "a received request is only followed");
  const final = await billOf();
  assert.deepEqual([final.state, final.stampState, final.balance, final.cancelReason], ["cancelled", "cancelled", "0.00", "Datos equivocados"]);
  assert.equal((await prisma.invoicingCustomerstamp.findFirstOrThrow({ where: { invoiceId: target, state: "stamped" } })).cancelReceipt, "<Acuse/>");
  assert.equal((await orderOf()).invoiceBalance, "601.12", "only the substitute is owed");

  // Payment complement: only credit invoices already stamped, in the order they were collected.
  const { stampPayment, syncPaymentCancellation, printablePayment } = await import("../src/modules/invoicing/lib/stamping");
  const options = { env: { SW_SAPIEN_TEST_TOKEN: "fixture" }, fetcher }, repId = (digit: string) => `${digit}CA12FD1-5224-4522-9997-9BA3ED31C4BE`;
  const complementAs = (who: typeof admin, id: string) => withActor(who, () => stampPayment(prisma, who, id, options));
  const receiptOf = async (id: string) => loaded(await receipts.read(admin, id));
  const debt = async () => String(loaded(await bills.read(admin, correct.id)).balance);
  const collect = async (amount: string, patch: object = {}) => {
    const draft = await receipts.saved(auxiliary, receipt({ amount, paymentForm: "p03", ...patch }));
    const line = { ...defaults("invoicing.customerpaymentline"), invoiceId: correct.id, amount };
    delete (line as Record<string, unknown>).paymentId;
    return receipts.acted(auxiliary, await receipts.saved(auxiliary, { ...draft, lineIds: [line] }), "confirmar");
  };
  const unpaid = await debt();
  const repOne = await collect("40.00"), repTwo = await collect("30.00", { paymentForm: "p28" });
  assert.deepEqual([repOne.stampState, repTwo.method], ["none", "card"], "the SAT key decides the way of paying");
  await assert.rejects(complementAs(auxiliary, repTwo.id), /Primero timbra el complemento de CB-/, "in order");
  await assert.rejects(complementAs(reader, repOne.id), "Consulta does not stamp");
  assert.equal((await receipts.save(admin, { ...repOne, stampState: "stamped" })).ok, false, "nobody types the stamp");
  const relatedOf = (body: string) => { const node = JSON.parse(body).Complemento.Any[0]["Pago20:Pagos"].Pago[0].DoctoRelacionado[0]; return [node.IdDocumento, node.NumParcialidad, node.ImpSaldoAnt, node.ImpPagado]; };
  const seal = (digit: string) => respond(200, { status: "success", data: { uuid: repId(digit), cfdi: "<cfdi:Comprobante/>", selloCFDI: "zzzzzzzzuDu8/g==" } });
  seal("4");
  assert.equal((await complementAs(auxiliary, repOne.id)).stamped, true);
  assert.deepEqual(relatedOf(requests.at(-1)!.body), [substituteId, "1", unpaid, "40.00"]);
  seal("5");
  assert.equal((await complementAs(auxiliary, repTwo.id)).stamped, true);
  assert.deepEqual(relatedOf(requests.at(-1)!.body), [substituteId, "2", (Number(unpaid) - 40).toFixed(2), "30.00"]);
  const stampedFirst = await receiptOf(repOne.id);
  assert.deepEqual([stampedFirst.stampState, stampedFirst.uuid], ["stamped", repId("4")]);
  assert.equal((await receipts.act(admin, stampedFirst, "cancelarConfirmado", { reason: "x" })).ok, false, "a stamped collection is cancelled at the SAT");
  assert.equal((await seen(auxiliary, tx => printablePayment(tx, auxiliary, repOne.id)))?.voucher.Total, "0");
  assert.equal(await seen(reader, tx => printablePayment(tx, reader, repOne.id)), null);
  // Its cancellation gives the balance back only when the SAT confirms it.
  const syncRep = () => withActor(auxiliary, () => syncPaymentCancellation(prisma, auxiliary, repOne.id, { ...options, fetcher: cancelFetcher }));
  assert.equal((await receipts.act(auxiliary, stampedFirst, "cancelarAnteSat", { satReason: "s02", reason: "Rebotado" })).ok, false, "only Administrador");
  assert.ok((await receipts.act(admin, stampedFirst, "cancelarAnteSat", { satReason: "s02", reason: "Rebotado" })).ok);
  cancelAnswer = () => new Response(JSON.stringify({ status: "success", data: { acuse: "<Acuse/>", uuid: { [repId("4")]: "201" } } }));
  sat = "<a:Estado>Vigente</a:Estado><a:EstatusCancelacion>En proceso</a:EstatusCancelacion>";
  const before = await debt();
  assert.deepEqual([(await syncRep()).status, await debt()], ["pending", before], "still collected");
  sat = "<a:Estado>Cancelado</a:Estado><a:EstatusCancelacion>Plazo vencido</a:EstatusCancelacion>";
  assert.equal((await syncRep()).status, "cancelled");
  const undone = await receiptOf(repOne.id);
  assert.deepEqual([undone.state, undone.stampState, undone.cancelReason, await debt()], ["cancelled", "cancelled", "Rebotado", (Number(before) + 40).toFixed(2)]);
  const repThree = await collect("40.00");
  seal("6");
  assert.equal((await complementAs(auxiliary, repThree.id)).stamped, true);
  assert.deepEqual(relatedOf(requests.at(-1)!.body), [substituteId, "3", (Number(unpaid) - 30).toFixed(2), "40.00"], "a valid number is not repeated");

  console.log("Facturación: facturas de proveedor, copia de la orden, lo recibido sin duplicar, diferencias, confirmación, permisos y cancelación XML, pagos, saldos y cancelaciones comprobados; facturas de cliente, cobros, crédito y configuración, timbrado, complemento de pago y cancelación simulados, en un esquema temporal.");
} finally {
  await prisma.$disconnect();
  await shared?.$disconnect();
  if (created) {
    assert.match(schema, /^invoicing_test_[a-f0-9]{16}$/);
    await database.query(`DROP SCHEMA "${schema}" CASCADE`);
  }
  await database.end();
  if (previousConnection === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = previousConnection;
}
