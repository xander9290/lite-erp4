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
const schema = `product_search_test_${randomBytes(8).toString("hex")}`;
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
  const { modelService, withActor, relationLookup, modelClientConfig } = await import("../src/lib/modules/registry");
  const { accessCatalog } = await import("../src/lib/access/engine");
  shared = (await import("../src/lib/prisma")).prisma;
  const user = await prisma.user.create({ data: { login: "search_fixture", name: "Search fixture", password: "fixture-only" } });
  await prisma.accessUserGroup.create({ data: { userId: user.id, groupId: "product.admin" } });
  const actor = { id: user.id, sessionVersion: 0 };
  const unit = await prisma.productUom.create({ data: { name: "Pieza", code: "PZA", symbol: "pza" } });
  const alternate = await prisma.productUom.create({ data: { name: "Unidad", code: "UD" } });
  const a = await prisma.productProduct.create({ data: { name: "Taladro eléctrico", sku: "TAL-001", uomId: unit.id } });
  const b = await prisma.productProduct.create({ data: { name: "Taladro compacto", sku: "TAL-002", uomId: unit.id } });
  await prisma.productProduct.create({ data: { name: "Taladro oculto", sku: "SECRET-001", uomId: unit.id, active: false } });
  const service = modelService("product.product");
  const rules = accessCatalog().rules.get("product.product");
  accessCatalog().rules.set("product.product", [{ id: "product.fixture", module: "product", label: "Active fixtures only", models: ["product.product"], operations: ["read", "write", "create", "unlink"], domain: [{ field: "active", operator: "eq", value: true }] }]);
  try {
    const state = { query: "", page: 1, pageSize: 10, sort: "id", direction: "asc", filters: [] };
    assert.deepEqual(modelClientConfig("product.product").identitySearchFields, ["sku", "name", "barcode"]);
    for (const term of ["TAL-001", "-001", "001", "eléctrico"]) {
      const result = await withActor(actor, () => service.list(prisma, actor, { ...state, filters: [{ field: "name", operator: "contains", value: term, identity: true }] }));
      assert.ok(result.ok, JSON.stringify(result));
      assert.equal(result.data.total, 1);
      assert.equal(result.data.rows[0].id, a.id);
      assert.equal(result.data.rows[0].$displayName, "[TAL-001] Taladro eléctrico");
    }
    for (const term of ["tal-001", "Taladro compacto"]) {
      const list = await withActor(actor, () => service.list(prisma, actor, { ...state, query: term }));
      const lookup = await service.lookup(prisma, actor, { query: term });
      assert.ok(list.ok && lookup.ok, JSON.stringify({ list, lookup }));
      assert.equal(list.data.total, 1);
      assert.deepEqual(list.data.rows.map(row => row.id), lookup.items.map(item => item.value));
      assert.match(lookup.items[0].label, /^\[TAL-/);
    }
    for (const [field, term] of [["name", "001"], ["sku", "eléctrico"]]) {
      const result = await service.list(prisma, actor, { ...state, filters: [{ field, operator: "contains", value: term }] });
      assert.ok(result.ok && result.data.total === 0, "raw Name/SKU filters keep their own field");
    }
    for (const page of [1, 2]) {
      const result = await withActor(actor, () => service.list(prisma, actor, { ...state, page, pageSize: 1, filters: [{ field: "name", operator: "contains", value: "taladro", identity: true }, { field: "type", operator: "eq", value: "goods" }] }));
      assert.ok(result.ok, JSON.stringify(result));
      assert.equal(result.data.total, 2);
      assert.equal(result.data.page, page);
      assert.equal(result.data.rows.length, 1);
    }
    const exported = await prisma.$transaction(tx => service.listInTransaction(prisma, tx, actor, { ...state, filters: [{ field: "name", operator: "contains", value: "001", identity: true }] }));
    assert.ok(exported.ok && exported.data.total === 1, "export's transaction path honors the same predicate");
    const resolved = await service.lookup(prisma, actor, { ids: [a.id, b.id] });
    assert.ok(resolved.ok && resolved.items.length === 2);

    // Candidate filtering hides inactive units; resolving old values and saving them stays valid.
    await prisma.productUom.update({ where: { id: unit.id }, data: { active: false } });
    const options = await relationLookup("product.product", "uomId", actor, { request: {}, draft: {} });
    assert.ok(options.ok, JSON.stringify(options));
    assert.deepEqual(options.items.map(item => item.value), [alternate.id]);
    const old = await relationLookup("product.product", "uomId", actor, { request: { id: unit.id }, draft: {} });
    assert.ok(old.ok && old.items[0].value === unit.id && old.items[0].domainValid === true);
    const opened = await service.read(prisma, actor, a.id);
    assert.ok(opened.ok && opened.values);
    const edit = await service.save(prisma, actor, { ...opened.values, name: "Taladro editado" });
    assert.ok(edit.ok, JSON.stringify(edit));
    const rejected = await service.save(prisma, actor, { name: "Nueva asignación inválida", sku: "BAD-UNIT", type: "goods", uomId: unit.id, categoryId: null, image: null, active: true });
    assert.equal(rejected.ok, false);
    assert.equal(await prisma.productProduct.count({ where: { sku: "BAD-UNIT" } }), 0);
    // Categories: only new assignments require an active target; states remain independent.
    const categories = modelService("product.category");
    const root = await prisma.productCategory.create({ data: { name: "Raíz" } });
    const inactive = await prisma.productCategory.create({ data: { name: "Otra inactiva", active: false } });
    const activeRoot = await prisma.productCategory.create({ data: { name: "Otra activa" } });
    const child = await categories.save(prisma, actor, { name: "Hija", parentId: root.id, active: true });
    assert.ok(child.ok, JSON.stringify(child));
    const childId = child.values.id as string;
    const linked = await service.save(prisma, actor, { ...edit.values, categoryId: root.id });
    assert.ok(linked.ok, JSON.stringify(linked));

    async function updateCategory(id: string, patch: Record<string, unknown>) {
      const record = await categories.read(prisma, actor, id);
      assert.ok(record.ok && record.values, JSON.stringify(record));
      return categories.save(prisma, actor, { ...record.values, ...patch });
    }
    assert.ok((await updateCategory(root.id, { active: false })).ok);
    assert.equal((await prisma.productCategory.findUniqueOrThrow({ where: { id: childId } })).active, true);
    assert.equal((await prisma.productProduct.findUniqueOrThrow({ where: { id: a.id } })).active, true);
    for (const [model, field, record] of [
      ["product.product", "categoryId", undefined],
      ["product.category", "parentId", { id: childId }],
    ] as const) {
      const envelope = { draft: {}, ...(record ? { record } : {}) };
      const candidates = await relationLookup(model, field, actor, { ...envelope, request: {} });
      assert.ok(candidates.ok, JSON.stringify(candidates));
      assert.ok(candidates.items.some(item => item.value === activeRoot.id));
      assert.ok(!candidates.items.some(item => [root.id, inactive.id, ...(record ? [childId] : [])].includes(item.value)));
      const historical = await relationLookup(model, field, actor, { ...envelope, request: { ids: [root.id, inactive.id] } });
      assert.ok(historical.ok && historical.items.length === 2 && historical.items.every(item => item.domainValid));
      const filter = await relationLookup(model, field, actor, { request: { id: root.id }, draft: {}, filter: true });
      assert.ok(filter.ok && filter.items[0].value === root.id, "collection filters can still query inactive history");
    }
    assert.ok((await updateCategory(childId, { name: "Hija editada" })).ok, "editing keeps an inactive parent");
    const preserved = await service.save(prisma, actor, { ...linked.values, name: "Producto con categoría histórica" });
    assert.ok(preserved.ok, JSON.stringify(preserved));

    // A forged selection is rejected on create and on a change of an existing relation.
    const newProduct = { name: "Categoría inválida", sku: "BAD-CATEGORY", type: "goods", uomId: alternate.id, categoryId: root.id, image: null, active: true, barcode: null, brand: null, manufacturerReference: null, description: null, purchaseNotes: null, saleNotes: null, canPurchase: true, canSell: true, packagingIds: [], satCode: null, purchaseTaxIds: [], saleTaxIds: [] };
    const badProduct = await service.save(prisma, actor, newProduct);
    assert.ok(!badProduct.ok && badProduct.fieldErrors?.categoryId, JSON.stringify(badProduct));
    const changedProduct = await service.save(prisma, actor, { ...preserved.values, categoryId: inactive.id });
    assert.ok(!changedProduct.ok && changedProduct.fieldErrors?.categoryId, JSON.stringify(changedProduct));
    const changedParent = await updateCategory(childId, { parentId: inactive.id });
    assert.ok(!changedParent.ok && changedParent.fieldErrors?.parentId, JSON.stringify(changedParent));
    for (const active of [true, false]) {
      const badChild = await categories.save(prisma, actor, { name: `Padre inválido ${active}`, parentId: root.id, active });
      assert.ok(!badChild.ok && badChild.fieldErrors?.parentId, JSON.stringify(badChild));
    }
    assert.equal(await prisma.productProduct.count({ where: { sku: "BAD-CATEGORY" } }), 0);

    // Profile: printed spaces are dropped, blanks stay NULL, and the barcode is global and searchable.
    const profiled = await service.save(prisma, actor, { ...newProduct, name: "Broca", sku: "BRO-001", categoryId: null, barcode: " 7501 2345 67890 ", brand: "  ", canPurchase: false });
    assert.ok(profiled.ok, JSON.stringify(profiled));
    assert.equal(profiled.values.barcode, "7501234567890");
    const storedProfile = await prisma.productProduct.findUniqueOrThrow({ where: { sku: "BRO-001" } });
    assert.deepEqual([storedProfile.brand, storedProfile.canPurchase, storedProfile.canSell], [null, false, true]);
    const scanned = await service.lookup(prisma, actor, { query: "7501234567890" });
    assert.ok(scanned.ok && scanned.items.length === 1 && scanned.items[0].value === storedProfile.id, JSON.stringify(scanned));
    const repeatedBarcode = await service.save(prisma, actor, { ...newProduct, name: "Broca repetida", sku: "BRO-002", categoryId: null, barcode: "7501234567890" });
    assert.ok(!repeatedBarcode.ok && repeatedBarcode.fieldErrors?.barcode, JSON.stringify(repeatedBarcode));
    for (const sku of ["BRO-003", "BRO-004"]) {
      const blank = await service.save(prisma, actor, { ...newProduct, name: sku, sku, categoryId: null, barcode: "" });
      assert.ok(blank.ok, "several products may have no barcode");
    }

    // Packagings: saved with the product, exact in its unit, and sharing one barcode namespace.
    const box = { name: "Caja", quantity: "12", barcode: " 7509 0001 ", active: true };
    const packed = await service.save(prisma, actor, { ...newProduct, name: "Tornillo", sku: "TOR-001", categoryId: null, barcode: "TOR-PZA", packagingIds: [box] });
    assert.ok(packed.ok, JSON.stringify(packed));
    const [savedBox] = packed.values.packagingIds as { id: string; quantity: string; barcode: string }[];
    assert.deepEqual([savedBox.quantity, savedBox.barcode], ["12.000000", "75090001"]);
    const rejectsPackaging = async (patch: Record<string, unknown>, field: string) => {
      const result = await service.save(prisma, actor, { ...packed.values, ...patch });
      assert.ok(!result.ok && result.fieldErrors?.[field], JSON.stringify({ field, result }));
    };
    const extra = { name: "Tarima", quantity: "480", barcode: null, active: true };
    await rejectsPackaging({ packagingIds: [savedBox, { ...extra, name: " CAJA " }] }, "packagingIds.1.name");
    await rejectsPackaging({ packagingIds: [savedBox, { ...extra, quantity: "1.5" }] }, "packagingIds.1.quantity");
    await rejectsPackaging({ packagingIds: [savedBox, { ...extra, barcode: "TOR-PZA" }] }, "packagingIds.1.barcode");
    await rejectsPackaging({ type: "service" }, "type");
    const otherUnit = await prisma.productUom.create({ data: { name: "Docena", code: "DOC" } });
    await rejectsPackaging({ uomId: otherUnit.id }, "uomId");
    const taken = await service.save(prisma, actor, { ...newProduct, name: "Código tomado", sku: "TOR-002", categoryId: null, barcode: "75090001" });
    assert.ok(!taken.ok && taken.fieldErrors?.barcode, "a product cannot reuse a packaging barcode");
    assert.equal(await prisma.productPackaging.count({ where: { productId: packed.values.id as string } }), 1, "rejected documents leave no packaging");
    const units = modelService("product.uom"), unitRecord = await units.read(prisma, actor, alternate.id);
    assert.ok(unitRecord.ok && unitRecord.values);
    const coarser = await units.save(prisma, actor, { ...unitRecord.values, quantityStep: "5" });
    assert.ok(!coarser.ok && coarser.fieldErrors?.quantityStep, JSON.stringify(coarser));
    assert.equal((await service.remove(prisma, actor, [{ id: packed.values.id as string, revision: packed.values.revision as string }])).ok, false);
    // Removing the old packaging in the same save allows a new unit.
    const converted = await service.save(prisma, actor, { ...packed.values, uomId: otherUnit.id, packagingIds: [{ ...extra, quantity: "40" }] });
    assert.ok(converted.ok, JSON.stringify(converted));

    // Taxes: defined once, tagged per side, and stable while products use them.
    const taxes = modelService("product.tax");
    const taxValues = { name: "IVA 16 %", kind: "iva", nature: "transfer", scope: "both", factor: "rate", amount: "16", recoverable: true, active: true };
    const createTax = async (patch: Record<string, unknown>) => {
      const result = await taxes.save(prisma, actor, { ...taxValues, ...patch });
      assert.ok(result.ok, JSON.stringify(result));
      return result.values as Record<string, unknown> & { id: string; revision: string };
    };
    const vat = await createTax({}), exempt = await createTax({ name: "IVA exento", factor: "exempt", amount: "5" });
    assert.equal(exempt.amount, "0.000000", "exempt never keeps a value");
    const onlySale = await createTax({ name: "IEPS 8 %", kind: "ieps", scope: "sale", amount: "8" });
    const retired = await createTax({ name: "IVA anterior", active: false });
    const repeatedTax = await taxes.save(prisma, actor, { ...taxValues, name: "iva 16 %" });
    assert.ok(!repeatedTax.ok && repeatedTax.fieldErrors?.name, JSON.stringify(repeatedTax));
    const badIsr = await taxes.save(prisma, actor, { ...taxValues, name: "ISR", kind: "isr" });
    assert.ok(!badIsr.ok && badIsr.fieldErrors?.nature, JSON.stringify(badIsr));

    const taxed = await service.save(prisma, actor, { ...newProduct, name: "Tuerca", sku: "TUE-001", categoryId: null, satCode: "31161700", purchaseTaxIds: [vat.id], saleTaxIds: [vat.id, onlySale.id] });
    assert.ok(taxed.ok, JSON.stringify(taxed));
    assert.deepEqual([[...taxed.values.purchaseTaxIds as string[]], [...taxed.values.saleTaxIds as string[]].sort()], [[vat.id], [vat.id, onlySale.id].sort()]);
    for (const [patch, field] of [
      [{ purchaseTaxIds: [onlySale.id] }, "purchaseTaxIds"], [{ saleTaxIds: [vat.id, exempt.id] }, "saleTaxIds"],
      [{ saleTaxIds: [retired.id] }, "saleTaxIds"], [{ satCode: "123" }, "satCode"],
    ] as const) {
      const result = await service.save(prisma, actor, { ...taxed.values, ...patch });
      assert.ok(!result.ok && result.fieldErrors?.[field], JSON.stringify({ patch, result }));
    }
    const taxCandidates = await relationLookup("product.product", "purchaseTaxIds", actor, { request: { pageSize: 25 }, draft: {} });
    assert.ok(taxCandidates.ok, JSON.stringify(taxCandidates));
    assert.deepEqual(taxCandidates.items.map(item => item.value).sort(), [vat.id, exempt.id].sort(), "only active taxes of that side are offered");

    const reclassified = await taxes.save(prisma, actor, { ...vat, scope: "sale" });
    assert.ok(!reclassified.ok && reclassified.fieldErrors?.scope, JSON.stringify(reclassified));
    assert.equal((await taxes.remove(prisma, actor, [{ id: vat.id, revision: vat.revision }])).ok, false);
    // Retiring a tax hides it from new picks but keeps the products that already use it editable.
    const deactivated = await taxes.save(prisma, actor, { ...vat, active: false });
    assert.ok(deactivated.ok, JSON.stringify(deactivated));
    const stillEditable = await service.save(prisma, actor, { ...taxed.values, name: "Tuerca hexagonal" });
    assert.ok(stillEditable.ok, JSON.stringify(stillEditable));
    const unitCode = await units.save(prisma, actor, { ...unitRecord.values, satCode: "h-87" });
    assert.ok(!unitCode.ok && unitCode.fieldErrors?.satCode, JSON.stringify(unitCode));

    const persistedProduct = await prisma.productProduct.findUniqueOrThrow({ where: { id: a.id } });
    assert.equal(persistedProduct.categoryId, root.id);
    assert.equal(persistedProduct.updatedAt.toISOString(), preserved.values.revision);
    assert.equal((await prisma.productCategory.findUniqueOrThrow({ where: { id: childId } })).parentId, root.id);

    // An active child remains selectable even when an ancestor is inactive.
    const movedProduct = await service.save(prisma, actor, { ...preserved.values, categoryId: childId });
    assert.ok(movedProduct.ok, JSON.stringify(movedProduct));
    const grandchild = await categories.save(prisma, actor, { name: "Nieta", parentId: childId, active: true });
    assert.ok(grandchild.ok, JSON.stringify(grandchild));
    const leaf = await categories.save(prisma, actor, { name: "Cuarto nivel", parentId: grandchild.values.id, active: true });
    assert.ok(leaf.ok, JSON.stringify(leaf));
    assert.equal((await categories.save(prisma, actor, { name: "Quinto nivel", parentId: leaf.values.id, active: true })).ok, false);
    assert.equal((await updateCategory(childId, { parentId: leaf.values.id })).ok, false, "historical allowance never skips cycle checks");

    const clearedProduct = await service.save(prisma, actor, { ...movedProduct.values, categoryId: null });
    assert.ok(clearedProduct.ok, JSON.stringify(clearedProduct));
    assert.ok((await updateCategory(childId, { parentId: null, active: false })).ok, "optional historical links may be cleared");
    assert.ok((await updateCategory(root.id, { active: true })).ok);
    assert.equal((await prisma.productCategory.findUniqueOrThrow({ where: { id: childId } })).active, false, "reactivation does not cascade either");
    assert.equal((await prisma.productCategory.findUniqueOrThrow({ where: { id: grandchild.values.id as string } })).active, true);
    // Name uniqueness is scoped to the immediate parent, with NULL as the root scope.
    const saveCategory = (name: string, parentId: string | null = null, active = true) => categories.save(prisma, actor, { name, parentId, active });
    const tools = await saveCategory("  Herramientas  ");
    const electrical = await saveCategory("Electricidad");
    assert.ok(tools.ok && electrical.ok, JSON.stringify({ tools, electrical }));
    assert.equal(tools.values.name, "Herramientas", "trim exterior spaces while retaining presentation case");
    async function expectNameConflict(result: Awaited<ReturnType<typeof saveCategory>>) {
      assert.ok(!result.ok && result.kind === "validation" && result.fieldErrors?.name, JSON.stringify(result));
    }
    await expectNameConflict(await saveCategory(" herramientas "));
    await expectNameConflict(await updateCategory(electrical.values.id as string, { name: "HERRAMIENTAS" }));
    const accessoryA = await saveCategory("Accesorios", tools.values.id as string);
    const accessoryB = await saveCategory("Accesorios", electrical.values.id as string);
    const accessoryRoot = await saveCategory("Accesorios");
    assert.ok(accessoryA.ok && accessoryB.ok && accessoryRoot.ok, "different parents and the root are different scopes");
    await expectNameConflict(await saveCategory("  accesorios  ", tools.values.id as string));
    await expectNameConflict(await updateCategory(accessoryB.values.id as string, { parentId: tools.values.id }));
    await expectNameConflict(await updateCategory(accessoryA.values.id as string, { parentId: null }));
    const afterMove = await prisma.productCategory.findUniqueOrThrow({ where: { id: accessoryB.values.id as string } });
    assert.equal(afterMove.parentId, electrical.values.id);
    assert.equal(afterMove.updatedAt.toISOString(), accessoryB.values.revision, "rejected move preserves the revision");
    assert.ok((await updateCategory(accessoryA.values.id as string, { name: "  aCCESORIOS  " })).ok, "exclude own ID on case-only edits");
    const archived = await saveCategory("Archivados", tools.values.id as string, false);
    assert.ok(archived.ok);
    await expectNameConflict(await saveCategory("ARCHIVADOS", tools.values.id as string));
    assert.ok((await updateCategory(archived.values.id as string, { active: true })).ok, "reactivating the same category remains possible");

    // SQL pattern characters are literal; accents and interior spaces remain significant.
    for (const name of ["A_B", "AXB", "A%B", "AXXB", "A\\B", "AB", "%", "_", "Café", "Cafe", "Doble espacio", "Doble  espacio"]) {
      const literal = await saveCategory(name, electrical.values.id as string);
      assert.ok(literal.ok, JSON.stringify({ name, literal }));
      await expectNameConflict(await saveCategory(` ${name.toLowerCase()} `, electrical.values.id as string));
    }

    // Global integrity includes an inactive category that this actor cannot list/read.
    const hidden = await saveCategory("Reserva oculta", null, false);
    assert.ok(hidden.ok);
    const categoryRules = accessCatalog().rules.get("product.category");
    accessCatalog().rules.set("product.category", [{ id: "product.category.fixture", module: "product", label: "Active categories only", models: ["product.category"], operations: ["read", "write", "create", "unlink"], domain: [{ field: "active", operator: "eq", value: true }] }]);
    try {
      const hiddenLookup = await categories.lookup(prisma, actor, { id: hidden.values.id as string });
      assert.ok(hiddenLookup.ok && hiddenLookup.items.length === 0);
      await expectNameConflict(await saveCategory("RESERVA OCULTA"));
    } finally {
      if (categoryRules) accessCatalog().rules.set("product.category", categoryRules); else accessCatalog().rules.delete("product.category");
    }

    // Force both transactions to finish the duplicate read before either writes.
    // Serializable must abort one writer even though no duplicate was visible to either.
    for (const parentId of [null, tools.values.id as string]) {
      const name = parentId ? "Carrera hermanas" : "Carrera raíces";
      let arrived = 0;
      let release!: () => void;
      let expire!: (error: Error) => void;
      const barrier = new Promise<void>((resolve, reject) => { release = resolve; expire = reject; });
      const deadline = setTimeout(() => expire(new Error("Concurrent category reads did not overlap")), 4000);
      const concurrent = prisma.$extends({ query: { productCategory: {
        async findFirst({ args, query }) {
          const result = await query(args);
          const field = args.where?.name;
          if (field && typeof field !== "string" && typeof field.equals === "string" && field.equals.toLowerCase() === name.toLowerCase()) {
            arrived += 1;
            if (arrived === 2) release();
            await barrier;
          }
          return result;
        },
      } } });
      const transactionErrors: unknown[] = [];
      const observed = new Proxy(concurrent, {
        get(target, key, receiver) {
          if (key !== "$transaction") return Reflect.get(target, key, receiver);
          return async (...args: unknown[]) => {
            try { return await Reflect.apply(target.$transaction, target, args); }
            catch (error) { transactionErrors.push(error); throw error; }
          };
        },
      });
      try {
        const results = await Promise.all([name, ` ${name.toUpperCase()} `].map(value => categories.save(observed as unknown as PrismaClient, actor, { name: value, parentId, active: true })));
        assert.equal(arrived, 2);
        assert.equal(results.filter(result => result.ok).length, 1, JSON.stringify(results));
        assert.ok(results.some(result => !result.ok && /Recarga/i.test(result.error)), JSON.stringify(results));
        const aborted = transactionErrors[0] as { code?: string; cause?: { kind?: string; originalCode?: string } };
        assert.ok(aborted?.code === "P2034" || aborted?.cause?.kind === "TransactionWriteConflict" && aborted.cause.originalCode === "40001", "the losing transaction must be a confirmed serialization abort");
        assert.equal(await prisma.productCategory.count({ where: { parentId, name: { equals: name, mode: "insensitive" } } }), 1);
      } finally { clearTimeout(deadline); }
    }
    console.log("PASS: identity search, inactive relations, independent states, hierarchy, scoped case-insensitive category names and simultaneous writes.");
  } finally {
    if (rules) accessCatalog().rules.set("product.product", rules); else accessCatalog().rules.delete("product.product");
  }
} finally {
  await prisma.$disconnect();
  await shared?.$disconnect();
  if (created) {
    assert.match(schema, /^product_search_test_[a-f0-9]{16}$/);
    await database.query(`DROP SCHEMA "${schema}" CASCADE`);
  }
  await database.end();
  if (previousConnection === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = previousConnection;
}
