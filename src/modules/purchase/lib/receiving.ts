import "server-only";
import { z } from "zod";
import { ModelValidationError, type ActionContext } from "@/lib/orm";
import { ActionParameterError } from "@/lib/orm/context";
import { compareDecimals, normalizeDecimal } from "@/lib/orm/decimal";
import { assertStep } from "@/modules/inventory/lib/arithmetic";
import { receivePurchase } from "@/modules/inventory/lib/purchase-receipts";
import { addQuantity, isPositive, pendingQuantity, progressState } from "./pending";

type Line = Readonly<Record<string, unknown>> & { id: string; productId: string; uomId: string; unitCost: string; baseQuantity?: unknown; receivedQuantity?: unknown; closedQuantity?: unknown };
type Order = Readonly<{ id: string; name: string; state: string; companyId: string; warehouseId: string; lineIds: readonly Line[] }>;
export type Arrival = { line: Line; quantity: string };

const schema = z.array(z.strictObject({ lineId: z.string().min(1).max(100), quantity: z.string().max(40) })).min(1).max(50);
const invalid = (message: string): never => { throw new ActionParameterError(message, { items: message }); };

/** The browser only says how much of each line arrived; everything else comes from the saved order. */
export function readArrivals(input: string, lines: readonly Line[]): Arrival[] {
  let items: z.infer<typeof schema>;
  try {
    items = schema.parse(JSON.parse(input)).map(item => ({ ...item, quantity: normalizeDecimal(item.quantity, { precision: 24, scale: 6 }) }));
  } catch { return invalid("Revisa las cantidades recibidas."); }
  if (new Set(items.map(item => item.lineId)).size !== items.length) return invalid("Cada producto se captura una sola vez por llegada.");
  const arrivals = items.flatMap(({ lineId, quantity }) => {
    const line = lines.find(row => row.id === lineId);
    if (!line) return invalid("La orden cambió. Cierra esta ventana y vuelve a abrirla.");
    if (quantity.startsWith("-") || compareDecimals(quantity, pendingQuantity(line)) > 0) return invalid("No se puede recibir más de lo pendiente en la orden.");
    return isPositive(quantity) ? [{ line, quantity }] : [];
  });
  return arrivals.length ? arrivals : invalid("Captura al menos una cantidad recibida.");
}

function requireOpen(order: Order) {
  if (!["confirmed", "partial"].includes(order.state)) throw new ModelValidationError("Sólo se recibe una orden confirmada con pendientes.");
}

/** Goods enter stock through one confirmed inventory document; services are only marked as received. */
export async function receiveOrder(input: unknown, params: { items: string; document?: string | null }, context: ActionContext) {
  const order = input as Order;
  requireOpen(order);
  const arrivals = readArrivals(params.items, order.lineIds), supplierDocument = params.document?.trim() || null;
  const products = new Map((await context.env.ProductProduct.readMany([...new Set(arrivals.map(({ line }) => line.productId))], ["type"])).map(product => [product.id, product.type]));
  const steps = new Map((await context.env.ProductUom.readMany([...new Set(arrivals.map(({ line }) => line.uomId))], ["quantityStep"])).map(unit => [unit.id, unit.quantityStep]));
  for (const { line, quantity } of arrivals) {
    const step = steps.get(line.uomId);
    if (!products.has(line.productId) || !step) throw new ModelValidationError("Un producto de la orden o su unidad no está disponible con tus permisos.");
    try { assertStep(quantity, step); } catch { invalid("Las cantidades deben respetar la fracción mínima de su unidad."); }
  }
  const goods = arrivals.filter(({ line }) => products.get(line.productId) === "goods");
  const operation = goods.length ? await receivePurchase({
    warehouseId: order.warehouseId,
    reference: [order.name, supplierDocument].filter(Boolean).join(" · "),
    costReason: `Costo cero acordado en ${order.name}`,
    lines: goods.map(({ line, quantity }) => ({ productId: line.productId, uomId: line.uomId, quantity, unitCost: line.unitCost })),
  }, context) : null;
  const receivedAt = operation?.confirmedAt ?? new Date();
  await context.tx.purchaseReceipt.createMany({ data: arrivals.map(({ line, quantity }) => {
    const document = products.get(line.productId) === "goods" ? operation : null;
    return {
      name: document?.name ?? "Servicio recibido", operationId: document?.id ?? null, orderId: order.id, orderLineId: line.id, companyId: order.companyId,
      productId: line.productId, uomId: line.uomId, quantity, receivedAt, supplierDocument, createBy: context.actor.id,
    };
  }) });
  const received = new Map(arrivals.map(({ line, quantity }) => [line.id, quantity]));
  const lineIds = order.lineIds.map(line => received.has(line.id) ? { ...line, receivedQuantity: addQuantity(line.receivedQuantity, received.get(line.id)) } : line);
  return { state: progressState(lineIds), lineIds };
}

/** The supplier will not deliver the rest: the order stops waiting for it. Stock does not change. */
export function closeShortages(input: unknown, reason: string) {
  const order = input as Order;
  requireOpen(order);
  if (order.state !== "partial") throw new ModelValidationError("Todavía no se recibe nada: cancela la orden en lugar de cerrar faltantes.");
  return { state: "received", closeReason: reason, lineIds: order.lineIds.map(line => ({ ...line, closedQuantity: addQuantity(line.closedQuantity, pendingQuantity(line)) })) };
}
