import "server-only";
import { ModelValidationError, type ActionContext } from "@/lib/orm";
import { receivePurchase } from "@/modules/inventory/lib/purchase-receipts";
import { physicalProducts, readLineQuantities } from "@/modules/product/lib/line-quantities";
import { addQuantity, pendingQuantity, progressState } from "./pending";

type Line = Readonly<Record<string, unknown>> & { id: string; productId: string; uomId: string; unitCost: string; baseQuantity?: unknown; receivedQuantity?: unknown; closedQuantity?: unknown };
type Order = Readonly<{ id: string; name: string; state: string; companyId: string; warehouseId: string; lineIds: readonly Line[] }>;
const messages = { invalid: "Revisa las cantidades recibidas.", excess: "No se puede recibir más de lo pendiente en la orden.", empty: "Captura al menos una cantidad recibida." };

function requireOpen(order: Order) {
  if (!["confirmed", "partial"].includes(order.state)) throw new ModelValidationError("Sólo se recibe una orden confirmada con pendientes.");
}

/** Goods enter stock through one confirmed inventory document; services are only marked as received. */
export async function receiveOrder(input: unknown, params: { items: string; document?: string | null }, context: ActionContext) {
  const order = input as Order;
  requireOpen(order);
  const arrivals = readLineQuantities(params.items, order.lineIds, pendingQuantity, messages), supplierDocument = params.document?.trim() || null;
  const physical = await physicalProducts(arrivals, context), goods = arrivals.filter(({ line }) => physical.has(line.productId));
  const operation = goods.length ? await receivePurchase({
    warehouseId: order.warehouseId,
    reference: [order.name, supplierDocument].filter(Boolean).join(" · "),
    costReason: `Costo cero acordado en ${order.name}`,
    lines: goods.map(({ line, quantity }) => ({ productId: line.productId, uomId: line.uomId, quantity, unitCost: line.unitCost })),
  }, context) : null;
  const receivedAt = operation?.confirmedAt ?? new Date();
  await context.tx.purchaseReceipt.createMany({ data: arrivals.map(({ line, quantity }) => {
    const document = physical.has(line.productId) ? operation : null;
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
