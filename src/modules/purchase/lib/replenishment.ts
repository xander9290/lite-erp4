import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { AccessError } from "@/lib/auth/policy";
import { ModelValidationError } from "@/lib/orm/context";
import { formatDecimal } from "@/lib/orm/decimal";
import { supplierConditions } from "@/modules/directory/lib/commercial-terms";
import type { ReplenishmentChoice, ReplenishmentDocument, ReplenishmentSource, ReplenishmentSourceContext } from "@/modules/inventory/lib/replenishment-sources";
import { addDays, today } from "./payments";
import { addQuantity, orderCoverage, packagesFor } from "./pending";
import { quoteLine } from "./quote";

type Context = ReplenishmentSourceContext;
type Policies = Awaited<ReturnType<typeof import("@/lib/access/engine").readActorElementPolicies>>;
type Offer = { supplierId: string; packagingId: string | null; price: string };
const label = "Cubierto por compras";
const readable = {
  "purchase.order": ["name", "state", "companyId", "warehouseId", "lineIds"],
  "purchase.orderline": ["orderId", "productId", "baseQuantity", "receivedQuantity", "closedQuantity"],
};
const writable = { "purchase.order": ["supplierId", "warehouseId", "lineIds"], "purchase.orderline": ["productId", "packagingId", "quantity", "unitPrice"] };
const denied = (error: unknown) => error instanceof AccessError && error.code === "DENIED";
const reader = async (context: Context, id: string) => (await import("@/lib/modules/registry")).modelService(id).environment(context.tx, context.actor);

/** Orders of the active branch for the rule's warehouse and product. Hidden lines make the total unavailable. */
export async function purchaseSource(context: Context): Promise<ReplenishmentSource> {
  const { authorizeModel, readActorElementPolicies } = await import("@/lib/access/engine");
  const { getModuleModel } = await import("@/lib/modules/registry");
  const unavailable = { key: "purchase", label, coveredQuantity: null, note: "No puedes consultar todas las órdenes de compra de este almacén; el faltante no las descuenta.", drafts: [], documents: [], create: null };
  const policies = await readActorElementPolicies(context.tx, context.actor);
  const scopes: Record<string, object> = {};
  try {
    for (const [model, fields] of Object.entries(readable)) {
      scopes[model] = await authorizeModel(context.tx, context.actor, model, "read") ?? {};
      if (fields.some(field => policies.fieldAccess[model]?.[field]?.noRead)) return unavailable;
    }
  } catch (error) { if (denied(error)) return unavailable; throw error; }
  const base: Prisma.PurchaseOrderlineWhereInput = { productId: context.rule.productId, order: {
    companyId: context.company.id, warehouseId: context.rule.warehouseId, state: { in: ["draft", "submitted", "confirmed", "partial"] },
  } };
  const visible: Prisma.PurchaseOrderlineWhereInput = { AND: [base, scopes["purchase.orderline"] as Prisma.PurchaseOrderlineWhereInput, { order: scopes["purchase.order"] as Prisma.PurchaseOrderWhereInput }] };
  if (await context.tx.purchaseOrderline.count({ where: base }) !== await context.tx.purchaseOrderline.count({ where: visible })) return unavailable;
  const rows = await context.tx.purchaseOrderline.findMany({ where: visible, select: {
    baseQuantity: true, receivedQuantity: true, closedQuantity: true, order: { select: { id: true, name: true, state: true } },
  }, orderBy: [{ order: { createdAt: "asc" } }, { orderId: "asc" }] });
  let covered = "0.000000";
  const drafts = new Map<string, ReplenishmentDocument>(), documents = new Map<string, ReplenishmentDocument>();
  const route = getModuleModel("purchase.order")!.entry.route;
  for (const row of rows) {
    covered = addQuantity(covered, orderCoverage(row.order.state, { baseQuantity: row.baseQuantity.toFixed(6), receivedQuantity: row.receivedQuantity.toFixed(6), closedQuantity: row.closedQuantity.toFixed(6) }));
    (row.order.state === "draft" ? drafts : documents).set(row.order.id, { id: row.order.id, name: row.order.name, href: `${route}/${encodeURIComponent(row.order.id)}` });
  }
  return { key: "purchase", label, coveredQuantity: covered, drafts: [...drafts.values()], documents: [...documents.values()], create: await purchaseChoices(context, policies) };
}

/** Offered only for purchase rules, to whoever may prepare orders, with the suppliers that have a price. */
async function purchaseChoices(context: Context, policies: Policies): Promise<ReplenishmentSource["create"]> {
  if (context.rule.supplyMethod !== "purchase" || !context.rule.active) return null;
  const { authorizeModel } = await import("@/lib/access/engine");
  try { for (const model of Object.keys(writable)) await authorizeModel(context.tx, context.actor, model, "create"); }
  catch (error) { if (denied(error)) return null; throw error; }
  if (Object.entries(writable).some(([model, fields]) => fields.some(field => policies.fieldAccess[model]?.[field]?.noWrite))) return null;
  const choices: ReplenishmentChoice[] = (await supplierOffers(context)).map(({ supplier, offer, packaging }) => ({
    id: supplier.id, name: supplier.name, detail: `${formatDecimal(offer.price, 2, "MXN")} por ${packaging ? `${packaging.name} (${formatDecimal(packaging.quantity, 0)})` : "unidad"}`,
  }));
  return { label: "Crear orden de compra", choiceLabel: "Proveedor", choices,
    empty: "Ningún proveedor activo tiene precio para este producto. Regístralo en Compras → Configuración → Precios por proveedor." };
}

/** One offer per supplier: the price per unit if there is one, otherwise a price per active packaging. */
async function supplierOffers(context: Context) {
  // Without access to prices, suppliers or packagings nothing is offered.
  try { return await readOffers(context); } catch (error) { if (denied(error)) return []; throw error; }
}

async function readOffers(context: Context) {
  const offers = await (await reader(context, "purchase.supplierprice")).search(d => d.all(d.eq("productId", context.rule.productId), d.eq("active", true)), { fields: ["supplierId", "packagingId", "price"] }) as unknown as readonly Offer[];
  if (!offers.length) return [];
  const suppliers = new Map((await (await reader(context, "directory.partner")).readMany([...new Set(offers.map(offer => offer.supplierId))], ["name", "active", "isSupplier"]))
    .filter(partner => partner.active && partner.isSupplier).map(partner => [partner.id, { id: partner.id, name: String(partner.name) }] as const));
  const packagingIds = [...new Set(offers.flatMap(offer => offer.packagingId ? [offer.packagingId] : []))];
  const packagings = new Map((packagingIds.length ? await (await reader(context, "product.packaging")).readMany(packagingIds, ["name", "quantity", "active", "productId"]) : [])
    .filter(packaging => packaging.active && packaging.productId === context.rule.productId).map(packaging => [packaging.id, { name: String(packaging.name), quantity: String(packaging.quantity) }] as const));
  const chosen = new Map<string, { supplier: { id: string; name: string }; offer: Offer; packaging: { name: string; quantity: string } | null }>();
  for (const offer of offers) {
    const supplier = suppliers.get(offer.supplierId), packaging = offer.packagingId ? packagings.get(offer.packagingId) : null;
    if (!supplier || packaging === undefined) continue;
    const current = chosen.get(supplier.id);
    if (!current || (current.packaging && !packaging)) chosen.set(supplier.id, { supplier, offer, packaging });
  }
  return [...chosen.values()].sort((a, b) => a.supplier.name.localeCompare(b.supplier.name, "es"));
}

/** A draft for the shortage. Prices, taxes and terms are recalculated by the order's own save. */
export async function createPurchaseDraft(context: Context, supplierId: string, shortage: string) {
  const { getModuleModel, modelService } = await import("@/lib/modules/registry");
  const found = (await supplierOffers(context)).find(item => item.supplier.id === supplierId);
  if (!found) throw new ModelValidationError("El proveedor ya no tiene un precio activo para este producto. Actualiza la sugerencia.");
  const { offer, packaging } = found;
  const quote = await quoteLine(context.tx, context.actor, { supplierId, productId: context.rule.productId, packagingId: offer.packagingId });
  const { leadDays } = await supplierConditions(context.tx, supplierId);
  const order = getModuleModel("purchase.order")!.entry, line: Record<string, unknown> = { ...getModuleModel("purchase.orderline")!.entry.contract.createDefaults() };
  delete line.orderId;
  const document = await modelService("purchase.order").transaction.persist(context.tx, context.actor, {
    ...order.contract.createDefaults(), supplierId, companyId: context.company.id, warehouseId: context.rule.warehouseId,
    expectedDate: leadDays === null ? null : addDays(today(), leadDays), notes: "Preparada desde Reabastecimiento.",
    lineIds: [{ ...line, productId: context.rule.productId, packagingId: offer.packagingId, uomId: quote.uomId,
      quantity: packaging ? packagesFor(shortage, packaging.quantity) : shortage, unitPrice: quote.unitPrice ?? offer.price, discount: quote.discount }],
  }, "Orden desde reabastecimiento");
  return { href: `${order.route}/${encodeURIComponent(String(document.id))}` };
}
