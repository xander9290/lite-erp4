import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { ModelActor } from "@/lib/orm/context";
import { decimal, quantity } from "./arithmetic";

type Context = { tx: Prisma.TransactionClient; actor: ModelActor };
/** FIFO attributes physical departures, independently of AVCO. Existing history is reconciled lazily. */
export async function receivingApplications(context: Context, locationId: string, productId: string, preferred?: { outgoingId: string; receiptId: string }) {
  const movements = await context.tx.inventoryMovement.findMany({ where: { productId, OR: [{ destinationLocationId: locationId }, { sourceLocationId: locationId }] }, orderBy: { posting: "asc" }, select: { id: true, companyId: true, posting: true, sourceLocationId: true, destinationLocationId: true, quantity: true } });
  const receipts = movements.filter(row => row.destinationLocationId === locationId);
  const allocations = await context.tx.inventoryReceivingallocation.findMany({ where: { receiptMovementId: { in: receipts.map(row => row.id) } } });
  const remaining = new Map(receipts.map(row => [row.id, quantity(row.quantity.toFixed())]));
  const allocated = new Map<string, bigint>();
  for (const row of allocations) {
    remaining.set(row.receiptMovementId, remaining.get(row.receiptMovementId)! - quantity(row.quantity.toFixed()));
    allocated.set(row.outgoingMovementId, (allocated.get(row.outgoingMovementId) ?? 0n) + quantity(row.quantity.toFixed()));
  }
  const missing: { receiptMovementId: string; outgoingMovementId: string; companyId: string; quantity: string }[] = [];
  let cursor = 0;
  for (const outgoing of movements.filter(row => row.sourceLocationId === locationId)) {
    let amount = quantity(outgoing.quantity.toFixed()) - (allocated.get(outgoing.id) ?? 0n);
    const apply = (receipt: (typeof receipts)[number]) => {
      const balance = remaining.get(receipt.id) ?? 0n;
      const used = balance < amount ? balance : amount;
      if (used <= 0n || receipt.posting >= outgoing.posting) return;
      remaining.set(receipt.id, balance - used); amount -= used;
      missing.push({ receiptMovementId: receipt.id, outgoingMovementId: outgoing.id, companyId: outgoing.companyId, quantity: decimal(used, 6, 24) });
    };
    const selected = preferred?.outgoingId === outgoing.id ? receipts.find(row => row.id === preferred.receiptId) : undefined;
    if (selected) apply(selected);
    while (amount > 0n && cursor < receipts.length) {
      const receipt = receipts[cursor];
      if (receipt.posting >= outgoing.posting) break;
      apply(receipt);
      if ((remaining.get(receipt.id) ?? 0n) <= 0n) cursor++;
    }
    // Legacy stock without an incoming movement is never attributed to another receipt.
  }
  return { remaining, missing, movementIds: movements.map(row => row.id), allocationIds: allocations.map(row => row.id) };
}

export async function settleReceivingApplications(context: Context, locationId: string, productId: string, preferred?: { outgoingId: string; receiptId: string }) {
  const result = await receivingApplications(context, locationId, productId, preferred);
  for (const row of result.missing) await context.tx.inventoryReceivingallocation.upsert({ where: { receiptMovementId_outgoingMovementId: { receiptMovementId: row.receiptMovementId, outgoingMovementId: row.outgoingMovementId } },
    create: { ...row, createBy: context.actor.id }, update: { quantity: { increment: row.quantity } } });
  return result.remaining;
}
