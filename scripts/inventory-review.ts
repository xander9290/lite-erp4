import assert from "node:assert/strict";
import type { PrismaClient } from "../src/generated/prisma/client";
import type { ModelActor } from "../src/lib/orm/context";

type Place = { warehouse: { id: string; companyId: string }; internal: { id: string }; receiving: { id: string } };
type Doc = Record<string, unknown> & { id: string; revision: string; lineIds: Record<string, unknown>[] };
export type ReviewLine = { productId: string; uomId: string; quantity: string };
type Review = { place: Place; who: ModelActor; lines: ReviewLine[]; destinationLocationId?: string; quarantineReason?: string | null };

/**
 * Receiving policy used by the integration scenarios: goods arrive in Recepción and only
 * an explicit operator document makes them available (internal) or blocks them (quarantine).
 * Everything goes through the authorized operation service, never directly to balances.
 */
export async function reviewDraft(prisma: PrismaClient, { place, who, lines, destinationLocationId, quarantineReason }: Review): Promise<Doc> {
  const { modelService, getModuleModel, withActor } = await import("../src/lib/modules/registry");
  const blocked = quarantineReason !== undefined;
  const type = blocked ? "quarantine" : "transfer", code = blocked ? "REVIEW-Q" : "REVIEW";
  const operationType = await prisma.inventoryOperationtype.upsert({
    where: { warehouseId_code: { warehouseId: place.warehouse.id, code } }, update: {},
    create: { name: `Revisión ${code}`, code, type, companyId: place.warehouse.companyId, warehouseId: place.warehouse.id, sourceLocationId: place.receiving.id, destinationLocationId: blocked ? null : place.internal.id },
  });
  const line: Record<string, unknown> = { ...getModuleModel("inventory.operationline")!.entry.contract.createDefaults() };
  delete line.operationId;
  const result = await withActor(who, () => modelService("inventory.operation").save(prisma, who, {
    ...getModuleModel("inventory.operation")!.entry.contract.createDefaults(), operationTypeId: operationType.id, companyId: place.warehouse.companyId, warehouseId: place.warehouse.id,
    type, backorderPolicy: operationType.backorderPolicy, sourceLocationId: place.receiving.id, destinationLocationId: blocked ? null : destinationLocationId ?? place.internal.id,
    scheduledDate: blocked ? null : "2026-12-10T18:00:00.000Z", quarantineReason: quarantineReason ?? null,
    lineIds: lines.map(row => ({ ...line, productId: row.productId, uomId: row.uomId, plannedQuantity: row.quantity })),
  }));
  assert.ok(result.ok, JSON.stringify(result)); return result.values as Doc;
}

/** Executes the whole review and returns its confirmed document. */
export async function review(prisma: PrismaClient, input: Review): Promise<Doc> {
  const { modelService, withActor } = await import("../src/lib/modules/registry");
  const operation = modelService("inventory.operation"), { who } = input;
  let doc = await reviewDraft(prisma, input);
  async function act(action: string) {
    const result = await withActor(who, () => operation.action(prisma, who, { id: doc.id, revision: doc.revision, action }));
    assert.ok(result.ok, JSON.stringify(result)); doc = result.values as Doc;
  }
  if (input.quarantineReason !== undefined) { await act("confirmarCuarentena"); return doc; }
  await act("programar");
  const ready = await withActor(who, () => operation.save(prisma, who, { ...doc, lineIds: doc.lineIds.map(row => ({ ...row, doneQuantity: row.plannedQuantity })) }));
  assert.ok(ready.ok, JSON.stringify(ready)); doc = ready.values as Doc;
  await act("confirmar"); return doc;
}

/** Lines actually received by a confirmed receipt. */
export const receivedLines = (doc: Doc): ReviewLine[] => doc.lineIds.filter(row => Number(row.doneQuantity) > 0)
  .map(row => ({ productId: String(row.productId), uomId: String(row.uomId), quantity: String(row.doneQuantity) }));
