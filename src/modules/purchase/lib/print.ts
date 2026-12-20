import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import type { ModelActor } from "@/lib/orm";

type Row = Readonly<Record<string, unknown>>;
const text = (value: unknown) => typeof value === "string" ? value : value == null ? "" : String(value);

/**
 * The saved order as the supplier receives it. The service read applies access, record rules and
 * NoRead: Consulta prints without prices. Names are read with the actor's own permissions.
 */
export async function orderDocument(prisma: PrismaClient, actor: ModelActor, id: string) {
  const { modelService } = await import("@/lib/modules/registry");
  const read = await modelService("purchase.order").read(prisma, actor, id);
  if (!read.ok || !read.values) return null;
  const order = read.values as Row, lines = (order.lineIds ?? []) as Row[], payments = (order.paymentIds ?? []) as Row[];
  const ids = (field: string) => [...new Set(lines.flatMap(line => line[field] ? [String(line[field])] : []))];
  const names = await prisma.$transaction(async tx => {
    await tx.$executeRaw`SET TRANSACTION READ ONLY`;
    const env = (model: string) => modelService(model).environment(tx, actor);
    // One query at a time: an interactive transaction runs on a single connection.
    const supplier = await env("directory.partner").read(text(order.supplierId), ["name", "vat", "emails", "phones"]);
    const warehouse = await env("inventory.warehouse").read(text(order.warehouseId), ["name", "code"]);
    const company = await env("company.company").read(text(order.companyId), ["name", "code"]);
    const products = await env("product.product").readMany(ids("productId"), ["name", "sku"]);
    const units = await env("product.uom").readMany(ids("uomId"), ["name", "symbol"]);
    const packagings = await env("product.packaging").readMany(ids("packagingId"), ["name"]);
    const { readActorElementPolicies } = await import("@/lib/access/engine");
    const access = (await readActorElementPolicies(tx, actor)).fieldAccess;
    const hidden = access["purchase.order"]?.total?.noRead || access["purchase.orderline"]?.unitPrice?.noRead;
    const byId = (rows: readonly Row[]) => new Map(rows.map(row => [text(row.id), row]));
    return { hidden, supplier, warehouse, company, products: byId(products), units: byId(units), packagings: byId(packagings) };
  }, { isolationLevel: "RepeatableRead" });
  // Same rule as the form: whoever cannot read prices prints the order without them.
  const prices = !names.hidden;
  return {
    name: text(order.name), state: text(order.state), prices,
    company: text(names.company?.name), branchCode: text(names.company?.code),
    supplier: { name: text(names.supplier?.name), vat: text(names.supplier?.vat), emails: text(names.supplier?.emails), phones: text(names.supplier?.phones) },
    warehouse: [text(names.warehouse?.code), text(names.warehouse?.name)].filter(Boolean).join(" · "),
    expectedDate: text(order.expectedDate), confirmedAt: text(order.confirmedAt), supplierReference: text(order.supplierReference),
    paymentTerms: text(order.paymentTerms), paymentDays: order.paymentDays == null ? "" : text(order.paymentDays),
    notes: text(order.notes), applyTaxes: order.applyTaxes === true,
    totals: prices ? { subtotal: text(order.subtotal), taxTotal: text(order.taxTotal), withheldTotal: text(order.withheldTotal), total: text(order.total) } : null,
    lines: lines.map(line => {
      const product = names.products.get(text(line.productId)), unit = names.units.get(text(line.uomId));
      return {
        sku: text(product?.sku), product: text(product?.name) || "Producto no disponible",
        packaging: line.packagingId ? text(names.packagings.get(text(line.packagingId))?.name) || text(line.packagingName) : "",
        packagingQuantity: text(line.packagingQuantity), quantity: text(line.quantity), baseQuantity: text(line.baseQuantity),
        unit: unit ? text(unit.symbol) || text(unit.name) : "",
        ...(prices ? { unitPrice: text(line.unitPrice), discount: text(line.discount), subtotal: text(line.subtotal) } : {}),
      };
    }),
    payments: prices ? payments.map(payment => ({ name: text(payment.name), dueDate: text(payment.dueDate), amount: text(payment.amount) })) : [],
  };
}

export type OrderDocument = NonNullable<Awaited<ReturnType<typeof orderDocument>>>;
