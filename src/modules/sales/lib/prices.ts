import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { ModelValidationError, type ModelActor, type ModelContext } from "@/lib/orm";
import { AccessError } from "@/lib/auth/policy";
import { compareDecimals, normalizeDecimal } from "@/lib/orm/decimal";
import { sortPrices, type PriceRow } from "./price-options";

type Tx = Prisma.TransactionClient;
type Stored = { id: string; productId: string; pricelistId: string; minQuantity: string; price: string; active: boolean };
export type PriceInput = Readonly<{ pricelistId: string; minQuantity: string; price: string }>;

/** Reads with the actor's own permissions; the record rule limits them to the parent company of the active branch. */
async function storedPrices(tx: Tx, actor: ModelActor, productIds: readonly string[]): Promise<Stored[]> {
  const { modelService } = await import("@/lib/modules/registry");
  const reader = modelService("sales.saleprice").environment(tx, actor), rows: Stored[] = [], size = 500;
  for (let page: Stored[] = [], offset = 0; productIds.length && (!offset || page.length === size); offset += size) {
    page = await reader.search(d => d.all(d.in("productId", [...productIds]), d.eq("packagingId", null)),
      { fields: ["productId", "pricelistId", "minQuantity", "price", "active"], limit: size, offset, order: "id" }) as unknown as Stored[];
    rows.push(...page);
  }
  return rows.filter(row => row.pricelistId);
}

async function priceListNames(tx: Tx, actor: ModelActor) {
  const { modelService } = await import("@/lib/modules/registry");
  return await modelService("sales.pricelist").environment(tx, actor).search(d => d.eq("active", true), { fields: ["name", "isDefault"], limit: 500 }) as unknown as { id: string; name: string; isDefault: boolean }[];
}

/** Active prices of each product in active lists. */
export async function productPrices(tx: Tx, actor: ModelActor, productIds: readonly string[]): Promise<Record<string, PriceRow[]>> {
  const ids = [...new Set(productIds)], lists = new Map((await priceListNames(tx, actor)).map(list => [list.id, list]));
  const rows = (await storedPrices(tx, actor, ids)).filter(row => row.active && lists.has(row.pricelistId));
  return Object.fromEntries(ids.map(id => [id, sortPrices(rows.filter(row => row.productId === id).map(({ pricelistId, minQuantity, price }) => ({ pricelistId, minQuantity, price, ...pick(lists.get(pricelistId)!) })))]));
}
const pick = ({ name, isDefault }: { name: string; isDefault: boolean }) => ({ name, isDefault });

/** List assigned to a customer; the caller authorizes the sale first. An inactive list does not count. */
export async function customerPriceList(tx: Tx, customerId: string | null): Promise<string | null> {
  if (!customerId) return null;
  const link = await tx.salesDirectoryPartner.findUnique({ where: { recordId: customerId }, select: { salePriceList: { select: { id: true, active: true } } } });
  return link?.salePriceList?.active ? link.salePriceList.id : null;
}

/** Everything an order needs to propose and offer prices; `list` is the one shown for its customer. */
export async function orderPrices(tx: Tx, actor: ModelActor, customerId: string | null, productIds: readonly string[]) {
  const { authorizeModel } = await import("@/lib/access/engine");
  await authorizeModel(tx, actor, "sales.order", "create");
  const customerListId = await customerPriceList(tx, customerId), lists = await priceListNames(tx, actor);
  const list = lists.find(item => item.id === customerListId) ?? lists.find(item => item.isDefault);
  return { customerListId, list: list ? { name: list.name, assigned: list.id === customerListId } : null, products: await productPrices(tx, actor, productIds) };
}

/** Prices of one product for its own form, with what the actor may do with them. */
export async function productPriceTable(tx: Tx, actor: ModelActor, productId: string) {
  const { authorizeModel } = await import("@/lib/access/engine");
  let canWrite = true;
  try { for (const operation of ["create", "write", "unlink"] as const) await authorizeModel(tx, actor, "sales.saleprice", operation); }
  catch (error) { if (!(error instanceof AccessError && error.code === "DENIED")) throw error; canWrite = false; }
  return { canWrite, prices: (await productPrices(tx, actor, [productId]))[productId] };
}

const decimal = (value: string) => normalizeDecimal(value, { precision: 24, scale: 6 });
const step = (row: Pick<PriceInput, "pricelistId" | "minQuantity">) => `${row.pricelistId}:${decimal(row.minQuantity)}`;

/**
 * Replaces the whole table. A price is identified by its list and minimum quantity, so only real
 * changes are written, each through the service of the model with its permissions and history.
 * `shown` is what the person saw: if somebody changed it meanwhile, nothing is saved.
 */
export async function savePriceTable(tx: Tx, actor: ModelActor, productId: string, shown: readonly PriceInput[], wanted: readonly PriceInput[]) {
  const { modelService } = await import("@/lib/modules/registry");
  const print = (rows: readonly PriceInput[]) => rows.map(row => `${step(row)}:${decimal(row.price)}`).sort().join("|");
  if (print((await productPrices(tx, actor, [productId]))[productId]) !== print(shown)) throw new ModelValidationError("Otra persona cambió estos precios. Cierra la ventana y vuelve a abrirla.");
  const next = new Map(wanted.map(row => [step(row), row]));
  if (next.size !== wanted.length) throw new ModelValidationError("Hay dos renglones con el mismo precio de venta y cantidad mínima.");
  const service = modelService("sales.saleprice").environment(tx, actor), lists = new Set((await priceListNames(tx, actor)).map(list => list.id));
  for (const row of await storedPrices(tx, actor, [productId])) {
    const target = next.get(step(row));
    next.delete(step(row));
    if (target) { if (!row.active || compareDecimals(decimal(row.price), decimal(target.price)) !== 0) await service.write(row.id, { price: decimal(target.price), active: true }); }
    // Prices of an inactive list are not shown, so they are not removed either.
    else if (row.active && lists.has(row.pricelistId)) await service.unlink(row.id);
  }
  for (const row of next.values()) await service.create({ productId, pricelistId: row.pricelistId, minQuantity: decimal(row.minQuantity), price: decimal(row.price) });
}

/** The customer's list is one more commercial condition: whoever cannot change the discount cannot change it. */
export async function protectPriceList(values: Readonly<Record<string, unknown>>, context: ModelContext) {
  const next = values.salePriceListId ?? null;
  if (next === (context.previous?.salePriceListId ?? null)) return;
  const { readActorElementPolicies } = await import("@/lib/access/engine");
  if ((await readActorElementPolicies(context.tx, context.actor)).fieldAccess["directory.partner"]?.customerDiscount?.noWrite) {
    throw new ModelValidationError("Sólo un Administrador cambia las condiciones del cliente.", { salePriceListId: "Pide a un Administrador que asigne el precio de venta." });
  }
}
