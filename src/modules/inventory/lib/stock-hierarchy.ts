import "server-only";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import type { ModelActor } from "@/lib/orm/context";
import { ModelValidationError } from "@/lib/orm/context";
import { AccessError } from "@/lib/auth/policy";
import { authorizeModel, authorizeModelEntry, readActorElementPolicies } from "@/lib/access/engine";
import { actorCompany } from "@/lib/company/context";
import { modelService } from "@/lib/modules/registry";
import { locationSubtree } from "./location-hierarchy";

export const stockHierarchySchema = z.strictObject({ warehouseId: z.string().min(1).max(128), locationId: z.string().min(1).max(128).nullable().default(null), query: z.string().trim().max(120).default(""), mode: z.enum(["summary", "detail"]).default("summary"), page: z.number().int().min(1).max(100000).default(1), pageSize: z.union([z.literal(10), z.literal(25), z.literal(50)]).default(25) });
export type StockHierarchyQuery = z.infer<typeof stockHierarchySchema>;
export type StockHierarchyRow = { id: string; product: string; uomId: string; unit: string; location: string | null; quantity: string; availableQuantity: string; receivingQuantity: string; quarantineQuantity: string };
export type StockHierarchyPage = { rows: StockHierarchyRow[]; warehouse: string; location: string | null; page: number; pageSize: number; total: number; mode: "summary" | "detail" };
const amount = (value: { toFixed: (places: number) => string } | null | undefined) => value?.toFixed(6) ?? "0.000000";

export async function stockHierarchyScope(tx: Prisma.TransactionClient, actor: ModelActor, warehouseId: string) {
  await authorizeModelEntry(tx, actor, "inventory.stock");
  const company = await actorCompany(tx, actor);
  if (!company?.id) throw new AccessError("DENIED");
  const [stockScope, locationScope, warehouseScope, productScope, unitScope, policies] = await Promise.all([
    authorizeModel(tx, actor, "inventory.stock", "read"), authorizeModel(tx, actor, "inventory.location", "read"), authorizeModel(tx, actor, "inventory.warehouse", "read"),
    authorizeModel(tx, actor, "product.product", "read"), authorizeModel(tx, actor, "product.uom", "read"), readActorElementPolicies(tx, actor),
  ]);
  const required = {
    "inventory.stock": ["productId", "locationId", "quantity", "availableQuantity", "receivingQuantity", "quarantineQuantity"],
    "inventory.location": ["name", "type", "parentId", "warehouseId", "companyId"], "inventory.warehouse": ["name", "companyId"],
    "product.product": ["name", "sku", "uomId"], "product.uom": ["name", "symbol"],
  };
  for (const [model, fields] of Object.entries(required)) if (fields.some(field => policies.fieldAccess[model]?.[field]?.noRead)) throw new AccessError("DENIED");
  const warehouse = await tx.inventoryWarehouse.findFirst({ where: { AND: [{ id: warehouseId, companyId: company.id }, (warehouseScope ?? {}) as Prisma.InventoryWarehouseWhereInput] }, select: { id: true, name: true } });
  if (!warehouse) throw new AccessError("DENIED");
  return { warehouse, stockScope: (stockScope ?? {}) as Prisma.InventoryStockWhereInput, locationScope: (locationScope ?? {}) as Prisma.InventoryLocationWhereInput,
    productScope: (productScope ?? {}) as Prisma.ProductProductWhereInput, unitScope: (unitScope ?? {}) as Prisma.ProductUomWhereInput, companyId: company.id };
}

export async function stockHierarchyPage(tx: Prisma.TransactionClient, actor: ModelActor, input: unknown): Promise<StockHierarchyPage> {
  const request = stockHierarchySchema.parse(input);
  const scope = await stockHierarchyScope(tx, actor, request.warehouseId);
  let rootLabel: string | null = null;
  if (request.locationId) {
    const root = await tx.inventoryLocation.findFirst({ where: { AND: [{ id: request.locationId, warehouseId: scope.warehouse.id, companyId: scope.companyId }, scope.locationScope] }, select: { id: true } });
    if (!root) throw new AccessError("DENIED");
    const labels = await modelService("inventory.location").lookupInTransaction(tx, actor, { id: root.id, query: "", page: 1, pageSize: 1 });
    rootLabel = labels.items[0]?.label ?? null;
  }
  const locationWhere: Prisma.InventoryLocationWhereInput = { AND: [{ warehouseId: scope.warehouse.id, companyId: scope.companyId, type: { in: ["internal", "receiving", "quarantine"] } }, scope.locationScope, ...(request.locationId ? [locationSubtree(request.locationId)] : [])] };
  const escaped = request.query.replace(/[\\%_]/g, "\\$&");
  const productWhere: Prisma.ProductProductWhereInput = { AND: [scope.productScope, { uom: { is: scope.unitScope } }, ...(escaped ? [{ OR: [{ name: { contains: escaped, mode: "insensitive" as const } }, { sku: { contains: escaped, mode: "insensitive" as const } }] }] : [])] };
  const where: Prisma.InventoryStockWhereInput = { AND: [scope.stockScope, { companyId: scope.companyId, location: { is: locationWhere }, product: { is: productWhere } }] };
  const total = request.mode === "summary" ? await tx.productProduct.count({ where: { AND: [productWhere, { inventoryStockProductIdRecords: { some: where } }] } }) : await tx.inventoryStock.count({ where });
  const page = Math.min(request.page, Math.max(1, Math.ceil(total / request.pageSize)));
  const skip = (page - 1) * request.pageSize;
  const aggregates = request.mode === "summary" ? await tx.inventoryStock.groupBy({ by: ["productId"], where, _sum: { quantity: true }, orderBy: { productId: "asc" }, skip, take: request.pageSize }) : [];
  const details = request.mode === "detail" ? await tx.inventoryStock.findMany({ where, orderBy: [{ productId: "asc" }, { locationId: "asc" }], skip, take: request.pageSize, select: { id: true, productId: true, locationId: true, quantity: true, location: { select: { type: true } } } }) : [];
  const ids = [...new Set([...aggregates.map(row => row.productId), ...details.map(row => row.productId)])];
  if (!ids.length) return { rows: [], warehouse: scope.warehouse.name, location: rootLabel, total, page, pageSize: request.pageSize, mode: request.mode };
  const products = await tx.productProduct.findMany({ where: { AND: [{ id: { in: ids } }, productWhere] }, select: { id: true, uomId: true } });
  const productLabels = await modelService("product.product").lookupInTransaction(tx, actor, { ids, query: "", page: 1, pageSize: 25 });
  const units = await modelService("product.uom").lookupInTransaction(tx, actor, { ids: [...new Set(products.map(row => row.uomId))], query: "", page: 1, pageSize: 25 });
  const base = (productId: string) => {
    const product = products.find(row => row.id === productId), label = productLabels.items.find(row => row.value === productId)?.label;
    const unit = units.items.find(row => row.value === product?.uomId)?.label;
    if (!product || !label || !unit) throw new ModelValidationError("No se pudieron consultar los productos o unidades del resumen.");
    return { product: label, uomId: product.uomId, unit };
  };
  let rows: StockHierarchyRow[];
  if (request.mode === "detail") {
    const locations = await modelService("inventory.location").lookupInTransaction(tx, actor, { ids: [...new Set(details.map(row => row.locationId))], query: "", page: 1, pageSize: 25 });
    rows = details.map(row => ({ id: row.id, ...base(row.productId), location: locations.items.find(item => item.value === row.locationId)?.label ?? "", quantity: amount(row.quantity),
      availableQuantity: row.location.type === "internal" ? amount(row.quantity) : "0.000000", receivingQuantity: row.location.type === "receiving" ? amount(row.quantity) : "0.000000", quarantineQuantity: row.location.type === "quarantine" ? amount(row.quantity) : "0.000000" }));
  } else {
    const sums = async (type: "internal" | "receiving" | "quarantine") => tx.inventoryStock.groupBy({ by: ["productId"], where: { AND: [where, { productId: { in: ids }, location: { is: { type } } }] }, _sum: { quantity: true } });
    const [available, receiving, quarantine] = await Promise.all([sums("internal"), sums("receiving"), sums("quarantine")]);
    rows = aggregates.map(row => ({ id: row.productId, ...base(row.productId), location: null, quantity: amount(row._sum.quantity),
      availableQuantity: amount(available.find(item => item.productId === row.productId)?._sum.quantity), receivingQuantity: amount(receiving.find(item => item.productId === row.productId)?._sum.quantity), quarantineQuantity: amount(quarantine.find(item => item.productId === row.productId)?._sum.quantity) }));
  }
  return { rows, warehouse: scope.warehouse.name, location: rootLabel, total, page, pageSize: request.pageSize, mode: request.mode };
}
