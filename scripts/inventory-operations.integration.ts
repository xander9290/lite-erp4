import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { parse } from "dotenv";
import { Client } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import type { ModelActor } from "../src/lib/orm/context";
import { receivedLines, review, reviewDraft } from "./inventory-review";

// Own random schema only. No application tables, migrations, credentials or assignments are changed.
const variables = parse(await readFile(".env.local"));
const connectionString = process.env.DATABASE_URL ?? variables.DATABASE_URL;
assert.ok(connectionString, "Configura la base de desarrollo.");
const schema = `inventory_flow_test_${randomBytes(8).toString("hex")}`;
const previousConnection = process.env.DATABASE_URL;
const url = new URL(connectionString); url.searchParams.set("schema", schema);
process.env.DATABASE_URL = url.toString();
const database = new Client({ connectionString });
const clientErrors: string[] = [];
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }, { schema }), log: [{ level: "error", emit: "event" }] });
prisma.$on("error", event => { clientErrors.push(event.message); if (clientErrors.length > 3) clientErrors.shift(); });
let shared: PrismaClient | undefined, created = false;
// The policy flows create Recepción themselves and prove its absence first; the core scenarios start with it configured.
const coreScenarios = ["--core-only", "--transfers-only", "--quarantine-only", "--returns-only", "--completion-only"].some(flag => process.argv.includes(flag));
type Doc = Record<string, unknown> & { id: string; revision: string; lineIds: Record<string, unknown>[] };
try {
  const diff = spawnSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "diff", "--config", "prisma7.config.ts", "--from-empty", "--to-schema", "prisma/models", "--script"], { encoding: "utf8", env: { ...process.env, DATABASE_URL: connectionString } });
  assert.equal(diff.status, 0, "No se pudo generar el esquema temporal.");
  const sql = diff.stdout.replace(/^CREATE SCHEMA IF NOT EXISTS "public";\s*/m, "");
  assert.doesNotMatch(sql, /\bCREATE SCHEMA\b|"public"\./i);
  await database.connect();
  await database.query(`CREATE SCHEMA "${schema}"`); created = true;
  await database.query(`SET search_path TO "${schema}"`);
  await database.query(sql);
  const migration = await readFile("prisma/migrations/20261206120000_inventory_operations/migration.sql", "utf8");
  const checks = migration.slice(migration.indexOf("-- Inventory consistency checks:"));
  assert.ok(checks.startsWith("-- Inventory consistency checks:"));
  await database.query(checks);
  const openingMigration = await readFile("prisma/migrations/20261207120100_inventory_openings/migration.sql", "utf8");
  const openingChecks = openingMigration.slice(openingMigration.indexOf("-- Opening consistency checks"), openingMigration.lastIndexOf("COMMIT;"));
  assert.ok(openingChecks.startsWith("-- Opening consistency checks"));
  await database.query(openingChecks);
  const countMigration = await readFile("prisma/migrations/20261207130100_inventory_counts/migration.sql", "utf8");
  const countChecks = countMigration.slice(countMigration.indexOf("-- Count consistency checks:"), countMigration.lastIndexOf("COMMIT;"));
  assert.ok(countChecks.startsWith("-- Count consistency checks:"));
  await database.query(countChecks);
  const transferMigration = await readFile("prisma/migrations/20261209120100_inventory_branch_transfers/migration.sql", "utf8");
  const transferChecks = transferMigration.slice(transferMigration.indexOf("-- Transfer consistency checks:"), transferMigration.lastIndexOf("COMMIT;"));
  assert.ok(transferChecks.startsWith("-- Transfer consistency checks:"));
  await database.query(transferChecks);
  const resolutionMigration = await readFile("prisma/migrations/20261210120100_inventory_transit_resolutions/migration.sql", "utf8");
  const resolutionChecks = resolutionMigration.slice(resolutionMigration.indexOf("-- Resolution consistency checks:"), resolutionMigration.lastIndexOf("COMMIT;"));
  assert.ok(resolutionChecks.startsWith("-- Resolution consistency checks:"));
  await database.query(resolutionChecks);
  const quarantineMigration = await readFile("prisma/migrations/20261211120100_inventory_quarantine/migration.sql", "utf8");
  const quarantineChecks = quarantineMigration.slice(quarantineMigration.indexOf("-- Quarantine consistency checks:"), quarantineMigration.lastIndexOf("COMMIT;"));
  assert.ok(quarantineChecks.startsWith("-- Quarantine consistency checks:"));
  await database.query(quarantineChecks);
  const returnMigration = await readFile("prisma/migrations/20261212120100_inventory_stock_returns/migration.sql", "utf8");
  const returnChecks = returnMigration.slice(returnMigration.indexOf("-- Return consistency checks:"), returnMigration.lastIndexOf("COMMIT;"));
  await database.query(returnChecks);
  const completionMigration = await readFile("prisma/migrations/20261212130100_inventory_completion/migration.sql", "utf8");
  const completionChecks = completionMigration.slice(completionMigration.indexOf("-- Completion consistency checks:"), completionMigration.lastIndexOf("COMMIT;"));
  await database.query(completionChecks);
  const { modelService, withActor, getModuleModel } = await import("../src/lib/modules/registry");
  await database.query(await readFile("prisma/migrations/20261212160100_inventory_receiving_policy/migration.sql", "utf8"));
  const hierarchyMigration = await readFile("prisma/migrations/20261212170100_inventory_location_hierarchy/migration.sql", "utf8");
  const hierarchySafety = hierarchyMigration.slice(hierarchyMigration.indexOf("-- Hierarchy safety:"), hierarchyMigration.lastIndexOf("COMMIT;"));
  assert.ok(hierarchySafety.startsWith("-- Hierarchy safety:")); await database.query(hierarchySafety);
  const storageMigration = await readFile("prisma/migrations/20261213120000_inventory_storage_putaway/migration.sql", "utf8");
  const storageChecks = storageMigration.slice(storageMigration.indexOf("-- Storage consistency checks:"), storageMigration.lastIndexOf("COMMIT;"));
  assert.ok(storageChecks.startsWith("-- Storage consistency checks:")); await database.query(storageChecks);
  const replenishmentMigration = await readFile("prisma/migrations/20261214120000_inventory_replenishment/migration.sql", "utf8");
  await database.query(replenishmentMigration.slice(replenishmentMigration.indexOf("-- Replenishment consistency checks:"), replenishmentMigration.lastIndexOf("COMMIT;")));
  const requestMigration = await readFile("prisma/migrations/20261216120000_inventory_transfer_requests/migration.sql", "utf8");
  await database.query(requestMigration.slice(requestMigration.indexOf("-- Request consistency checks:"), requestMigration.lastIndexOf("COMMIT;")));
  shared = (await import("../src/lib/prisma")).prisma;
  const operation = modelService("inventory.operation"), lineService = modelService("inventory.operationline");
  const root = await prisma.companyCompany.create({ data: { name: "Matriz A", code: "MATA" } });
  const root2 = await prisma.companyCompany.create({ data: { name: "Matriz B", code: "MATB" } });
  const a = await prisma.companyCompany.create({ data: { name: "Sucursal A", code: "BR-A", parentId: root.id } });
  const b = await prisma.companyCompany.create({ data: { name: "Sucursal B", code: "BR-B", parentId: root.id } });
  const c = await prisma.companyCompany.create({ data: { name: "Sucursal C", code: "BR-C", parentId: root2.id } });
  async function actor(login: string, group: "admin" | "auxiliar" | "read", superuser = false): Promise<ModelActor> {
    const user = await prisma.user.create({ data: { login, name: login, password: "fixture-only", isAdmin: superuser } });
    await prisma.accessUserGroup.createMany({ data: [{ userId: user.id, groupId: `inventory.${group}` }, { userId: user.id, groupId: "product.read" }, { userId: user.id, groupId: "company.read" }] });
    await prisma.companyCoreUser.create({ data: { recordId: user.id, companyCoreUserCompanyIdsLinkSourceRecords: { create: [a, b, c].map(branch => ({ targetId: branch.id })) } } });
    return { id: user.id, sessionVersion: 0, company: { id: a.id, name: a.name, parentId: root.id } };
  }
  const admin = await actor("flow_admin", "admin", true), auxiliary = await actor("flow_aux", "auxiliar"), reader = await actor("flow_read", "read");
  const atB = { ...admin, company: { id: b.id, name: b.name, parentId: root.id } };
  const atC = { ...admin, company: { id: c.id, name: c.name, parentId: root2.id } };
  const uom = await prisma.productUom.create({ data: { name: "Pieza", code: "PC", quantityStep: "1" } });
  const product = await prisma.productProduct.create({ data: { name: "Producto", sku: "FLOW", type: "goods", uomId: uom.id } });
  async function locations(companyId: string, code: string) {
    const warehouse = await prisma.inventoryWarehouse.create({ data: { name: code, code, companyId } });
    const internal = await prisma.inventoryLocation.create({ data: { name: `${code} interna`, companyId, warehouseId: warehouse.id, type: "internal" } });
    const supplier = await prisma.inventoryLocation.create({ data: { name: `${code} proveedor`, companyId, type: "supplier" } });
    const customer = await prisma.inventoryLocation.create({ data: { name: `${code} cliente`, companyId, type: "customer" } });
    const receiving = coreScenarios ? await prisma.inventoryLocation.create({ data: { name: `${code} recepción`, companyId, warehouseId: warehouse.id, type: "receiving" } }) : internal;
    return { warehouse, internal, receiving, supplier, customer };
  }
  const la = await locations(a.id, "A"), lb = await locations(b.id, "B"), lc = await locations(c.id, "C"), la2 = await locations(a.id, "A2");
  async function operationType(loc: typeof la, type: "receipt" | "delivery" | "transfer" | "opening", policy: "ask" | "always" | "never" = "ask") {
    return prisma.inventoryOperationtype.create({ data: { name: `${loc.warehouse.code} ${type}`, code: `${type.slice(0, 3)}-${policy}`, companyId: loc.warehouse.companyId, warehouseId: loc.warehouse.id, type, backorderPolicy: policy,
      sourceLocationId: type === "opening" ? null : type === "receipt" ? loc.supplier.id : loc.internal.id,
      destinationLocationId: type === "delivery" ? loc.customer.id : type === "transfer" ? la2.internal.id : type === "receipt" ? loc.receiving.id : loc.internal.id,
    } });
  }
  const ra = await operationType(la, "receipt"), rb = await operationType(lb, "receipt"), rc = await operationType(lc, "receipt");
  const da = await operationType(la, "delivery"), transfer = await operationType(la, "transfer");
  function input(type: typeof ra, amount: string, cost: string | null = null, selected = product) {
    const line: Record<string, unknown> = { ...getModuleModel("inventory.operationline")!.entry.contract.createDefaults() };
    delete line.operationId;
    return { ...getModuleModel("inventory.operation")!.entry.contract.createDefaults(), operationTypeId: type.id, companyId: type.companyId, warehouseId: type.warehouseId, type: type.type,
      backorderPolicy: type.backorderPolicy, sourceLocationId: type.sourceLocationId, destinationLocationId: type.destinationLocationId,
      scheduledDate: "2026-12-10T18:00:00.000Z", documentDate: "2026-12-04",
      lineIds: [{ ...line, productId: selected.id, uomId: selected.uomId, plannedQuantity: amount, inputUnitCost: cost }],
    };
  }
  async function save(values: Record<string, unknown>, who = admin): Promise<Doc> {
    const result = await withActor(who, () => operation.save(prisma, who, values));
    assert.ok(result.ok, JSON.stringify(result.ok ? result : { ...result, clientErrors })); return result.values as Doc;
  }
  async function act(record: Doc, action: string, who = admin, params?: Record<string, unknown>): Promise<Doc> {
    const result = await withActor(who, () => operation.action(prisma, who, { id: record.id, revision: record.revision, action, ...(params ? { params } : {}) }));
    assert.ok(result.ok, JSON.stringify(result.ok ? result : { ...result, clientErrors })); return result.values as Doc;
  }
  async function rejected(record: Doc, action: string, who = admin) {
    const result = await operation.action(prisma, who, { id: record.id, revision: record.revision, action });
    assert.equal(result.ok, false, JSON.stringify(result));
  }
  async function actual(record: Doc, amounts: string[], who = admin) {
    return save({ ...record, lineIds: record.lineIds.map((line, index) => ({ ...line, doneQuantity: amounts[index] })) }, who);
  }
  async function full(type: typeof ra, amount: string, cost: string | null, who = admin, selected = product) {
    const draft = await save(input(type, amount, cost, selected), who);
    const scheduled = await act(draft, "programar", who);
    const done = await act(await actual(scheduled, [amount], who), "confirmar", who);
    if (type.type === "receipt") await shelve(done, who);
    return done;
  }
  /** Purchases and arrivals wait in Recepción; this operator review makes them available. */
  async function shelve(done: Doc, who = admin) {
    const place = [la, lb, lc, la2].find(row => row.receiving.id === done.destinationLocationId); assert.ok(place);
    return review(prisma, { place, who, lines: receivedLines(done) });
  }
  const stock = (locationId: string, productId = product.id) => prisma.inventoryStock.findUniqueOrThrow({ where: { locationId_productId: { locationId, productId } } });
  const cost = (matrixId = root.id, productId = product.id) => prisma.inventoryValuation.findUniqueOrThrow({ where: { matrixId_productId: { matrixId, productId } } });

  const { verifyQuarantine } = await import("./inventory-quarantine.integration");
  const verifyQuarantineFlow = () => verifyQuarantine({ prisma, admin, auxiliary, reader, a, b, root, uom, la, lb, connectionString, schema, sql, checks: checks + openingChecks + countChecks + transferChecks + resolutionChecks });
  const { verifyReturns } = await import("./inventory-returns.integration");
  const verifyReturnFlow = async () => {
    const { rehearseReturnMigration } = await import("./inventory-return-migration");
    await rehearseReturnMigration(connectionString, schema, sql, checks + openingChecks + countChecks + transferChecks + resolutionChecks + quarantineChecks);
    await verifyReturns({ prisma, admin, auxiliary, reader, a, b, root, uom, la, lb });
  };
  const verifyCompletionFlow = async () => {
    const { rehearseCompletionMigration } = await import("./inventory-completion-migration");
    await rehearseCompletionMigration(connectionString, schema, sql, checks + openingChecks + countChecks + transferChecks + resolutionChecks + quarantineChecks + returnChecks);
    const { verifyCompletion } = await import("./inventory-completion.integration");
    await verifyCompletion({ schema, prisma, admin, auxiliary, reader, a, b, root, uom, la, lb });
  };
  const verifyReceivingFlow = async () => {
    const { verifyReceiving } = await import("./inventory-receiving.integration");
    await verifyReceiving({ connectionString, sql, schema, database, prisma, admin, auxiliary, reader, a, b, root, uom, la, lb });
  };
  const verifyHierarchyFlow = async () => {
    const { verifyLocationHierarchy } = await import("./inventory-location-hierarchy.integration");
    await verifyLocationHierarchy({ connectionString, sql, schema, database, prisma, admin, auxiliary, reader, a, b, root, uom, la, lb });
  };
  const verifyStorageFlow = async () => {
    const { verifyStorage } = await import("./inventory-storage.integration");
    await verifyStorage({ connectionString, sql, schema, database, prisma, admin, auxiliary, reader, a, b, root, uom, la, lb });
  };
  const verifyFoliosFlow = async () => {
    const { verifyInventoryFolios } = await import("./inventory-folios.integration");
    await verifyInventoryFolios({ prisma, admin, auxiliary, a, b, root, la });
  };
  const verifyReplenishmentFlow = async () => {
    const { rehearseReplenishmentMigration } = await import("./inventory-replenishment-migration");
    await rehearseReplenishmentMigration(connectionString, sql);
    const { verifyReplenishment } = await import("./inventory-replenishment.integration");
    await verifyReplenishment({ prisma, admin, auxiliary, reader, a, b, root, uom, la, lb });
  };
  const verifyRequestsFlow = async () => {
    const { rehearseRequestsMigration } = await import("./inventory-requests-migration");
    await rehearseRequestsMigration(connectionString, sql);
    const { verifyRequests } = await import("./inventory-requests.integration");
    await verifyRequests({ prisma, database, admin, auxiliary, reader, a, b, root, uom, la, lb });
  };
  const verifyReplenishmentRequestsFlow = async () => {
    const { verifyReplenishmentRequests } = await import("./inventory-replenishment-requests.integration");
    await verifyReplenishmentRequests({ prisma, admin, auxiliary, reader, a, b, root, uom, la, lb });
  };
  if (process.argv.includes("--replenishment-requests-only")) await verifyReplenishmentRequestsFlow();
  else if (process.argv.includes("--requests-only")) await verifyRequestsFlow();
  else if (process.argv.includes("--replenishment-only")) await verifyReplenishmentFlow();
  else if (process.argv.includes("--storage-only")) await verifyStorageFlow();
  else if (process.argv.includes("--hierarchy-only")) await verifyHierarchyFlow();
  else if (!coreScenarios) { await verifyReceivingFlow(); await verifyHierarchyFlow(); await verifyStorageFlow(); await verifyFoliosFlow(); await verifyReplenishmentFlow(); await verifyRequestsFlow(); await verifyReplenishmentRequestsFlow(); }
  else if (process.argv.includes("--completion-only")) await verifyCompletionFlow();
  else if (process.argv.includes("--returns-only")) await verifyReturnFlow();
  else if (process.argv.includes("--quarantine-only")) await verifyQuarantineFlow();
  else {
  if (!process.argv.includes("--transfers-only")) {
  const empty = await save({ ...input(ra, "1", "1"), lineIds: [] });
  await rejected(empty, "programar"); await act(empty, "cancelar");

  let first = await save(input(ra, "10", "10"));
  assert.match(first.name as string, /^[^/]+\/[^/]+\/INV-\d{6}$/); assert.equal(first.documentDate, "2026-12-04");
  assert.equal(await prisma.inventoryStock.count(), 0); assert.equal(await prisma.inventoryMovement.count(), 0);
  first = await act(first, "programar");
  await rejected(first, "confirmar");
  assert.equal((await stock(la.receiving.id)).quantity.toFixed(6), "0.000000"); assert.equal((await stock(la.receiving.id)).incoming.toFixed(6), "10.000000");
  first = await act(await actual(first, ["10"]), "confirmar");
  assert.equal((await stock(la.receiving.id)).quantity.toFixed(6), "10.000000"); assert.equal((await stock(la.receiving.id)).incoming.toFixed(6), "0.000000");
  // Received goods are valued once, but cannot be delivered until they leave Recepción.
  const beforeReview = await cost();
  const unreviewed = await actual(await act(await save(input(da, "1")), "programar"), ["1"]); await rejected(unreviewed, "confirmar"); await act(unreviewed, "cancelar");
  await shelve(first);
  assert.equal((await stock(la.receiving.id)).quantity.toFixed(6), "0.000000"); assert.equal((await stock(la.internal.id)).quantity.toFixed(6), "10.000000");
  assert.equal((await cost()).value.toFixed(12), beforeReview.value.toFixed(12)); assert.equal((await cost()).averageCost.toFixed(12), beforeReview.averageCost.toFixed(12));
  await full(ra, "10", "20"); assert.equal((await cost()).averageCost.toFixed(12), "15.000000000000");
  await full(rb, "10", "30", atB); assert.equal((await cost()).averageCost.toFixed(12), "20.000000000000");
  await full(rc, "2", "5", atC); assert.equal((await cost(root2.id)).averageCost.toFixed(12), "5.000000000000");
  console.log("✓ Draft/forecast/receipts, exact AVCO shared by matrix, independent matrices and date-only round trip.");

  let delivery = await act(await save(input(da, "25")), "programar");
  assert.equal((await stock(la.internal.id)).forecast.toFixed(6), "-5.000000");
  delivery = await actual(delivery, ["25"]); await rejected(delivery, "confirmar");
  assert.equal((await stock(la.internal.id)).quantity.toFixed(6), "20.000000");
  delivery = await actual(delivery, ["8"]); await rejected(delivery, "confirmar");
  const original = delivery;
  delivery = await act(delivery, "confirmarParcial", admin, { decision: "create" });
  assert.equal((await stock(la.internal.id)).quantity.toFixed(6), "12.000000");
  assert.equal((await cost()).quantity.toFixed(6), "22.000000"); assert.equal((await cost()).value.toFixed(12), "440.000000000000");
  const childRow = await prisma.inventoryOperation.findFirstOrThrow({ where: { backorderOfId: delivery.id } });
  const childRead = await operation.read(prisma, admin, childRow.id); assert.ok(childRead.ok, JSON.stringify(childRead)); let child = childRead.values as Doc;
  assert.equal(child.state, "scheduled"); assert.equal(child.lineIds[0].plannedQuantity, "17.000000"); assert.equal(child.lineIds[0].doneQuantity, "0.000000");
  assert.equal((await stock(la.internal.id)).outgoing.toFixed(6), "17.000000");
  await rejected(original, "confirmar"); await rejected(delivery, "confirmar");
  const forged = await operation.save(prisma, admin, { ...delivery, reference: "changed" }); assert.equal(forged.ok, false);
  assert.equal((await operation.save(prisma, admin, { ...delivery, action: "confirmar" })).ok, false);
  child = await act(child, "reprogramar", admin, { fecha: "2026-11-01T18:00:00.000Z" });
  assert.equal(child.scheduledDate, "2026-11-01T18:00:00.000Z");
  const manualDate = await operation.save(prisma, admin, { ...child, scheduledDate: "2026-11-02T18:00:00.000Z" }); assert.equal(manualDate.ok, false);
  await act(child, "cancelar"); assert.equal((await stock(la.internal.id)).outgoing.toFixed(6), "0.000000");
  console.log("✓ No overselling, partial/backorder atomically, no duplicate forecast, overdue/reprogramming, immutable confirmed documents.");

  const beforeTransfer = await cost();
  const crossWarehouse = await full(transfer, "4", null);
  assert.equal((await stock(la.internal.id)).quantity.toFixed(6), "8.000000"); assert.equal((await stock(la2.receiving.id)).quantity.toFixed(6), "4.000000");
  await shelve(crossWarehouse); assert.equal((await stock(la2.receiving.id)).quantity.toFixed(6), "0.000000"); assert.equal((await stock(la2.internal.id)).quantity.toFixed(6), "4.000000");
  assert.equal((await cost()).value.toFixed(12), beforeTransfer.value.toFixed(12)); assert.equal((await cost()).quantity.toFixed(6), beforeTransfer.quantity.toFixed(6));
  const duplicateInput = input(da, "6"); duplicateInput.lineIds.push({ ...duplicateInput.lineIds[0] });
  let duplicate = await act(await save(duplicateInput), "programar"); duplicate = await actual(duplicate, ["6", "6"]); await rejected(duplicate, "confirmar");
  assert.equal((await stock(la.internal.id)).quantity.toFixed(6), "8.000000");
  duplicate = await act(duplicate, "volverABorrador"); assert.equal(duplicate.lineIds[0].doneQuantity, "0.000000"); assert.equal((await stock(la.internal.id)).outgoing.toFixed(6), "0.000000"); await act(duplicate, "cancelar");

  const never = await operationType(la, "delivery", "never");
  let noPending = await act(await save(input(never, "3")), "programar"); noPending = await actual(noPending, ["2"]);
  await rejected(noPending, "confirmar"); noPending = await act(noPending, "confirmarCancelando");
  assert.equal(await prisma.inventoryOperation.count({ where: { backorderOfId: noPending.id } }), 0);
  assert.equal((await stock(la.internal.id)).quantity.toFixed(6), "6.000000");

  const always = await operationType(la, "receipt", "always");
  let free = await act(await save(input(always, "2", "0")), "programar"); free = await actual(free, ["1"]); await rejected(free, "confirmar");
  free = await save({ ...free, lineIds: free.lineIds.map(line => ({ ...line, costReason: "Muestra sin cargo" })) });
  free = await act(free, "confirmar");
  const freePending = await prisma.inventoryOperation.findFirstOrThrow({ where: { backorderOfId: free.id } });
  assert.equal(freePending.backorderPolicy, "always");
  await prisma.inventoryOperationtype.update({ where: { id: always.id }, data: { backorderPolicy: "never" } });
  assert.equal((await prisma.inventoryOperation.findUniqueOrThrow({ where: { id: freePending.id } })).backorderPolicy, "always");
  const pendingRead = await operation.read(prisma, admin, freePending.id); assert.ok(pendingRead.ok); await act(pendingRead.values as Doc, "cancelar");
  console.log("✓ Transfers conserve matrix value, duplicate-line availability, explicit never/always policies, zero cost reason and policy snapshots.");

  const listState = { query: "", page: 1, pageSize: 50, sort: "id", direction: "asc", filters: [] };
  const readDoc = await operation.read(prisma, reader, first.id); assert.ok(readDoc.ok, JSON.stringify(readDoc));
  for (const line of readDoc.values.lineIds as Record<string, unknown>[]) { assert.equal(Object.hasOwn(line, "inputUnitCost"), false); assert.equal(Object.hasOwn(line, "costReason"), false); }
  const readMoves = await withActor(reader, () => modelService("inventory.movement").list(prisma, reader, listState)); assert.ok(readMoves.ok, JSON.stringify(readMoves));
  for (const row of readMoves.data.rows) { assert.equal(row.companyId, a.id); assert.equal(Object.hasOwn(row, "unitCost"), false); assert.equal(Object.hasOwn(row, "value"), false); }
  const valuation = await cost(); const auxCost = await modelService("inventory.valuation").read(prisma, auxiliary, valuation.id); assert.ok(auxCost.ok, JSON.stringify(auxCost));
  assert.equal(Object.hasOwn(auxCost.values, "quantity"), false); assert.equal(Object.hasOwn(auxCost.values, "value"), false); assert.ok(auxCost.values.averageCost);
  assert.equal((await modelService("inventory.valuation").read(prisma, reader, valuation.id)).ok, false);
  assert.equal((await modelService("inventory.valuation").read(prisma, admin, (await cost(root2.id)).id)).ok, false);
  assert.equal((await modelService("inventory.valuation").read(prisma, { ...admin, company: { ...admin.company!, parentId: root2.id } }, (await cost(root2.id)).id)).ok, false, "matrix is revalidated from the database, not trusted from actor hints");
  assert.equal((await operation.read(prisma, admin, (await prisma.inventoryOperation.findFirstOrThrow({ where: { companyId: b.id } })).id)).ok, false);
  const forbiddenStock = await stock(lb.internal.id); assert.equal((await modelService("inventory.stock").read(prisma, admin, forbiddenStock.id)).ok, false);
  const sourceStock = await stock(la.internal.id), sourceRead = await modelService("inventory.stock").read(prisma, admin, sourceStock.id); assert.ok(sourceRead.ok);
  assert.equal((await modelService("inventory.stock").save(prisma, admin, { ...sourceRead.values, quantity: "999" })).ok, false);
  const cross = await operation.save(prisma, admin, { ...input(transfer, "1"), destinationLocationId: lb.internal.id }); assert.equal(cross.ok, false);
  console.log("✓ Read-only ledgers, branch isolation even for superusers, inherited cost redaction, AVCO-only matrix access and no cross-branch transfers.");
  const { groupDetail, setFieldRestrictions } = await import("../src/lib/access/admin");
  const group = await groupDetail(prisma, admin, "inventory.read");
  assert.ok(group?.fields.find(field => field.model === "inventory.operationline" && field.field === "inputUnitCost")?.minimumPolicy.noRead);
  await setFieldRestrictions(prisma, admin, "inventory.read", [{ model: "inventory.operationline", field: "inputUnitCost", policy: { noRead: false, noWrite: false, invisible: false, readOnly: false } }]);
  const afterPolicy = await operation.read(prisma, reader, first.id); assert.ok(afterPolicy.ok);
  assert.equal(Object.hasOwn((afterPolicy.values.lineIds as Record<string, unknown>[])[0], "inputUnitCost"), false);

  // Deny only creation of new lines after the original document exists: a late backorder failure
  // must roll back stock, valuation, movements, the new document and its sequence allocation.
  const alwaysDelivery = await operationType(la, "delivery", "always");
  let rollback = await act(await save(input(alwaysDelivery, "4"), auxiliary), "programar", auxiliary); rollback = await actual(rollback, ["1"], auxiliary);
  const quantityBefore = (await stock(la.internal.id)).quantity.toFixed(), valueBefore = (await cost()).value.toFixed(), movesBefore = await prisma.inventoryMovement.count(), docsBefore = await prisma.inventoryOperation.count();
  await prisma.accessModelOverride.create({ data: { groupId: "inventory.auxiliar", model: "inventory.operationline", read: true, create: false, write: true, unlink: false } });
  await rejected(rollback, "confirmar", auxiliary);
  assert.equal((await stock(la.internal.id)).quantity.toFixed(), quantityBefore); assert.equal((await cost()).value.toFixed(), valueBefore);
  assert.equal(await prisma.inventoryMovement.count(), movesBefore); assert.equal(await prisma.inventoryOperation.count(), docsBefore);
  await prisma.accessModelOverride.delete({ where: { groupId_model: { groupId: "inventory.auxiliar", model: "inventory.operationline" } } });
  await act(rollback, "cancelar", auxiliary);

  let direct = await act(await save(input(ra, "1", "1"), auxiliary), "programar", auxiliary);
  const line = direct.lineIds[0];
  const changed = await lineService.save(prisma, auxiliary, { ...line, operationId: direct.id, doneQuantity: "1" }); assert.ok(changed.ok, JSON.stringify(changed));
  await rejected(direct, "confirmar", auxiliary);
  const refreshed = await operation.read(prisma, auxiliary, direct.id); assert.ok(refreshed.ok); direct = await act(refreshed.values as Doc, "confirmar", auxiliary);
  const lineRead = await lineService.read(prisma, auxiliary, String(line.id)); assert.ok(lineRead.ok);
  assert.equal((await lineService.save(prisma, auxiliary, { ...lineRead.values, doneQuantity: "0" })).ok, false);
  console.log("✓ Late failure rollback and standalone child edits refresh parent revision; confirmed lines remain immutable.");

  const fine = await prisma.productUom.create({ data: { name: "Kilogramo", code: "KG", quantityStep: "0.001" } });
  const fractional = await prisma.productProduct.create({ data: { name: "Fracción", sku: "FRACTION", type: "goods", uomId: fine.id } });
  assert.equal((await operation.save(prisma, admin, input(ra, "0.0001", "1", fractional))).ok, false);
  await full(ra, "0.003", "0.333333", admin, fractional);
  await full(da, "0.001", null, admin, fractional); await full(da, "0.002", null, admin, fractional);
  assert.equal((await cost(root.id, fractional.id)).quantity.toFixed(6), "0.000000"); assert.equal((await cost(root.id, fractional.id)).value.toFixed(12), "0.000000000000");
  const productService = modelService("product.product"), productRead = await productService.read(prisma, admin, product.id); assert.ok(productRead.ok);
  assert.equal((await productService.save(prisma, admin, { ...productRead.values, type: "service" })).ok, false);
  const unitService = modelService("product.uom"), unitRead = await unitService.read(prisma, admin, fine.id); assert.ok(unitRead.ok);
  assert.equal((await unitService.save(prisma, admin, { ...unitRead.values, quantityStep: "0.01" })).ok, false);
  assert.ok((await unitService.save(prisma, admin, { ...unitRead.values, quantityStep: "0.0001" })).ok);

  // Switching off a product or its unit is refused with goods on hand or planned work, and allowed afterwards.
  const refusesDeactivation = async (service: typeof productService, id: string) => {
    const read = await service.read(prisma, admin, id); assert.ok(read.ok);
    const saved = await service.save(prisma, admin, { ...read.values, active: false });
    assert.ok(!saved.ok && saved.fieldErrors?.active, JSON.stringify(saved));
  };
  await refusesDeactivation(productService, product.id);
  const retiredUnit = await prisma.productUom.create({ data: { name: "Unidad por retirar", code: "RETIRE" } });
  const retired = await prisma.productProduct.create({ data: { name: "Por retirar", sku: "RETIRE", type: "goods", uomId: retiredUnit.id } });
  const plannedRetired = await act(await save(input(ra, "1", "1", retired)), "programar");
  await refusesDeactivation(productService, retired.id); await refusesDeactivation(unitService, retiredUnit.id);
  await act(plannedRetired, "cancelar");
  for (const [service, id] of [[productService, retired.id], [unitService, retiredUnit.id]] as const) {
    const read = await service.read(prisma, admin, id); assert.ok(read.ok);
    const saved = await service.save(prisma, admin, { ...read.values, active: false }); assert.ok(saved.ok, JSON.stringify(saved));
  }
  const locationService = modelService("inventory.location"), locationRead = await locationService.read(prisma, admin, la.internal.id); assert.ok(locationRead.ok);
  assert.equal((await locationService.save(prisma, admin, { ...locationRead.values, type: "customer" })).ok, false);
  const companyService = modelService("company.company"), companyRead = await companyService.read(prisma, admin, a.id); assert.ok(companyRead.ok);
  assert.equal((await companyService.save(prisma, admin, { ...companyRead.values, parentId: root2.id })).ok, false);
  console.log("✓ Fractional quantity steps, full-exhaustion value residue and catalog/history protection.");

  const bulkInput = input(ra, "1", "1"); bulkInput.lineIds = Array.from({ length: 50 }, () => ({ ...bulkInput.lineIds[0] }));
  let bulk = await act(await save(bulkInput), "programar"); bulk = await actual(bulk, Array(50).fill("1"));
  bulk = await act(bulk, "confirmar");
  assert.equal(await prisma.inventoryMovement.count({ where: { operationId: bulk.id } }), 50);
  console.log("✓ Full 50-line document executes atomically within the transaction limit.");

  const concurrent = await prisma.productProduct.create({ data: { name: "Concurrente", sku: "CONCURRENT", type: "goods", uomId: uom.id } });
  await full(ra, "10", "10", admin, concurrent);
  const candidates: Doc[] = [];
  for (let i = 0; i < 2; i++) candidates.push(await actual(await act(await save(input(da, "7", null, concurrent)), "programar"), ["7"]));
  const results = await Promise.all(candidates.map(record => operation.action(prisma, admin, { id: record.id, revision: record.revision, action: "confirmar" })));
  assert.equal(results.filter(result => result.ok).length, 1, JSON.stringify(results));
  assert.equal((await stock(la.internal.id, concurrent.id)).quantity.toFixed(6), "3.000000");
  assert.equal((await cost(root.id, concurrent.id)).value.toFixed(12), "30.000000000000");
  console.log("✓ Concurrent confirmations cannot consume the same stock twice.");
  const { relatedLinkSummaries, relatedRecordExists, authorizeRelatedLink } = await import("../src/lib/modules/related-links.server");
  const relationNames = ["backorderIds", "movementIds"];
  const emptyRelated = await save(input(ra, "1", "1"));
  const emptyLinks = await relatedLinkSummaries("inventory.operation", emptyRelated.id, relationNames, reader);
  assert.ok(emptyLinks.ok, JSON.stringify(emptyLinks));
  assert.deepEqual(emptyLinks.links.map(link => [link.name, link.count, link.href]), [["backorderIds", 0, undefined], ["movementIds", 0, undefined]]);
  const singleLinks = await relatedLinkSummaries("inventory.operation", first.id, relationNames, reader);
  assert.ok(singleLinks.ok, JSON.stringify(singleLinks));
  const firstMove = await prisma.inventoryMovement.findFirstOrThrow({ where: { operationId: first.id } });
  assert.deepEqual(singleLinks.links.find(link => link.name === "movementIds"), { name: "movementIds", count: 1, href: `/erp/inventory/operation/${first.id}/related/movementIds/${firstMove.id}?from=record` });
  assert.equal(await relatedRecordExists("inventory.operation", "movementIds", first.id, firstMove.id, reader), true);
  assert.equal(await relatedRecordExists("inventory.operation", "movementIds", emptyRelated.id, firstMove.id, reader), false);
  const multiInput = input(ra, "1", "1");
  let multiRelated = await save({ ...multiInput, lineIds: [...multiInput.lineIds, ...multiInput.lineIds.map(line => ({ ...line }))] });
  multiRelated = await act(await actual(await act(multiRelated, "programar"), ["1", "1"]), "confirmar");
  const multipleLinks = await relatedLinkSummaries("inventory.operation", multiRelated.id, ["movementIds"], reader);
  assert.ok(multipleLinks.ok, JSON.stringify(multipleLinks));
  assert.deepEqual(multipleLinks.links, [{ name: "movementIds", count: 2, href: `/erp/inventory/operation/${multiRelated.id}/related/movementIds` }]);
  const { childCollectionList } = await import("../src/lib/modules/registry");
  const relatedPage = await childCollectionList("inventory.operation", "movementIds", multiRelated.id, reader, { ...listState, pageSize: 1 });
  assert.ok(relatedPage.ok); assert.equal(relatedPage.data.total, 2); assert.equal(relatedPage.data.rows.length, 1);
  const filteredRelated = await childCollectionList("inventory.operation", "movementIds", multiRelated.id, reader, { ...listState, filters: [{ field: "quantity", operator: "gt", value: "1" }] });
  assert.ok(filteredRelated.ok); assert.equal(filteredRelated.data.total, 0);
  const outsideLinks = await relatedLinkSummaries("inventory.operation", first.id, relationNames, atB);
  assert.deepEqual(outsideLinks, { ok: true, links: [] });
  await assert.rejects(() => authorizeRelatedLink("inventory.operation", "lineIds", first.id, reader));
  assert.equal((await relatedLinkSummaries("inventory.operation", first.id, Array(17).fill("movementIds"), reader)).ok, false);
  await prisma.accessModelOverride.create({ data: { groupId: "inventory.read", model: "inventory.movement", read: false, create: false, write: false, unlink: false } });
  const deniedLinks = await relatedLinkSummaries("inventory.operation", first.id, relationNames, reader);
  assert.ok(deniedLinks.ok); assert.deepEqual(deniedLinks.links.map(link => link.name), ["backorderIds"]);
  await prisma.accessModelOverride.delete({ where: { groupId_model: { groupId: "inventory.read", model: "inventory.movement" } } });
  await setFieldRestrictions(prisma, admin, "inventory.read", [{ model: "inventory.operation", field: "movementIds", policy: { noRead: true, noWrite: true, invisible: false, readOnly: false } }]);
  const hiddenLinks = await relatedLinkSummaries("inventory.operation", first.id, ["movementIds"], reader);
  assert.deepEqual(hiddenLinks, { ok: true, links: [] });
  await setFieldRestrictions(prisma, admin, "inventory.read", [{ model: "inventory.operation", field: "movementIds", policy: { noRead: false, noWrite: false, invisible: false, readOnly: false } }]);
  console.log("✓ Related links: zero/one/multiple, fixed filtered and paginated relation, guessed child rejection, permission revocation, private fields and branch scope.");

  const manager = await actor("opening_manager", "admin"); // Business admin, without superuser bypass.
  const oa = await operationType(la, "opening"), ob = await operationType(lb, "opening"), oc = await operationType(lc, "opening"), oa2 = await operationType(la2, "opening");
  const initialProduct = await prisma.productProduct.create({ data: { name: "Saldo inicial", sku: "OPENING", type: "goods", uomId: uom.id } });
  function openingInput(type = oa, amount = "3", cost: string | null = "10", selected = initialProduct) {
    return { ...input(type, amount, cost, selected), scheduledDate: null, documentDate: "2026-11-30", openingReason: "Inventario inicial verificado" };
  }
  let opening = await save(openingInput(), auxiliary);
  assert.equal(await prisma.inventoryStock.count({ where: { productId: initialProduct.id } }), 0);
  await rejected(opening, "confirmarApertura", auxiliary);
  await rejected(opening, "confirmarApertura", reader);
  for (const action of ["programar", "confirmar", "confirmarParcial", "confirmarCancelando"]) await rejected(opening, action, manager);
  assert.equal((await operation.save(prisma, auxiliary, { ...opening, state: "confirmed", confirmedAt: new Date().toISOString() })).ok, false);
  assert.equal((await lineService.save(prisma, auxiliary, { ...opening.lineIds[0], operationId: opening.id, doneQuantity: "3" })).ok, false);
  assert.equal((await operation.save(prisma, manager, { ...opening, destinationLocationId: lb.internal.id })).ok, false);
  assert.equal((await operation.save(prisma, manager, { ...opening, sourceLocationId: la.supplier.id })).ok, false);
  const noDate = await save({ ...openingInput(), documentDate: null }); await rejected(noDate, "confirmarApertura", manager); await act(noDate, "cancelar");
  const noReason = await save({ ...openingInput(), openingReason: null }); await rejected(noReason, "confirmarApertura", manager); await act(noReason, "cancelar");
  const noCost = await save(openingInput(oa, "3", null)); await rejected(noCost, "confirmarApertura", manager); await act(noCost, "cancelar");
  const duplicateOpeningInput = openingInput(); duplicateOpeningInput.lineIds.push({ ...duplicateOpeningInput.lineIds[0] });
  const duplicateOpening = await save(duplicateOpeningInput); await rejected(duplicateOpening, "confirmarApertura", manager); await act(duplicateOpening, "cancelar");
  const emptyOpening = await save({ ...openingInput(), lineIds: [] }); await rejected(emptyOpening, "confirmarApertura", manager); await act(emptyOpening, "cancelar");
  assert.equal((await operation.save(prisma, manager, openingInput(oa, "0.5"))).ok, false);
  const openingStart = Date.now();
  opening = await act(opening, "confirmarApertura", manager);
  assert.equal(opening.state, "confirmed"); assert.equal(opening.documentDate, "2026-11-30"); assert.equal(opening.lineIds[0].doneQuantity, "3.000000");
  assert.ok(new Date(String(opening.confirmedAt)).getTime() >= openingStart);
  const openingMove = await prisma.inventoryMovement.findUniqueOrThrow({ where: { lineId: String(opening.lineIds[0].id) } });
  assert.equal(openingMove.type, "opening"); assert.equal(openingMove.sourceLocationId, null);
  assert.equal(openingMove.value.toFixed(12), "30.000000000000");
  assert.equal((await stock(la.internal.id, initialProduct.id)).quantity.toFixed(6), "3.000000");
  assert.equal((await stock(la.internal.id, initialProduct.id)).incoming.toFixed(6), "0.000000");
  assert.equal((await stock(la.internal.id, initialProduct.id)).forecast.toFixed(6), "3.000000");
  await rejected(opening, "confirmarApertura", manager);
  assert.equal((await operation.save(prisma, manager, { ...opening, openingReason: "Reescrito" })).ok, false);
  assert.equal((await lineService.save(prisma, manager, { ...opening.lineIds[0], operationId: opening.id, doneQuantity: "0" })).ok, false);
  const privateOpening = await operation.read(prisma, reader, opening.id); assert.ok(privateOpening.ok);
  assert.equal(Object.hasOwn((privateOpening.values.lineIds as Record<string, unknown>[])[0], "inputUnitCost"), false);
  const openingActivity = await lineService.activity(prisma, reader, { id: String(opening.lineIds[0].id) });
  assert.ok(openingActivity.ok, JSON.stringify(openingActivity));
  assert.doesNotMatch(JSON.stringify(openingActivity), /inputUnitCost|costReason/);
  assert.equal((await operation.read(prisma, atB, opening.id)).ok, false);
  assert.equal((await operation.remove(prisma, manager, [{ id: opening.id, revision: opening.revision }])).ok, false);

  const alreadyOpened = await save(openingInput()); await rejected(alreadyOpened, "confirmarApertura", manager);
  assert.equal((await stock(la.internal.id, initialProduct.id)).quantity.toFixed(6), "3.000000");
  await act(await save(openingInput(oa2, "2", "20"), manager), "confirmarApertura", manager);
  await act(await save(openingInput(ob, "5", "12"), atB), "confirmarApertura", atB);
  assert.equal((await cost(root.id, initialProduct.id)).quantity.toFixed(6), "10.000000");
  assert.equal((await cost(root.id, initialProduct.id)).value.toFixed(12), "130.000000000000");
  assert.equal((await cost(root.id, initialProduct.id)).averageCost.toFixed(12), "13.000000000000");
  await full(rb, "1", "4", atB, initialProduct); // The matrix boundary includes other branches.
  await rejected(alreadyOpened, "confirmarApertura", manager);
  const unused = await prisma.inventoryLocation.create({ data: { name: "Sin apertura", type: "internal", companyId: a.id, warehouseId: la.warehouse.id } });
  const afterNormal = await save({ ...openingInput(), destinationLocationId: unused.id }); await rejected(afterNormal, "confirmarApertura", manager);
  const afterExhaustion = await save(openingInput(oa, "0.001", "1", fractional)); await rejected(afterExhaustion, "confirmarApertura", manager);
  await act(await save(openingInput(oc, "1", "99"), atC), "confirmarApertura", atC);
  assert.equal((await cost(root2.id, initialProduct.id)).averageCost.toFixed(12), "99.000000000000");
  console.log("✓ Openings: auxiliary drafts/admin confirmation, required cut date/reason/cost, full execution, immutable history, privacy, multiple locations/branches, independent matrices and no opening after normal postings.");

  const freeInitial = await prisma.productProduct.create({ data: { name: "Inicial gratuito", sku: "OPENING-FREE", type: "goods", uomId: uom.id } });
  let freeOpening = await save(openingInput(oa, "1", "0", freeInitial)); await rejected(freeOpening, "confirmarApertura", manager);
  freeOpening = await save({ ...freeOpening, lineIds: freeOpening.lineIds.map(line => ({ ...line, costReason: "Mercancía sin cargo" })) });
  await act(freeOpening, "confirmarApertura", manager);
  assert.equal((await cost(root.id, freeInitial.id)).value.toFixed(12), "0.000000000000");

  // Fail while persisting children, after execute already wrote stock, movement and valuation.
  const lateProduct = await prisma.productProduct.create({ data: { name: "Rollback apertura", sku: "OPENING-ROLLBACK", type: "goods", uomId: uom.id } });
  const lateOpening = await save(openingInput(oa, "2", "8", lateProduct), manager);
  await prisma.accessModelOverride.create({ data: { groupId: "inventory.admin", model: "inventory.operationline", read: true, create: true, write: false, unlink: false } });
  await rejected(lateOpening, "confirmarApertura", manager);
  assert.equal(await prisma.inventoryStock.count({ where: { productId: lateProduct.id } }), 0);
  assert.equal(await prisma.inventoryValuation.count({ where: { productId: lateProduct.id } }), 0);
  assert.equal(await prisma.inventoryMovement.count({ where: { operationId: lateOpening.id } }), 0);
  assert.equal((await prisma.inventoryOperation.findUniqueOrThrow({ where: { id: lateOpening.id } })).state, "draft");
  await prisma.accessModelOverride.delete({ where: { groupId_model: { groupId: "inventory.admin", model: "inventory.operationline" } } });
  await act(lateOpening, "confirmarApertura", manager);

  const racingProduct = await prisma.productProduct.create({ data: { name: "Apertura concurrente", sku: "OPENING-RACE", type: "goods", uomId: uom.id } });
  const racingOpenings = [await save(openingInput(oa, "2", "5", racingProduct)), await save(openingInput(oa, "2", "5", racingProduct))];
  const openingResults = await Promise.all(racingOpenings.map(record => operation.action(prisma, manager, { id: record.id, revision: record.revision, action: "confirmarApertura" })));
  assert.equal(openingResults.filter(result => result.ok).length, 1, JSON.stringify(openingResults));
  assert.equal((await stock(la.internal.id, racingProduct.id)).quantity.toFixed(6), "2.000000");
  assert.equal(await prisma.inventoryMovement.count({ where: { type: "opening", productId: racingProduct.id, destinationLocationId: la.internal.id } }), 1);

  const boundaryProduct = await prisma.productProduct.create({ data: { name: "Frontera concurrente", sku: "OPENING-BOUNDARY", type: "goods", uomId: uom.id } });
  const boundaryOpening = await save(openingInput(oa, "2", "5", boundaryProduct));
  const normalReceipt = await actual(await act(await save(input(rb, "1", "10", boundaryProduct), atB), "programar", atB), ["1"], atB);
  const boundaryResults = await Promise.all([
    operation.action(prisma, manager, { id: boundaryOpening.id, revision: boundaryOpening.revision, action: "confirmarApertura" }),
    operation.action(prisma, atB, { id: normalReceipt.id, revision: normalReceipt.revision, action: "confirmar" }),
  ]);
  assert.ok(boundaryResults.some(result => result.ok), JSON.stringify(boundaryResults));
  const postings = await prisma.inventoryMovement.findMany({ where: { productId: boundaryProduct.id }, orderBy: { posting: "asc" } });
  if (postings.length === 2) assert.deepEqual(postings.map(row => row.type), ["opening", "receipt"]);
  if (!boundaryResults[0].ok && boundaryResults[1].ok) {
    await rejected(boundaryOpening, "confirmarApertura", manager);
    assert.equal(await prisma.inventoryMovement.count({ where: { type: "opening", productId: boundaryProduct.id } }), 0);
  }
  // Database guards remain effective for writes that do not pass through the service.
  await assert.rejects(prisma.inventoryMovement.create({ data: { ...openingMove, id: "duplicate-opening", lineId: String(afterNormal.lineIds[0].id), posting: 100 } }));
  await assert.rejects(prisma.inventoryMovement.update({ where: { id: openingMove.id }, data: { sourceLocationId: la.supplier.id } }));
  await assert.rejects(prisma.inventoryMovement.update({ where: { id: firstMove.id }, data: { sourceLocationId: null } }));
  assert.equal((await prisma.inventoryMovement.findUniqueOrThrow({ where: { id: openingMove.id } })).sourceLocationId, null);
  console.log("✓ Opening zero cost, late rollback, duplicate confirmation race, concurrent ordinary/opening boundary and SQL uniqueness/source guards.");

  const adjustment = await prisma.inventoryLocation.create({ data: { name: "Diferencias de inventario", companyId: a.id, type: "adjustment" } });
  const countType = await prisma.inventoryOperationtype.create({ data: { name: "Conteo físico", code: "COUNT", companyId: a.id, warehouseId: la.warehouse.id, type: "count", sourceLocationId: la.internal.id, destinationLocationId: adjustment.id } });
  const countedProduct = await prisma.productProduct.create({ data: { name: "Producto contado", sku: "COUNT", type: "goods", uomId: uom.id } });
  function countInput(selected = countedProduct) {
    return { ...input(countType, "0", null, selected), scheduledDate: null, countReason: "Conteo físico verificado" };
  }
  async function counted(record: Doc, amounts: (string | null)[], who = manager) {
    return save({ ...record, lineIds: record.lineIds.map((line, index) => ({ ...line, countedQuantity: amounts[index] })) }, who);
  }
  async function newCount(selected = countedProduct, who = manager) {
    return act(await save(countInput(selected), who), "iniciarConteo", who);
  }
  const beforeSwitch = await save(input(ra, "3", "25", countedProduct));
  const switched = await save({ ...beforeSwitch, operationTypeId: countType.id, sourceLocationId: la.internal.id, destinationLocationId: adjustment.id });
  assert.equal(switched.type, "count"); assert.equal(switched.lineIds[0].plannedQuantity, "0.000000");
  assert.equal(switched.lineIds[0].id, beforeSwitch.lineIds[0].id); await act(switched, "cancelar", manager);
  await full(ra, "10", "25", admin, countedProduct);
  let physical = await save(countInput(), auxiliary);
  assert.equal((await stock(la.internal.id, countedProduct.id)).quantity.toFixed(6), "10.000000");
  assert.equal((await operation.save(prisma, auxiliary, { ...physical, state: "counting", countStartedAt: new Date().toISOString() })).ok, false);
  assert.equal((await operation.save(prisma, auxiliary, { ...physical, lineIds: physical.lineIds.map(line => ({ ...line, countedQuantity: "0" })) })).ok, false);
  physical = await act(physical, "iniciarConteo", auxiliary);
  assert.equal(physical.state, "counting"); assert.equal(physical.lineIds[0].baseQuantity, "10.000000"); assert.equal(physical.lineIds[0].countedQuantity, null);
  assert.equal(physical.lineIds[0].baseStockVersion, (await stock(la.internal.id, countedProduct.id)).physicalVersion);
  assert.equal((await operation.save(prisma, auxiliary, { ...physical, countStartedAt: "2026-01-01T00:00:00.000Z" })).ok, false);
  assert.equal((await operation.save(prisma, auxiliary, { ...physical, lineIds: physical.lineIds.map(line => ({ ...line, baseQuantity: "11" })) })).ok, false);
  assert.equal((await lineService.save(prisma, auxiliary, { ...physical.lineIds[0], operationId: physical.id, baseStockVersion: 999 })).ok, false);
  assert.equal((await operation.save(prisma, auxiliary, { ...physical, sourceLocationId: la2.internal.id })).ok, false);
  for (const action of ["programar", "confirmar", "confirmarApertura", "confirmarParcial", "confirmarCancelando"]) await rejected(physical, action, manager);
  await rejected(physical, "confirmarConteo", manager); // Null is not an implicit zero.
  await rejected(physical, "confirmarConteo", auxiliary); await rejected(physical, "confirmarConteo", reader);
  physical = await counted(physical, ["12"], auxiliary);
  physical = await act(physical, "confirmarConteo", manager);
  assert.equal(physical.state, "confirmed");
  assert.equal(physical.lineIds[0].plannedQuantity, "2.000000"); assert.equal(physical.lineIds[0].doneQuantity, "2.000000");
  let countMove = await prisma.inventoryMovement.findUniqueOrThrow({ where: { lineId: String(physical.lineIds[0].id) } });
  assert.equal(countMove.type, "count"); assert.equal(countMove.sourceLocationId, adjustment.id); assert.equal(countMove.destinationLocationId, la.internal.id);
  assert.equal(countMove.quantity.toFixed(6), "2.000000"); assert.equal(countMove.value.toFixed(12), "50.000000000000");
  assert.equal((await stock(la.internal.id, countedProduct.id)).quantity.toFixed(6), "12.000000");
  assert.equal((await cost(root.id, countedProduct.id)).averageCost.toFixed(12), "25.000000000000");
  await rejected(physical, "volverABorrador", manager); await rejected(physical, "cancelar", manager); await rejected(physical, "confirmarConteo", manager);
  assert.equal((await operation.save(prisma, manager, { ...physical, countReason: "Alterado" })).ok, false);
  assert.equal((await lineService.save(prisma, manager, { ...physical.lineIds[0], operationId: physical.id, countedQuantity: "13" })).ok, false);
  const countReader = await operation.read(prisma, reader, physical.id); assert.ok(countReader.ok);
  assert.equal((countReader.values.lineIds as Record<string, unknown>[])[0].countedQuantity, "12.000000");
  assert.equal(Object.hasOwn((countReader.values.lineIds as Record<string, unknown>[])[0], "inputUnitCost"), false);
  assert.equal((await operation.read(prisma, atB, physical.id)).ok, false);

  let shortage = await counted(await newCount(), ["9"]); shortage = await act(shortage, "confirmarConteo", manager);
  countMove = await prisma.inventoryMovement.findUniqueOrThrow({ where: { lineId: String(shortage.lineIds[0].id) } });
  assert.equal(countMove.sourceLocationId, la.internal.id); assert.equal(countMove.destinationLocationId, adjustment.id);
  assert.equal(countMove.quantity.toFixed(6), "3.000000"); assert.equal(countMove.value.toFixed(12), "75.000000000000");
  assert.equal((await stock(la.internal.id, countedProduct.id)).quantity.toFixed(6), "9.000000");
  const beforeEqual = await stock(la.internal.id, countedProduct.id), postingBeforeEqual = (await cost(root.id, countedProduct.id)).posting;
  const equal = await act(await counted(await newCount(), ["9"]), "confirmarConteo", manager);
  assert.equal(await prisma.inventoryMovement.count({ where: { operationId: equal.id } }), 0);
  assert.equal((await stock(la.internal.id, countedProduct.id)).physicalVersion, beforeEqual.physicalVersion);
  assert.equal((await cost(root.id, countedProduct.id)).posting, postingBeforeEqual);
  const emptyCount = await act(await counted(await newCount(), ["0"]), "confirmarConteo", manager);
  assert.equal((await stock(la.internal.id, countedProduct.id)).quantity.toFixed(6), "0.000000");
  assert.equal((await cost(root.id, countedProduct.id)).value.toFixed(12), "0.000000000000");
  assert.equal((await cost(root.id, countedProduct.id)).averageCost.toFixed(12), "0.000000000000");
  assert.equal(emptyCount.state, "confirmed");
  console.log("✓ Counts: auxiliary capture/admin confirmation, protected snapshots, explicit zero, surplus/shortage, no-difference audit, final-value exhaustion, privacy and immutable documents.");

  let noAverage = await counted(await newCount(), ["2"]);
  await rejected(noAverage, "confirmarConteo", manager);
  noAverage = await save({ ...noAverage, lineIds: noAverage.lineIds.map(line => ({ ...line, inputUnitCost: "0" })) });
  await rejected(noAverage, "confirmarConteo", manager);
  noAverage = await save({ ...noAverage, lineIds: noAverage.lineIds.map(line => ({ ...line, inputUnitCost: "7.123456" })) });
  await act(noAverage, "confirmarConteo", manager);
  assert.equal((await cost(root.id, countedProduct.id)).averageCost.toFixed(12), "7.123456000000");
  assert.equal((await cost(root.id, countedProduct.id)).value.toFixed(12), "14.246912000000");
  const freeCount = await counted(await newCount(freeInitial), ["2"]);
  await act(freeCount, "confirmarConteo", manager); // Existing stock at zero average needs no fallback or free-cost reason.
  assert.equal((await cost(root.id, freeInitial.id)).averageCost.toFixed(12), "0.000000000000");
  const initialFreeProduct = await prisma.productProduct.create({ data: { name: "Conteo sin cargo", sku: "COUNT-FREE", type: "goods", uomId: uom.id } });
  let initialFree = await counted(await newCount(initialFreeProduct), ["1"]);
  initialFree = await save({ ...initialFree, lineIds: initialFree.lineIds.map(line => ({ ...line, inputUnitCost: "0", costReason: "Mercancía sin cargo documentada" })) });
  await act(initialFree, "confirmarConteo", manager);
  assert.equal((await stock(la.internal.id, initialFreeProduct.id)).quantity.toFixed(6), "1.000000");

  let stale = await counted(await newCount(), ["1"]);
  const oldBase = stale.lineIds[0].baseQuantity, oldPhysicalVersion = stale.lineIds[0].baseStockVersion;
  await full(ra, "1", "8", admin, countedProduct);
  const staleResult = await operation.action(prisma, manager, { id: stale.id, revision: stale.revision, action: "confirmarConteo" });
  assert.equal(staleResult.ok, false); if (!staleResult.ok) assert.match(staleResult.error, /existencias cambiaron/);
  assert.equal((await stock(la.internal.id, countedProduct.id)).quantity.toFixed(6), "3.000000");
  const staleRead = await operation.read(prisma, manager, stale.id); assert.ok(staleRead.ok);
  assert.equal((staleRead.values.lineIds as Record<string, unknown>[])[0].baseQuantity, oldBase);
  assert.equal((staleRead.values.lineIds as Record<string, unknown>[])[0].baseStockVersion, oldPhysicalVersion);
  stale = await act(stale, "volverABorrador", auxiliary);
  assert.equal(stale.countStartedAt, null); assert.equal(stale.lineIds[0].baseQuantity, null); assert.equal(stale.lineIds[0].countedQuantity, null);
  stale = await act(stale, "iniciarConteo", auxiliary); assert.equal(stale.lineIds[0].baseQuantity, "3.000000");
  await act(stale, "cancelar", auxiliary);

  const roundTrip = await counted(await newCount(), ["3"]);
  await full(da, "1", null, admin, countedProduct); await full(ra, "1", "8", admin, countedProduct);
  assert.equal((await stock(la.internal.id, countedProduct.id)).quantity.toFixed(6), roundTrip.lineIds[0].baseQuantity);
  await rejected(roundTrip, "confirmarConteo", manager); await act(roundTrip, "cancelar", auxiliary);

  const forecastCount = await counted(await newCount(), ["2"]);
  const normalPlan = await act(await reviewDraft(prisma, { place: la, who: admin, lines: [{ productId: countedProduct.id, uomId: countedProduct.uomId, quantity: "4" }] }), "programar");
  assert.equal((await stock(la.internal.id, countedProduct.id)).physicalVersion, forecastCount.lineIds[0].baseStockVersion);
  await act(forecastCount, "confirmarConteo", manager);
  assert.equal((await stock(la.internal.id, countedProduct.id)).incoming.toFixed(6), "4.000000");
  assert.equal((await stock(la.internal.id, countedProduct.id)).forecast.toFixed(6), "6.000000");
  await act(normalPlan, "cancelar");
  console.log("✓ Counts distinguish no average from zero average; physical changes/round trips invalidate snapshots, explicit restart clears counts, forecast-only changes preserve validity.");

  const precise = await prisma.productProduct.create({ data: { name: "Conteo preciso", sku: "COUNT-PRECISE", type: "goods", uomId: fine.id } });
  await full(ra, "1", "1", admin, precise);
  const freePrecise = input(rb, "2", "0", precise);
  const freePreciseDraft = await save({ ...freePrecise, lineIds: freePrecise.lineIds.map(line => ({ ...line, costReason: "Entrada sin cargo" })) }, atB);
  await act(await actual(await act(freePreciseDraft, "programar", atB), ["2"], atB), "confirmar", atB);
  const preciseCount = await counted(await newCount(precise), ["2"]);
  await full(rb, "3", "1", atB, precise);
  const currentAverage = (await cost(root.id, precise.id)).averageCost.toFixed(12); assert.equal(currentAverage, "0.666666666667");
  await act(preciseCount, "confirmarConteo", manager);
  const preciseMove = await prisma.inventoryMovement.findUniqueOrThrow({ where: { lineId: String(preciseCount.lineIds[0].id) } });
  assert.equal(preciseMove.unitCost.toFixed(12), currentAverage); assert.equal(preciseMove.value.toFixed(12), currentAverage);
  assert.equal((await cost(root.id, precise.id)).averageCost.toFixed(12), currentAverage);
  assert.equal((await stock(la.internal.id, precise.id)).quantity.toFixed(6), "2.000000");

  const lateCount = await counted(await newCount(), ["1"]);
  const lateStock = await stock(la.internal.id, countedProduct.id), lateCost = await cost(root.id, countedProduct.id);
  await prisma.accessModelOverride.create({ data: { groupId: "inventory.admin", model: "inventory.operationline", read: true, create: true, write: false, unlink: false } });
  await rejected(lateCount, "confirmarConteo", manager);
  assert.equal((await stock(la.internal.id, countedProduct.id)).quantity.toFixed(), lateStock.quantity.toFixed());
  assert.equal((await stock(la.internal.id, countedProduct.id)).physicalVersion, lateStock.physicalVersion);
  assert.equal((await cost(root.id, countedProduct.id)).value.toFixed(), lateCost.value.toFixed());
  assert.equal(await prisma.inventoryMovement.count({ where: { operationId: lateCount.id } }), 0);
  await prisma.accessModelOverride.delete({ where: { groupId_model: { groupId: "inventory.admin", model: "inventory.operationline" } } });
  await act(lateCount, "confirmarConteo", manager);

  const raceProduct = await prisma.productProduct.create({ data: { name: "Conteos concurrentes", sku: "COUNT-RACE", type: "goods", uomId: uom.id } });
  await full(ra, "10", "25", admin, raceProduct);
  const competing = [await counted(await newCount(raceProduct), ["8"]), await counted(await newCount(raceProduct), ["7"])];
  const countResults = await Promise.all(competing.map(record => operation.action(prisma, manager, { id: record.id, revision: record.revision, action: "confirmarConteo" })));
  assert.equal(countResults.filter(result => result.ok).length, 1, JSON.stringify(countResults));
  assert.ok(["7.000000", "8.000000"].includes((await stock(la.internal.id, raceProduct.id)).quantity.toFixed(6)));
  assert.equal(await prisma.inventoryMovement.count({ where: { productId: raceProduct.id, type: "count" } }), 1);

  const noHistory = await prisma.productProduct.create({ data: { name: "Conteo sin diferencias", sku: "COUNT-ZERO-HISTORY", type: "goods", uomId: uom.id } });
  const noHistoryCount = await act(await counted(await newCount(noHistory), ["0"]), "confirmarConteo", manager);
  assert.equal(await prisma.inventoryMovement.count({ where: { productId: noHistory.id } }), 0);
  const noHistoryRead = await productService.read(prisma, admin, noHistory.id); assert.ok(noHistoryRead.ok);
  assert.equal((await productService.save(prisma, admin, { ...noHistoryRead.values, type: "service" })).ok, false);
  assert.equal((await operation.remove(prisma, manager, [{ id: noHistoryCount.id, revision: noHistoryCount.revision }])).ok, false);
  console.log("✓ Counts use current full-precision AVCO after other-location receipts, roll back late failures, reject concurrent stale adjustments and protect zero-difference history.");

  const mixedInput = countInput();
  const mixed = await act(await counted(await act(await save({ ...mixedInput, lineIds: [mixedInput.lineIds[0], ...[freeInitial, noHistory].map(selected => countInput(selected).lineIds[0])] }), "iniciarConteo", manager), ["0", "3", "0"]), "confirmarConteo", manager);
  const mixedMoves = await prisma.inventoryMovement.findMany({ where: { operationId: mixed.id } });
  assert.equal(mixedMoves.length, 2);
  assert.equal(mixedMoves.find(move => move.productId === countedProduct.id)?.sourceLocationId, la.internal.id);
  assert.equal(mixedMoves.find(move => move.productId === freeInitial.id)?.sourceLocationId, adjustment.id);
  assert.equal((await stock(la.internal.id, countedProduct.id)).quantity.toFixed(6), "0.000000");
  assert.equal((await stock(la.internal.id, freeInitial.id)).quantity.toFixed(6), "3.000000");

  await act(await actual(await act(await save(input(ra, "1", "25", raceProduct)), "programar"), ["1"]), "confirmar");
  const countBoundary = await counted(await newCount(raceProduct), ["6"]);
  const boundaryReceipt = await actual(await act(await reviewDraft(prisma, { place: la, who: admin, lines: [{ productId: raceProduct.id, uomId: raceProduct.uomId, quantity: "1" }] }), "programar"), ["1"]);
  const beforeBoundaryQuantity = (await stock(la.internal.id, raceProduct.id)).quantity.toFixed(6);
  const countBoundaryResults = await Promise.all([
    operation.action(prisma, manager, { id: countBoundary.id, revision: countBoundary.revision, action: "confirmarConteo" }),
    operation.action(prisma, admin, { id: boundaryReceipt.id, revision: boundaryReceipt.revision, action: "confirmar" }),
  ]);
  assert.ok(countBoundaryResults.some(result => result.ok), JSON.stringify(countBoundaryResults));
  const afterBoundaryQuantity = (await stock(la.internal.id, raceProduct.id)).quantity.toFixed(6);
  if (countBoundaryResults.every(result => result.ok)) assert.equal(afterBoundaryQuantity, "7.000000");
  else if (countBoundaryResults[0].ok) assert.equal(afterBoundaryQuantity, "6.000000");
  else {
    assert.equal(afterBoundaryQuantity, beforeBoundaryQuantity === "7.000000" ? "8.000000" : "9.000000");
    await rejected(countBoundary, "confirmarConteo", manager);
  }
  await assert.rejects(prisma.inventoryStock.update({ where: { id: beforeEqual.id }, data: { physicalVersion: -1 } }));
  await assert.rejects(prisma.inventoryOperationline.update({ where: { id: String(noHistoryCount.lineIds[0].id) }, data: { baseStockVersion: null } }));

  const missingReason = await save({ ...countInput(freeInitial), countReason: null });
  const missingReasonActive = await counted(await act(missingReason, "iniciarConteo", manager), ["3"]);
  await rejected(missingReasonActive, "confirmarConteo", manager); await act(missingReasonActive, "cancelar", manager);
  const missingDate = await save({ ...countInput(freeInitial), documentDate: null });
  const missingDateActive = await counted(await act(missingDate, "iniciarConteo", manager), ["3"]);
  await rejected(missingDateActive, "confirmarConteo", manager); await act(missingDateActive, "cancelar", manager);
  console.log("✓ Mixed surplus/shortage/unchanged lines, simultaneous count/placement ordering, snapshot SQL guards and required date/reason.");

  const bulkProducts = await prisma.productProduct.createManyAndReturn({ data: Array.from({ length: 50 }, (_, index) => ({ name: `Conteo lote ${index}`, sku: `COUNT-BULK-${index}`, type: "goods" as const, uomId: uom.id })) });
  // A new form can switch from an ordinary operation before its first save;
  // hidden execution values must not block or influence a later physical count.
  const bulkCount = await counted(await act(await save({ ...countInput(), lineIds: bulkProducts.map(selected => ({ ...countInput(selected).lineIds[0], plannedQuantity: "2", doneQuantity: "1", inputUnitCost: "1" })) }), "iniciarConteo", manager), Array(50).fill("1"));
  const bulkStarted = performance.now();
  await act(bulkCount, "confirmarConteo", manager);
  assert.equal(await prisma.inventoryMovement.count({ where: { operationId: bulkCount.id } }), 50);
  assert.equal(await prisma.inventoryStock.count({ where: { productId: { in: bulkProducts.map(selected => selected.id) }, quantity: "1" } }), 50);
  console.log(`✓ A complete 50-product count captures and adjusts atomically within the transaction limit (${Math.round(performance.now() - bulkStarted)} ms).`);
  const { rehearseTransferMigration } = await import("./inventory-transfer-migration");
  await rehearseTransferMigration(connectionString, schema, sql, checks + openingChecks + countChecks);
  }
  const transfers = modelService("inventory.branchtransfer"), transferLines = modelService("inventory.branchtransferline");
  const transferProduct = await prisma.productProduct.create({ data: { name: "Entre sucursales", sku: "BRANCH-TRANSFER", type: "goods", uomId: uom.id } });
  // Each operator is assigned only their own branch; no cross-branch assignment is needed.
  const sender = await actor("transfer_sender", "auxiliar"), receiverA = await actor("transfer_receiver", "auxiliar");
  await prisma.companyCoreUserCompanyIdsLink.deleteMany({ where: { source: { recordId: sender.id }, targetId: { not: a.id } } });
  await prisma.companyCoreUserCompanyIdsLink.deleteMany({ where: { source: { recordId: receiverA.id }, targetId: { not: b.id } } });
  const receiver = { ...receiverA, company: { id: b.id, name: b.name, parentId: root.id } };
  await full(ra, "40", "25", admin, transferProduct);
  function transferInput(amount = "10", selected = transferProduct) {
    const lineDefaults: Record<string, unknown> = { ...getModuleModel("inventory.branchtransferline")!.entry.contract.createDefaults() };
    delete lineDefaults.transferId;
    return { ...getModuleModel("inventory.branchtransfer")!.entry.contract.createDefaults(), operationTypeKey: transfer.id, sourceLocationKey: la.internal.id,
      destinationWarehouseKey: lb.warehouse.id, scheduledDate: "2026-12-10T18:00:00.000Z", arrivalDate: "2026-12-11T18:00:00.000Z",
      lineIds: [{ ...lineDefaults, productId: selected.id, uomId: selected.uomId, plannedQuantity: amount }],
    };
  }
  async function saveTransfer(values: Record<string, unknown>, who = sender) {
    const result = await withActor(who, () => transfers.save(prisma, who, values));
    assert.ok(result.ok, JSON.stringify({ ...result, clientErrors })); return result.values as Doc;
  }
  async function transferAction(record: Doc, action: string, who = sender, params?: Record<string, unknown>) {
    const result = await withActor(who, () => transfers.action(prisma, who, { id: record.id, revision: record.revision, action, ...(params ? { params } : {}) }));
    assert.ok(result.ok, JSON.stringify({ ...result, clientErrors })); return result.values as Doc;
  }
  async function receivePart(record: Doc, amount: string, who = receiver, selected = transferProduct) {
    return transferAction(record, "recibir", who, { productId: selected.id, quantity: amount });
  }
  let outbound = await saveTransfer(transferInput());
  assert.match(String(outbound.name), /^[^/]+\/[^/]+\/TRF-\d{6}$/);
  assert.equal((await transfers.read(prisma, receiver, outbound.id)).ok, false);
  assert.equal((await transfers.action(prisma, receiver, { id: outbound.id, revision: outbound.revision, action: "recibir", params: { productId: transferProduct.id, quantity: "1" } })).ok, false);
  outbound = await transferAction(outbound, "programar");
  assert.equal(outbound.lineIds[0].incomingQuantity, "10.000000");
  assert.equal((await transfers.read(prisma, receiver, outbound.id)).ok, true);
  assert.equal((await stock(la.internal.id, transferProduct.id)).outgoing.toFixed(), "10");
  assert.equal((await transfers.save(prisma, receiver, { ...outbound, reference: "forged" })).ok, false);
  outbound = await transferAction(outbound, "volverABorrador");
  assert.equal((await stock(la.internal.id, transferProduct.id)).outgoing.toFixed(), "0");
  assert.equal((await transfers.read(prisma, receiver, outbound.id)).ok, false);
  outbound = await transferAction(outbound, "programar");
  outbound = await saveTransfer({ ...outbound, lineIds: outbound.lineIds.map(line => ({ ...line, sendQuantity: "10" })) });
  const valuationBefore = await cost(root.id, transferProduct.id);
  outbound = await transferAction(outbound, "enviar", sender, { decision: "create" });
  const transit = await prisma.inventoryLocation.findFirstOrThrow({ where: { companyId: a.id, type: "transit" } });
  assert.equal((await stock(transit.id, transferProduct.id)).quantity.toFixed(), "10");
  assert.equal((await stock(la.internal.id, transferProduct.id)).quantity.toFixed(), "30");
  assert.equal((await stock(la.internal.id, transferProduct.id)).outgoing.toFixed(), "0");
  assert.equal((await cost(root.id, transferProduct.id)).value.toFixed(), valuationBefore.value.toFixed());
  assert.equal((await modelService("inventory.stock").read(prisma, receiver, (await stock(transit.id, transferProduct.id)).id)).ok, false);
  assert.equal((await modelService("inventory.location").read(prisma, receiver, transit.id)).ok, false);
  assert.equal((await transfers.action(prisma, sender, { id: outbound.id, revision: outbound.revision, action: "recibir", params: { productId: transferProduct.id, quantity: "1" } })).ok, false);
  assert.equal((await transfers.action(prisma, reader, { id: outbound.id, revision: outbound.revision, action: "enviar", params: { decision: "create" } })).ok, false);
  const sent = outbound;
  outbound = await receivePart(outbound, "8");
  assert.equal(outbound.lineIds[0].incomingQuantity, "2.000000");
  assert.equal(outbound.lineIds[0].transitQuantity, "2.000000");
  assert.equal(outbound.state, "transit");
  assert.equal((await stock(lb.receiving.id, transferProduct.id)).quantity.toFixed(), "8");
  assert.equal((await stock(transit.id, transferProduct.id)).quantity.toFixed(), "2");
  assert.equal((await transfers.action(prisma, receiver, { id: sent.id, revision: sent.revision, action: "recibir", params: { productId: transferProduct.id, quantity: "2" } })).ok, false);
  await full(ra, "10", "50", admin, transferProduct); // AVCO changes while shipment is in transit.
  const costAtArrival = await cost(root.id, transferProduct.id);
  outbound = await receivePart(outbound, "2");
  assert.equal(outbound.state, "completed");
  assert.equal((await stock(transit.id, transferProduct.id)).quantity.toFixed(), "0");
  const arrival = await prisma.inventoryMovement.findFirstOrThrow({ where: { branchTransferKey: outbound.id, companyId: b.id }, orderBy: { posting: "desc" } });
  assert.equal(arrival.unitCost.toFixed(), costAtArrival.averageCost.toFixed());
  assert.equal((await cost(root.id, transferProduct.id)).value.toFixed(), costAtArrival.value.toFixed());
  const localReceipt = await operation.read(prisma, receiver, arrival.operationId); assert.ok(localReceipt.ok, JSON.stringify(localReceipt));
  assert.equal((await operation.save(prisma, receiver, localReceipt.values)).ok, false);
  assert.equal((await transfers.save(prisma, sender, { ...outbound, lineIds: outbound.lineIds.map(line => ({ ...line, sentQuantity: "99" })) })).ok, false);
  assert.equal((await transferLines.save(prisma, receiver, { ...outbound.lineIds[0], receivedQuantity: "0" })).ok, false);
  console.log("✓ Cross-branch shipment 10 → receipt 8 + 2: private origin, single-branch operators, immutable local facts and current AVCO conserved.");

  const { relatedLinkSummaries: transferLinks, relatedRecordExists: transferRelatedExists } = await import("../src/lib/modules/related-links.server");
  const sourceLinks = await transferLinks("inventory.branchtransfer", outbound.id, ["operationIds"], sender);
  const recipientLinks = await transferLinks("inventory.branchtransfer", outbound.id, ["operationIds"], receiver);
  assert.ok(sourceLinks.ok); assert.ok(recipientLinks.ok);
  assert.equal(sourceLinks.links[0]?.count, 1); assert.equal(recipientLinks.links[0]?.count, 2);
  const sendDocument = await prisma.inventoryOperation.findFirstOrThrow({ where: { branchTransferKey: outbound.id, transferStage: "send" } });
  assert.equal(await transferRelatedExists("inventory.branchtransfer", "operationIds", outbound.id, sendDocument.id, receiver), false);
  let partialTransfer = await transferAction(await saveTransfer(transferInput("5")), "programar");
  partialTransfer = await saveTransfer({ ...partialTransfer, lineIds: partialTransfer.lineIds.map(line => ({ ...line, sendQuantity: "3" })) });
  partialTransfer = await transferAction(partialTransfer, "enviar", sender, { decision: "create" });
  const remainder = await prisma.inventoryBranchtransfer.findFirstOrThrow({ where: { backorderKey: partialTransfer.id } });
  assert.equal(remainder.state, "scheduled");
  assert.equal((await stock(la.internal.id, transferProduct.id)).outgoing.toFixed(), "2");
  assert.equal((await stock(transit.id, transferProduct.id)).quantity.toFixed(), "3");
  let otherShipment = await transferAction(await saveTransfer(transferInput("5")), "programar");
  otherShipment = await saveTransfer({ ...otherShipment, lineIds: otherShipment.lineIds.map(line => ({ ...line, sendQuantity: "5" })) });
  otherShipment = await transferAction(otherShipment, "enviar", sender, { decision: "create" });
  assert.equal(otherShipment.lineIds[0].sentQuantity, "5.000000");
  assert.equal((await stock(transit.id, transferProduct.id)).quantity.toFixed(), "8");
  const deniedLarge = await transfers.action(prisma, receiver, { id: partialTransfer.id, revision: partialTransfer.revision, action: "recibir", params: { productId: transferProduct.id, quantity: "4" } });
  assert.equal(deniedLarge.ok, false);
  assert.equal((await stock(transit.id, transferProduct.id)).quantity.toFixed(), "8");
  const receiveRace = await Promise.all([1, 2].map(() => withActor(receiver, () => transfers.action(prisma, receiver, { id: partialTransfer.id, revision: partialTransfer.revision, action: "recibir", params: { productId: transferProduct.id, quantity: "2" } }))));
  assert.equal(receiveRace.filter(result => result.ok).length, 1, JSON.stringify(receiveRace));
  assert.equal((await stock(transit.id, transferProduct.id)).quantity.toFixed(), "6");
  assert.equal(await prisma.inventoryLocation.count({ where: { companyId: a.id, type: "transit" } }), 1);
  const latestPartial = await transfers.read(prisma, receiver, partialTransfer.id); assert.ok(latestPartial.ok);
  await prisma.accessModelOverride.create({ data: { groupId: "inventory.auxiliar", model: "inventory.operation", read: true, create: false, write: true, unlink: false } });
  const beforeFailedReceipt = await stock(transit.id, transferProduct.id);
  assert.equal((await transfers.action(prisma, receiver, { id: partialTransfer.id, revision: (latestPartial.values as Doc).revision, action: "recibir", params: { productId: transferProduct.id, quantity: "1" } })).ok, false);
  assert.equal((await stock(transit.id, transferProduct.id)).physicalVersion, beforeFailedReceipt.physicalVersion);
  assert.equal((await stock(transit.id, transferProduct.id)).quantity.toFixed(), "6");
  await prisma.accessModelOverride.delete({ where: { groupId_model: { groupId: "inventory.auxiliar", model: "inventory.operation" } } });
  console.log("✓ Partial send/backorder, per-transfer remainders, concurrent receipts and late-permission rollback.");
  assert.equal((await transfers.save(prisma, sender, { ...transferInput(), destinationWarehouseKey: lc.warehouse.id })).ok, false);
  assert.equal((await transfers.read(prisma, atC, outbound.id)).ok, false);
  const transferProductsService = modelService("product.product");
  const otherUnit = await prisma.productUom.create({ data: { name: "Otra UdM", code: "OTHER-TRF", quantityStep: "1" } });
  const publishedProduct = await transferProductsService.read(prisma, admin, transferProduct.id); assert.ok(publishedProduct.ok);
  assert.equal((await transferProductsService.save(prisma, admin, { ...publishedProduct.values, uomId: otherUnit.id })).ok, false);
  const hiddenDraft = await saveTransfer(transferInput("1"));
  const hiddenCancelled = await transferAction(hiddenDraft, "cancelar");
  assert.equal((await transfers.read(prisma, receiver, hiddenCancelled.id)).ok, false);
  const blocked = await transferAction(await saveTransfer(transferInput("1")), "programar");
  const blockedReady = await saveTransfer({ ...blocked, lineIds: blocked.lineIds.map(line => ({ ...line, sendQuantity: "1" })) });
  await prisma.inventoryLocation.update({ where: { id: transit.id }, data: { active: false } });
  const blockedCount = await prisma.inventoryOperation.count({ where: { branchTransferKey: blocked.id } });
  assert.equal((await transfers.action(prisma, sender, { id: blockedReady.id, revision: blockedReady.revision, action: "enviar", params: { decision: "create" } })).ok, false);
  assert.equal(await prisma.inventoryOperation.count({ where: { branchTransferKey: blocked.id } }), blockedCount);
  assert.equal(await prisma.inventoryLocation.count({ where: { companyId: a.id, type: "transit" } }), 1);
  await prisma.inventoryLocation.update({ where: { id: transit.id }, data: { active: true } });
  await assert.rejects(prisma.inventoryLocation.create({ data: { name: "Duplicado", companyId: a.id, type: "transit" } }));
  const transferBulkProducts = await prisma.productProduct.createManyAndReturn({ data: Array.from({ length: 50 }, (_, index) => ({ name: `Traslado lote ${index}`, sku: `TRANSFER-BULK-${index}`, type: "goods" as const, uomId: uom.id })) });
  const batchReceiptInput = input(ra, "1", "1", transferBulkProducts[0]);
  let batchReceipt = await act(await save({ ...batchReceiptInput, lineIds: transferBulkProducts.map(selected => ({ ...batchReceiptInput.lineIds[0], productId: selected.id, uomId: selected.uomId })) }), "programar");
  batchReceipt = await actual(batchReceipt, Array(50).fill("1")); await shelve(await act(batchReceipt, "confirmar"));
  const batchInput = transferInput("1", transferBulkProducts[0]);
  let batchTransfer = await transferAction(await saveTransfer({ ...batchInput, lineIds: transferBulkProducts.map(selected => ({ ...batchInput.lineIds[0], productId: selected.id, uomId: selected.uomId })) }), "programar");
  batchTransfer = await saveTransfer({ ...batchTransfer, lineIds: batchTransfer.lineIds.map(line => ({ ...line, sendQuantity: "1" })) });
  const batchStart = performance.now();
  batchTransfer = await transferAction(batchTransfer, "enviar", sender, { decision: "create" });
  assert.equal(await prisma.inventoryMovement.count({ where: { branchTransferKey: batchTransfer.id } }), 50);
  assert.equal(await prisma.inventoryStock.count({ where: { locationId: transit.id, productId: { in: transferBulkProducts.map(product => product.id) }, quantity: "1" } }), 50);
  console.log(`✓ Cross-matrix/forged access, hidden cancelled drafts, inactive transit, SQL uniqueness and atomic 50-product shipment (${Math.round(performance.now() - batchStart)} ms).`);
  console.log("✓ Inventory flow verified in its disposable PostgreSQL schema; ERP data untouched.");
  const zeroProduct = await prisma.productProduct.create({ data: { name: "Costo cero en tránsito", sku: "TRF-ZERO", type: "goods", uomId: uom.id } });
  const zeroInput = input(ra, "3", "0", zeroProduct);
  let zeroReceipt = await act(await save({ ...zeroInput, lineIds: zeroInput.lineIds.map(line => ({ ...line, costReason: "Entrada gratuita de fixture" })) }), "programar");
  zeroReceipt = await actual(zeroReceipt, ["3"]); await shelve(await act(zeroReceipt, "confirmar"));
  let zeroShipment = await transferAction(await saveTransfer(transferInput("2", zeroProduct)), "programar");
  zeroShipment = await saveTransfer({ ...zeroShipment, lineIds: zeroShipment.lineIds.map(line => ({ ...line, sendQuantity: "2" })) });
  zeroShipment = await transferAction(zeroShipment, "enviar", sender, { decision: "create" });
  zeroShipment = await receivePart(zeroShipment, "2", receiver, zeroProduct);
  assert.equal(zeroShipment.state, "completed"); assert.equal((await cost(root.id, zeroProduct.id)).value.toFixed(), "0");
  const fractionUnit = await prisma.productUom.create({ data: { name: "Milésimos", code: "TRF-FRAC", quantityStep: "0.001" } });
  const fractionProduct = await prisma.productProduct.create({ data: { name: "Tránsito fraccionario", sku: "TRF-FRACTION", type: "goods", uomId: fractionUnit.id } });
  await full(ra, "1.234", "3.123456", admin, fractionProduct);
  let fractionShipment = await transferAction(await saveTransfer(transferInput("0.123", fractionProduct)), "programar");
  fractionShipment = await saveTransfer({ ...fractionShipment, lineIds: fractionShipment.lineIds.map(line => ({ ...line, sendQuantity: "0.123" })) });
  fractionShipment = await transferAction(fractionShipment, "enviar", sender, { decision: "create" });
  const fractionValue = await cost(root.id, fractionProduct.id);
  assert.equal((await transfers.action(prisma, receiver, { id: fractionShipment.id, revision: fractionShipment.revision, action: "recibir", params: { productId: fractionProduct.id, quantity: "0.0001" } })).ok, false);
  fractionShipment = await receivePart(fractionShipment, "0.120", receiver, fractionProduct);
  fractionShipment = await receivePart(fractionShipment, "0.003", receiver, fractionProduct);
  assert.equal(fractionShipment.state, "completed"); assert.equal((await cost(root.id, fractionProduct.id)).value.toFixed(), fractionValue.value.toFixed());
  console.log("Transfer local links, zero AVCO and exact fractional partial receptions verified.");
  const neverTransferType = await operationType(la, "transfer", "never");
  let neverTransfer = await transferAction(await saveTransfer({ ...transferInput("5"), operationTypeKey: neverTransferType.id }), "programar");
  neverTransfer = await saveTransfer({ ...neverTransfer, lineIds: neverTransfer.lineIds.map(line => ({ ...line, sendQuantity: "3" })) });
  await prisma.inventoryOperationtype.update({ where: { id: neverTransferType.id }, data: { backorderPolicy: "ask" } });
  assert.equal((await transfers.action(prisma, sender, { id: neverTransfer.id, revision: neverTransfer.revision, action: "enviar", params: { decision: "create" } })).ok, false);
  neverTransfer = await transferAction(neverTransfer, "enviar", sender, { decision: "cancel" });
  assert.equal(neverTransfer.backorderPolicy, "never");
  assert.equal(await prisma.inventoryBranchtransfer.count({ where: { backorderKey: neverTransfer.id } }), 0);
  const alwaysTransferType = await operationType(la, "transfer", "always");
  let alwaysTransfer = await transferAction(await saveTransfer({ ...transferInput("5"), operationTypeKey: alwaysTransferType.id }), "programar");
  alwaysTransfer = await saveTransfer({ ...alwaysTransfer, lineIds: alwaysTransfer.lineIds.map(line => ({ ...line, sendQuantity: "3" })) });
  await prisma.inventoryOperationtype.update({ where: { id: alwaysTransferType.id }, data: { backorderPolicy: "never" } });
  alwaysTransfer = await transferAction(alwaysTransfer, "enviar", sender, { decision: "cancel" });
  const alwaysPending = await prisma.inventoryBranchtransfer.findFirstOrThrow({ where: { backorderKey: alwaysTransfer.id } });
  assert.equal(alwaysPending.backorderPolicy, "always");
  assert.equal((await prisma.inventoryBranchtransferline.findFirstOrThrow({ where: { transferId: alwaysPending.id } })).plannedQuantity.toFixed(), "2");
  console.log("Transfer Never/Always policies and inherited immutable policy copies verified.");
  const { rehearseResolutionMigration } = await import("./inventory-resolution-migration");
  await rehearseResolutionMigration(connectionString, schema, sql, checks + openingChecks + countChecks + transferChecks);

  const resolutions = modelService("inventory.transitresolution");
  type ResolutionDoc = Record<string, unknown> & { id: string; revision: string };
  async function saveResolution(values: Record<string, unknown>, who = sender) {
    const result = await withActor(who, () => resolutions.save(prisma, who, values));
    assert.ok(result.ok, JSON.stringify({ ...result, clientErrors })); return result.values as ResolutionDoc;
  }
  async function resolutionAction(record: ResolutionDoc, action: string, who = admin, params?: Record<string, unknown>) {
    const result = await withActor(who, () => resolutions.action(prisma, who, { id: record.id, revision: record.revision, action, ...(params ? { params } : {}) }));
    assert.ok(result.ok, JSON.stringify({ ...result, clientErrors })); return result.values as ResolutionDoc;
  }
  async function readResolution(record: ResolutionDoc, who = admin) {
    const result = await withActor(who, () => resolutions.read(prisma, who, record.id));
    assert.ok(result.ok, JSON.stringify(result)); return result.values as ResolutionDoc;
  }
  async function freshTransfer(record: Doc, who = sender) {
    const result = await withActor(who, () => transfers.read(prisma, who, record.id));
    assert.ok(result.ok, JSON.stringify(result)); return result.values as Doc;
  }
  function resolutionInput(shipment: Doc, type: "loss" | "recovery" | "rejection", amount: string, extra: Record<string, unknown> = {}) {
    return { ...getModuleModel("inventory.transitresolution")!.entry.contract.createDefaults(), transferId: shipment.id, type,
      productId: shipment.lineIds[0].productId, uomId: shipment.lineIds[0].uomId, quantity: amount, reason: "Hecho físico comprobado de fixture", ...extra };
  }
  async function ship(selected: typeof product, amount: string) {
    let shipment = await transferAction(await saveTransfer(transferInput(amount, selected)), "programar");
    shipment = await saveTransfer({ ...shipment, lineIds: shipment.lineIds.map(line => ({ ...line, sendQuantity: amount })) });
    return transferAction(shipment, "enviar", sender, { decision: "create" });
  }
  const lossProduct = await prisma.productProduct.create({ data: { name: "Bajas y recuperaciones", sku: "RES-LOSS", type: "goods", uomId: uom.id } });
  await full(ra, "10", "80", admin, lossProduct);
  let lossShipment = await ship(lossProduct, "10");
  const adjustmentA = await prisma.inventoryLocation.create({ data: { name: "Ajuste de tránsito", type: "adjustment", companyId: a.id } });
  let lossDoc = await saveResolution(resolutionInput(lossShipment, "loss", "2"));
  assert.equal((await resolutions.read(prisma, receiver, lossDoc.id)).ok, false, "Destination cannot discover source drafts");
  assert.equal((await resolutions.action(prisma, sender, { id: lossDoc.id, revision: lossDoc.revision, action: "confirmarBaja", params: { adjustmentLocationId: adjustmentA.id } })).ok, false);
  assert.equal((await resolutions.action(prisma, reader, { id: lossDoc.id, revision: lossDoc.revision, action: "confirmarBaja", params: { adjustmentLocationId: adjustmentA.id } })).ok, false);
  lossDoc = await resolutionAction(lossDoc, "confirmarBaja", admin, { adjustmentLocationId: adjustmentA.id });
  assert.equal((await stock(transit.id, lossProduct.id)).quantity.toFixed(), "8");
  assert.equal((await cost(root.id, lossProduct.id)).value.toFixed(), "640");
  assert.equal((await resolutions.read(prisma, receiver, lossDoc.id)).ok, true);
  assert.equal((await resolutions.save(prisma, admin, { ...lossDoc, quantity: "1" })).ok, false);
  assert.equal((await resolutions.action(prisma, atB, { id: lossDoc.id, revision: lossDoc.revision, action: "confirmarBaja", params: { adjustmentLocationId: adjustmentA.id } })).ok, false);
  await full(ra, "2", "160", admin, lossProduct);
  let recovery = await saveResolution(resolutionInput(lossShipment, "recovery", "1", { lossId: lossDoc.id }));
  assert.equal((await resolutions.action(prisma, sender, { id: recovery.id, revision: recovery.revision, action: "confirmarRecuperacion" })).ok, false);
  recovery = await resolutionAction(recovery, "confirmarRecuperacion");
  assert.equal((await cost(root.id, lossProduct.id)).value.toFixed(), "1040");
  assert.equal((await cost(root.id, lossProduct.id)).quantity.toFixed(), "11");
  assert.equal((await cost(root.id, lossProduct.id)).averageCost.toFixed(12), "94.545454545455");
  const restored = await prisma.inventoryMovement.findFirstOrThrow({ where: { operation: { transitResolutionId: recovery.id } } });
  assert.equal(restored.value.toFixed(), "80");
  assert.equal(restored.unitCost.toFixed(), "80");
  lossShipment = await freshTransfer(lossShipment);
  const lossDraftTooLarge = await saveResolution(resolutionInput(lossShipment, "recovery", "2", { lossId: lossDoc.id }));
  assert.equal((await resolutions.action(prisma, admin, { id: lossDraftTooLarge.id, revision: lossDraftTooLarge.revision, action: "confirmarRecuperacion" })).ok, false);
  const beforeArrival = await cost(root.id, lossProduct.id);
  lossShipment = await receivePart(lossShipment, "9", receiver, lossProduct);
  assert.equal(lossShipment.state, "completed");
  assert.equal((await cost(root.id, lossProduct.id)).value.toFixed(), beforeArrival.value.toFixed());
  const lastRecovery = await resolutionAction(await saveResolution(resolutionInput(lossShipment, "recovery", "1", { lossId: lossDoc.id })), "confirmarRecuperacion");
  assert.equal(lastRecovery.state, "confirmed");
  lossShipment = await freshTransfer(lossShipment);
  assert.equal(lossShipment.state, "transit", "Recovery reopens a physically resolved shipment");
  lossShipment = await receivePart(lossShipment, "1", receiver, lossProduct);
  assert.equal(lossShipment.state, "completed");
  assert.equal((await readResolution(lossDoc)).pendingQuantity, "0.000000");
  assert.equal((await resolutions.read(prisma, atC, lossDoc.id)).ok, false);
  const third = await prisma.companyCompany.create({ data: { name: "Tercera de matriz A", code: "THR-A", parentId: root.id } });
  await prisma.companyCoreUserCompanyIdsLink.create({ data: { sourceId: (await prisma.companyCoreUser.findUniqueOrThrow({ where: { recordId: admin.id } })).id, targetId: third.id } });
  const atThird = { ...admin, company: { id: third.id, name: third.name, parentId: root.id } };
  assert.equal((await resolutions.read(prisma, atThird, lossDoc.id)).ok, false);
  const thirdLinks = await transferLinks("inventory.branchtransfer", lossShipment.id, ["resolutionIds"], atThird);
  assert.ok(thirdLinks.ok); assert.deepEqual(thirdLinks.links, []);
  const sharedLoss = await resolutions.read(prisma, { ...reader, company: receiver.company }, lossDoc.id);
  assert.ok(sharedLoss.ok); assert.equal("value" in sharedLoss.values, false); assert.equal("unitCost" in sharedLoss.values, false);
  const privateLossMovement = await prisma.inventoryMovement.findFirstOrThrow({ where: { operation: { transitResolutionId: lossDoc.id } } });
  assert.equal((await modelService("inventory.movement").read(prisma, receiver, privateLossMovement.id)).ok, false);
  console.log("✓ Source-only admin losses/recoveries, current AVCO, original recovery cost, partial caps, privacy and reopening without double valuation.");

  const returnProduct = await prisma.productProduct.create({ data: { name: "Rechazo y retorno", sku: "RES-RETURN", type: "goods", uomId: uom.id } });
  await full(ra, "10", "25", admin, returnProduct);
  let returningShipment = await ship(returnProduct, "10");
  let rejection = await saveResolution(resolutionInput(returningShipment, "rejection", "4", { scheduledDate: "2026-12-01T18:00:00.000Z" }), receiver);
  assert.equal((await resolutions.read(prisma, sender, rejection.id)).ok, false);
  assert.equal((await resolutions.action(prisma, admin, { id: rejection.id, revision: rejection.revision, action: "rechazar" })).ok, false);
  rejection = await resolutionAction(rejection, "rechazar", receiver);
  assert.equal(rejection.state, "scheduled"); assert.equal(rejection.pendingQuantity, "4.000000");
  returningShipment = await freshTransfer(returningShipment);
  assert.equal(returningShipment.lineIds[0].incomingQuantity, "6.000000");
  assert.equal(returningShipment.lineIds[0].returnQuantity, "4.000000");
  assert.equal((await stock(transit.id, returnProduct.id)).quantity.toFixed(), "10");
  assert.equal((await stock(la.internal.id, returnProduct.id)).quantity.toFixed(), "0");
  assert.equal((await resolutions.action(prisma, receiver, { id: rejection.id, revision: rejection.revision, action: "reprogramar", params: { date: "2026-12-12T18:00:00.000Z" } })).ok, false);
  rejection = await resolutionAction(rejection, "reprogramar", sender, { date: "2026-12-12T18:00:00.000Z" });
  assert.equal((await resolutions.action(prisma, sender, { id: rejection.id, revision: rejection.revision, action: "cancelar" })).ok, false);
  assert.equal((await transfers.action(prisma, receiver, { id: returningShipment.id, revision: returningShipment.revision, action: "recibir", params: { productId: returnProduct.id, quantity: "7" } })).ok, false);
  const returnParams = { quantity: "1" };
  assert.equal((await resolutions.action(prisma, receiver, { id: rejection.id, revision: rejection.revision, action: "recibirRetorno", params: returnParams })).ok, false);
  rejection = await resolutionAction(rejection, "recibirRetorno", sender, returnParams);
  assert.equal(rejection.pendingQuantity, "3.000000"); assert.equal(rejection.returnedQuantity, "1.000000");
  returningShipment = await freshTransfer(returningShipment);
  let returnLoss = await saveResolution(resolutionInput(returningShipment, "loss", "1", { bucket: "return", returnId: rejection.id }));
  returnLoss = await resolutionAction(returnLoss, "confirmarBaja", admin, { adjustmentLocationId: adjustmentA.id });
  rejection = await readResolution(rejection);
  assert.equal(rejection.pendingQuantity, "2.000000");
  assert.equal((await cost(root.id, returnProduct.id)).quantity.toFixed(), "9");
  await resolutionAction(await saveResolution(resolutionInput(returningShipment, "recovery", "1", { bucket: "return", returnId: rejection.id, lossId: returnLoss.id })), "confirmarRecuperacion");
  rejection = await readResolution(rejection);
  assert.equal(rejection.pendingQuantity, "3.000000");
  const returnValuation = await cost(root.id, returnProduct.id);
  rejection = await resolutionAction(rejection, "recibirRetorno", sender, { ...returnParams, quantity: "3" });
  assert.equal(rejection.state, "confirmed"); assert.equal(rejection.returnedQuantity, "4.000000");
  assert.equal((await stock(la.receiving.id, returnProduct.id)).quantity.toFixed(), "4");
  assert.equal((await stock(la.internal.id, returnProduct.id)).quantity.toFixed(), "0", "Returned goods are not available before their review");
  await review(prisma, { place: la, who: sender, lines: [{ productId: returnProduct.id, uomId: returnProduct.uomId, quantity: "4" }] });
  assert.equal((await stock(la.internal.id, returnProduct.id)).quantity.toFixed(), "4");
  assert.equal((await cost(root.id, returnProduct.id)).value.toFixed(), returnValuation.value.toFixed());
  returningShipment = await receivePart(await freshTransfer(returningShipment), "6", receiver, returnProduct);
  assert.equal(returningShipment.state, "completed");
  assert.equal((await stock(transit.id, returnProduct.id)).quantity.toFixed(), "0");
  assert.equal((await stock(lb.receiving.id, returnProduct.id)).quantity.toFixed(), "6");
  assert.equal((await cost(root.id, returnProduct.id)).value.toFixed(), "250");
  const returnDocument = await prisma.inventoryOperation.findFirstOrThrow({ where: { transitResolutionId: rejection.id, transferStage: "return" } });
  assert.equal((await operation.read(prisma, receiver, returnDocument.id)).ok, false);
  const returnRead = await operation.read(prisma, sender, returnDocument.id); assert.ok(returnRead.ok);
  assert.equal((await operation.save(prisma, sender, returnRead.values)).ok, false);
  console.log("✓ Rejection preserves physical/value, schedules dated origin arrivals, supports partial returns/reprogramming and isolates losses/recoveries of rejected goods.");
  const multiReturnShipment = await ship(returnProduct, "4");
  let firstReturn = await resolutionAction(await saveResolution(resolutionInput(multiReturnShipment, "rejection", "1", { scheduledDate: "2026-12-12T18:00:00.000Z" }), receiver), "rechazar", receiver);
  let otherReturn = await resolutionAction(await saveResolution(resolutionInput(multiReturnShipment, "rejection", "3", { scheduledDate: "2026-12-13T18:00:00.000Z" }), receiver), "rechazar", receiver);
  const excessiveReturnLoss = await saveResolution(resolutionInput(multiReturnShipment, "loss", "2", { bucket: "return", returnId: firstReturn.id }));
  assert.equal((await resolutions.action(prisma, admin, { id: excessiveReturnLoss.id, revision: excessiveReturnLoss.revision, action: "confirmarBaja", params: { adjustmentLocationId: adjustmentA.id } })).ok, false);
  const entireReturnLoss = await resolutionAction(await saveResolution(resolutionInput(multiReturnShipment, "loss", "1", { bucket: "return", returnId: firstReturn.id })), "confirmarBaja", admin, { adjustmentLocationId: adjustmentA.id });
  firstReturn = await readResolution(firstReturn);
  assert.equal(firstReturn.state, "confirmed"); assert.equal(firstReturn.pendingQuantity, "0.000000");
  otherReturn = await resolutionAction(otherReturn, "recibirRetorno", sender, { ...returnParams, quantity: "3" });
  assert.equal((await freshTransfer(multiReturnShipment)).state, "completed");
  await resolutionAction(await saveResolution(resolutionInput(multiReturnShipment, "recovery", "1", { bucket: "return", returnId: firstReturn.id, lossId: entireReturnLoss.id })), "confirmarRecuperacion");
  firstReturn = await readResolution(firstReturn);
  assert.equal(firstReturn.state, "scheduled"); assert.equal(firstReturn.pendingQuantity, "1.000000");
  assert.equal((await freshTransfer(multiReturnShipment)).state, "transit");
  assert.equal((await readResolution(otherReturn)).pendingQuantity, "0.000000");
  await resolutionAction(firstReturn, "recibirRetorno", sender, returnParams);
  assert.equal((await freshTransfer(multiReturnShipment)).state, "completed");
  assert.equal((await cost(root.id, returnProduct.id)).value.toFixed(), "250");
  console.log("✓ Each rejection owns its return remainder; recovering a fully lost return reopens only that return and its shipment.");

  const raceProduct = await prisma.productProduct.create({ data: { name: "Carrera de tránsito", sku: "RES-RACE", type: "goods", uomId: uom.id } });
  await full(ra, "3", "10", admin, raceProduct);
  const raceShipment = await ship(raceProduct, "3");
  const raceLoss = await saveResolution(resolutionInput(raceShipment, "loss", "2"));
  const competing = await Promise.all([
    withActor(receiver, () => transfers.action(prisma, receiver, { id: raceShipment.id, revision: raceShipment.revision, action: "recibir", params: { productId: raceProduct.id, quantity: "2" } })),
    withActor(admin, () => resolutions.action(prisma, admin, { id: raceLoss.id, revision: raceLoss.revision, action: "confirmarBaja", params: { adjustmentLocationId: adjustmentA.id } })),
  ]);
  assert.equal(competing.filter(result => result.ok).length, 1, JSON.stringify(competing));
  assert.equal((await stock(transit.id, raceProduct.id)).quantity.toFixed(), "1");
  let rollbackLoss = await saveResolution(resolutionInput(await freshTransfer(raceShipment), "loss", "1"));
  const beforeRollback = await cost(root.id, raceProduct.id), beforeRollbackStock = await stock(transit.id, raceProduct.id);
  await prisma.accessModelOverride.create({ data: { groupId: "inventory.admin", model: "inventory.operation", read: true, create: false, write: true, unlink: false } });
  const inventoryAdmin = await actor("resolution_admin", "admin");
  assert.equal((await resolutions.action(prisma, inventoryAdmin, { id: rollbackLoss.id, revision: rollbackLoss.revision, action: "confirmarBaja", params: { adjustmentLocationId: adjustmentA.id } })).ok, false);
  assert.equal((await cost(root.id, raceProduct.id)).value.toFixed(), beforeRollback.value.toFixed());
  assert.equal((await stock(transit.id, raceProduct.id)).physicalVersion, beforeRollbackStock.physicalVersion);
  assert.equal(await prisma.inventoryMovement.count({ where: { operation: { transitResolutionId: rollbackLoss.id } } }), 0);
  await prisma.accessModelOverride.delete({ where: { groupId_model: { groupId: "inventory.admin", model: "inventory.operation" } } });
  rollbackLoss = await resolutionAction(rollbackLoss, "confirmarBaja", inventoryAdmin, { adjustmentLocationId: adjustmentA.id });
  const rec1 = await saveResolution(resolutionInput(raceShipment, "recovery", "1", { lossId: rollbackLoss.id }));
  const rec2 = await saveResolution(resolutionInput(raceShipment, "recovery", "1", { lossId: rollbackLoss.id }));
  const recoveryRace = await Promise.all([rec1, rec2].map(row => withActor(inventoryAdmin, () => resolutions.action(prisma, inventoryAdmin, { id: row.id, revision: row.revision, action: "confirmarRecuperacion" }))));
  assert.equal(recoveryRace.filter(result => result.ok).length, 1, JSON.stringify(recoveryRace));
  assert.equal((await stock(transit.id, raceProduct.id)).quantity.toFixed(), "1");
  console.log("✓ Concurrent reception/loss and competing recoveries reject double consumption; late permission failures roll back physical versions, postings and value.");
  const residueProduct = await prisma.productProduct.create({ data: { name: "Residuo de baja", sku: "RES-RESIDUE", type: "goods", uomId: uom.id } });
  await full(ra, "1", "1", admin, residueProduct);
  const freeInput = input(ra, "2", "0", residueProduct);
  const freeDraft = await save({ ...freeInput, lineIds: freeInput.lineIds.map(line => ({ ...line, costReason: "Mercancía gratuita de fixture" })) });
  await shelve(await act(await actual(await act(freeDraft, "programar"), ["2"]), "confirmar"));
  let residueShipment = await ship(residueProduct, "3");
  const residueLoss = await resolutionAction(await saveResolution(resolutionInput(residueShipment, "loss", "3")), "confirmarBaja", admin, { adjustmentLocationId: adjustmentA.id });
  assert.equal((await cost(root.id, residueProduct.id)).quantity.toFixed(), "0");
  assert.equal((await cost(root.id, residueProduct.id)).value.toFixed(), "0");
  const lostResidue = await prisma.inventoryMovement.findFirstOrThrow({ where: { operation: { transitResolutionId: residueLoss.id } } });
  assert.equal(lostResidue.unitCost.toFixed(12), "0.333333333333"); assert.equal(lostResidue.value.toFixed(), "1");
  let residueRecovery = await saveResolution(resolutionInput(residueShipment, "recovery", "1", { lossId: residueLoss.id }));
  await prisma.accessModelOverride.create({ data: { groupId: "inventory.admin", model: "inventory.operation", read: true, create: false, write: true, unlink: false } });
  assert.equal((await resolutions.action(prisma, inventoryAdmin, { id: residueRecovery.id, revision: residueRecovery.revision, action: "confirmarRecuperacion" })).ok, false);
  assert.equal((await readResolution(residueLoss)).recoveredQuantity, "0.000000");
  assert.equal((await cost(root.id, residueProduct.id)).value.toFixed(), "0");
  await prisma.accessModelOverride.delete({ where: { groupId_model: { groupId: "inventory.admin", model: "inventory.operation" } } });
  residueRecovery = await resolutionAction(residueRecovery, "confirmarRecuperacion", inventoryAdmin);
  for (let index = 0; index < 2; index++) await resolutionAction(await saveResolution(resolutionInput(residueShipment, "recovery", "1", { lossId: residueLoss.id })), "confirmarRecuperacion");
  const residueRestored = await prisma.inventoryMovement.findMany({ where: { type: "recovery", operation: { transitResolution: { lossId: residueLoss.id } } }, orderBy: { posting: "asc" } });
  assert.deepEqual(residueRestored.map(row => row.value.toFixed(12)), ["0.333333333333", "0.333333333333", "0.333333333334"]);
  residueShipment = await receivePart(await freshTransfer(residueShipment), "3", receiver, residueProduct);
  assert.equal(residueShipment.state, "completed"); assert.equal((await cost(root.id, residueProduct.id)).value.toFixed(), "1");
  const zeroResShipment = await ship(zeroProduct, "1");
  const zeroLoss = await resolutionAction(await saveResolution(resolutionInput(zeroResShipment, "loss", "1")), "confirmarBaja", admin, { adjustmentLocationId: adjustmentA.id });
  const zeroRecovery = await resolutionAction(await saveResolution(resolutionInput(zeroResShipment, "recovery", "1", { lossId: zeroLoss.id })), "confirmarRecuperacion");
  assert.equal((await prisma.inventoryMovement.findFirstOrThrow({ where: { operation: { transitResolutionId: zeroRecovery.id } } })).value.toFixed(), "0");
  assert.equal((await resolutions.save(prisma, sender, resolutionInput(fractionShipment, "loss", "0.0001"))).ok, false);
  assert.equal((await resolutions.save(prisma, sender, resolutionInput(lossShipment, "recovery", "1", { lossId: residueLoss.id }))).ok, false);
  assert.equal((await transfers.save(prisma, sender, { ...await freshTransfer(lossShipment), lineIds: (await freshTransfer(lossShipment)).lineIds.map(row => ({ ...row, lostQuantity: "99" })) })).ok, false);
  const protectedLine = await prisma.inventoryBranchtransferline.findFirstOrThrow({ where: { transferId: returningShipment.id } });
  await assert.rejects(prisma.inventoryBranchtransferline.update({ where: { id: protectedLine.id }, data: { rejectedQuantity: "100" } }));
  await assert.rejects(prisma.inventoryTransitresolution.update({ where: { id: zeroLoss.id }, data: { pendingQuantity: "100" } }));
  console.log("✓ Full-loss exhaustion and exact final recovery residue, zero original cost, late recovery rollback, quantity steps, forged links/counters and SQL guards.");
  await verifyQuarantineFlow();
  await verifyReturnFlow();
  await verifyCompletionFlow();
  // Run after predecessor-migration rehearsals: this fixture adds real quarantine facts.
  // One arrival, one immutable document, with exactly the quantities explicitly supplied.
  const arrivalParams = (items: { productId: string; quantity: string }[], extra: Record<string, unknown> = {}) => ({ items: JSON.stringify(items), ...extra });
  const batchCosts = await prisma.inventoryValuation.findMany({ where: { productId: { in: transferBulkProducts.map(row => row.id) } }, orderBy: { productId: "asc" }, select: { productId: true, quantity: true, value: true, averageCost: true } });
  const arrivalStarted = performance.now();
  batchTransfer = await transferAction(batchTransfer, "recibirLlegada", receiver, arrivalParams(transferBulkProducts.map(row => ({ productId: row.id, quantity: "1" }))));
  assert.equal(batchTransfer.state, "completed");
  const batchDocuments = await prisma.inventoryOperation.findMany({ where: { branchTransferKey: batchTransfer.id, transferStage: "receive" } });
  assert.equal(batchDocuments.length, 1); assert.equal(await prisma.inventoryOperationline.count({ where: { operationId: batchDocuments[0].id } }), 50);
  assert.equal(await prisma.inventoryMovement.count({ where: { operationId: batchDocuments[0].id } }), 50);
  assert.deepEqual(await prisma.inventoryValuation.findMany({ where: { productId: { in: transferBulkProducts.map(row => row.id) } }, orderBy: { productId: "asc" }, select: { productId: true, quantity: true, value: true, averageCost: true } }), batchCosts);
  assert.equal(await prisma.inventoryStock.count({ where: { locationId: transit.id, productId: { in: transferBulkProducts.map(row => row.id) }, quantity: "0" } }), 50);
  console.log(`✓ One 50-line arrival creates one receipt document and preserves matrix quantity/value/AVCO (${Math.round(performance.now() - arrivalStarted)} ms).`);

  const arrivalProducts = transferBulkProducts.slice(0, 2);
  for (const selected of arrivalProducts) await full(ra, "5", "2", admin, selected);
  const multiInput = transferInput("3", arrivalProducts[0]);
  let multi = await transferAction(await saveTransfer({ ...multiInput, lineIds: arrivalProducts.map(selected => ({ ...multiInput.lineIds[0], productId: selected.id, uomId: selected.uomId })) }), "programar");
  multi = await saveTransfer({ ...multi, lineIds: multi.lineIds.map(row => ({ ...row, sendQuantity: "3" })) });
  multi = await transferAction(multi, "enviar", sender, { decision: "create" });
  const arrivalAttempt = (items: { productId: string; quantity: string }[], who: ModelActor = receiver, extra: Record<string, unknown> = {}) => transfers.action(prisma, who, { id: multi.id, revision: multi.revision, action: "recibirLlegada", params: arrivalParams(items, extra) });
  const arrived = () => prisma.inventoryOperation.count({ where: { branchTransferKey: multi.id, transferStage: "receive" } });
  const physicalSnapshot = () => prisma.inventoryStock.findMany({ where: { productId: { in: arrivalProducts.map(row => row.id) } }, orderBy: { id: "asc" } });
  const beforeBatchArrival = await physicalSnapshot();
  const oneEach = arrivalProducts.map(row => ({ productId: row.id, quantity: "1" }));
  for (const [items, who, extra] of [
    [oneEach, sender, {}], [oneEach, { ...reader, company: receiver.company }, {}],
    // The destination is always the warehouse Recepción: the superseded routing parameters are refused.
    [oneEach, receiver, { locationId: lb.internal.id }], [oneEach, receiver, { operationTypeId: transfer.id }],
    [[], receiver, {}], [Array.from({ length: 51 }, (_, index) => ({ productId: `fake-${index}`, quantity: "1" })), receiver, {}],
    [[oneEach[0], oneEach[0]], receiver, {}], [[{ productId: transferProduct.id, quantity: "1" }], receiver, {}],
    [[{ ...oneEach[0], quantity: "-1" }], receiver, {}], [[{ ...oneEach[0], quantity: "0.1" }], receiver, {}],
    [[oneEach[0], { ...oneEach[1], quantity: "4" }], receiver, {}],
    [oneEach.map(row => ({ ...row, quantity: "0" })), receiver, {}],
    [oneEach, receiver, { destination: "quarantine", reason: "Directo a cuarentena" }],
  ] as const) assert.equal((await arrivalAttempt([...items], who, extra)).ok, false);
  assert.deepEqual(await physicalSnapshot(), beforeBatchArrival); assert.equal(await arrived(), 0);

  // Fail after one local line has been inserted: stock, counters, sequence and document must all roll back.
  await database.query(`CREATE FUNCTION "${schema}".fail_second_arrival_line() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
    IF EXISTS (SELECT 1 FROM "${schema}".inventory_operationline WHERE operation_id = NEW.operation_id) THEN RAISE EXCEPTION 'fixture arrival line failure'; END IF;
    RETURN NEW; END $$;
    CREATE TRIGGER fail_second_arrival_line BEFORE INSERT ON "${schema}".inventory_operationline FOR EACH ROW EXECUTE FUNCTION "${schema}".fail_second_arrival_line();`);
  try { assert.equal((await arrivalAttempt(oneEach)).ok, false); }
  finally { await database.query(`DROP TRIGGER fail_second_arrival_line ON "${schema}".inventory_operationline; DROP FUNCTION "${schema}".fail_second_arrival_line();`); }
  assert.deepEqual(await physicalSnapshot(), beforeBatchArrival); assert.equal(await arrived(), 0);
  assert.equal((await prisma.inventoryBranchtransferline.findUniqueOrThrow({ where: { id: String(multi.lineIds[0].id) } })).receivedQuantity.toFixed(), "0");

  multi = await transferAction(multi, "recibirLlegada", receiver, arrivalParams([oneEach[0], { ...oneEach[1], quantity: "0" }]));
  assert.equal(multi.state, "transit"); assert.equal(await arrived(), 1);
  assert.equal(multi.lineIds.find(row => row.productId === oneEach[0].productId)!.receivedQuantity, "1.000000");
  assert.equal(multi.lineIds.find(row => row.productId === oneEach[1].productId)!.receivedQuantity, "0.000000");
  const arrivalRace = await Promise.all([1, 2].map(() => withActor(receiver, () => arrivalAttempt(oneEach))));
  assert.equal(arrivalRace.filter(result => result.ok).length, 1, JSON.stringify(arrivalRace));
  const afterRace = await transfers.read(prisma, receiver, multi.id); assert.ok(afterRace.ok); multi = afterRace.values as Doc;
  assert.equal(await arrived(), 2);
  multi = await transferAction(multi, "recibirLlegada", receiver, arrivalParams([oneEach[0]]));
  const damagedArrival = await review(prisma, { place: lb, who: receiver, quarantineReason: "Llegada dañada de fixture", lines: [{ productId: arrivalProducts[0].id, uomId: arrivalProducts[0].uomId, quantity: "1" }] });
  const quarantineArrival = await prisma.inventoryOperation.findUniqueOrThrow({ where: { id: damagedArrival.id }, include: { destinationLocation: true } });
  assert.equal(quarantineArrival.destinationLocation?.type, "quarantine"); assert.equal(await prisma.inventoryOperationline.count({ where: { operationId: quarantineArrival.id } }), 1);
  multi = await receivePart(multi, "2", receiver, arrivalProducts[1]);
  assert.equal(multi.state, "completed"); assert.equal(await arrived(), 4);
  console.log("✓ Arrival validation, zero/omitted remainders, partials, full rollback, concurrent double consumption, quarantine review and individual receipt compatibility.");
  }
} finally {
  await shared?.$disconnect(); await prisma.$disconnect();
  if (created) await database.query(`DROP SCHEMA "${schema}" CASCADE`);
  await database.end();
  if (previousConnection === undefined) delete process.env.DATABASE_URL; else process.env.DATABASE_URL = previousConnection;
}
