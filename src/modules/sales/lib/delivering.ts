import "server-only";
import { ModelValidationError, type ActionContext } from "@/lib/orm";
import { deliverSale } from "@/modules/inventory/lib/sale-deliveries";
import { physicalProducts, readLineQuantities } from "@/modules/product/lib/line-quantities";
import { addQuantity } from "@/modules/product/lib/quantities";
import { pendingQuantity, progressState } from "./pending";

type Line = Readonly<Record<string, unknown>> & { id: string; productId: string; uomId: string; baseQuantity?: unknown; deliveredQuantity?: unknown; closedQuantity?: unknown };
type Order = Readonly<{ id: string; name: string; state: string; companyId: string; warehouseId: string; lineIds: readonly Line[] }>;
const messages = { invalid: "Revisa las cantidades por entregar.", excess: "No se puede entregar más de lo pendiente en el pedido.", empty: "Captura al menos una cantidad por entregar." };

function requireOpen(order: Order) {
  if (!["confirmed", "partial"].includes(order.state)) throw new ModelValidationError("Sólo se entrega un pedido confirmado con pendientes.");
}

/** Goods leave stock through one confirmed inventory document; services are only marked as delivered. */
export async function deliverOrder(input: unknown, params: { items: string; document?: string | null }, context: ActionContext) {
  const order = input as Order;
  requireOpen(order);
  const deliveries = readLineQuantities(params.items, order.lineIds, pendingQuantity, messages), reference = params.document?.trim() || null;
  const physical = await physicalProducts(deliveries, context), goods = deliveries.filter(({ line }) => physical.has(line.productId));
  const operation = goods.length ? await deliverSale({
    warehouseId: order.warehouseId,
    reference: [order.name, reference].filter(Boolean).join(" · "),
    lines: goods.map(({ line, quantity }) => ({ productId: line.productId, uomId: line.uomId, quantity })),
  }, context) : null;
  const deliveredAt = operation?.confirmedAt ?? new Date();
  await context.tx.salesDelivery.createMany({ data: deliveries.map(({ line, quantity }) => {
    const document = physical.has(line.productId) ? operation : null;
    return {
      name: document?.name ?? "Servicio entregado", operationId: document?.id ?? null, orderId: order.id, orderLineId: line.id, companyId: order.companyId,
      productId: line.productId, uomId: line.uomId, quantity, deliveredAt, reference, createBy: context.actor.id,
    };
  }) });
  const delivered = new Map(deliveries.map(({ line, quantity }) => [line.id, quantity]));
  const lineIds = order.lineIds.map(line => delivered.has(line.id) ? { ...line, deliveredQuantity: addQuantity(line.deliveredQuantity, delivered.get(line.id)) } : line);
  return { state: progressState(lineIds), lineIds };
}

/** The rest will not be delivered: the order stops waiting for it. Stock does not change. */
export function closePending(input: unknown, reason: string) {
  const order = input as Order;
  requireOpen(order);
  if (order.state !== "partial") throw new ModelValidationError("Todavía no se entrega nada: cancela el pedido en lugar de cerrar pendientes.");
  return { state: "delivered", closeReason: reason, lineIds: order.lineIds.map(line => ({ ...line, closedQuantity: addQuantity(line.closedQuantity, pendingQuantity(line)) })) };
}
