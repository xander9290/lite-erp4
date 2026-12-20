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
    await prisma.accessUserGroup.createMany({ data: [`invoicing.${group}`, purchase, "inventory.auxiliar", "product.read", "company.read", "directory.read"].map(groupId => ({ userId: user.id, groupId })) });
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
  console.log("Facturación: facturas de proveedor, copia de la orden, lo recibido sin duplicar, diferencias, confirmación, permisos y cancelación XML, pagos, saldos y cancelaciones comprobados en un esquema temporal.");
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
