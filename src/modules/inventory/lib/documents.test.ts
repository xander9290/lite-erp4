import assert from "node:assert/strict";
import test from "node:test";
import type { ModelContext } from "@/lib/orm";
import { prepareOperation, type OperationData } from "./documents";

const base: OperationData = { id: "op", name: "INV-000001", state: "draft", operationTypeId: "type", companyId: "branch", warehouseId: "warehouse", type: "receipt", backorderPolicy: "ask", backorderOfId: null, sourceLocationId: "supplier", destinationLocationId: "internal", scheduledDate: "2026-12-10T18:00:00.000Z", confirmedAt: null, documentDate: "2026-12-04", reference: null, lineIds: [{ id: "line", productId: "product", uomId: "unit", plannedQuantity: "10.000000", doneQuantity: "0.000000", inputUnitCost: "2.000000", costReason: null }] };
function context(previous: OperationData | null, action?: string): ModelContext {
  return { id: previous?.id, previous, action, operation: previous ? "update" : "create", company: { id: "branch", name: "Branch", parentId: "matrix" }, tx: {}, actor: { id: "actor", sessionVersion: 0 }, env: {} } as unknown as ModelContext;
}
const data = (value: OperationData) => value as unknown as Record<string, unknown>;

test("manual transitions and separately edited server copies fail; authorized actions supply context", async () => {
  await assert.rejects(prepareOperation(data({ ...base, state: "scheduled" }), context(base)), /acciones/);
  await assert.rejects(prepareOperation(data({ ...base, warehouseId: "other" }), context(base)), /se obtienen/);
  await assert.rejects(prepareOperation(data({ ...base, backorderOfId: "other" }), context(base)), /origen/);
  assert.equal((await prepareOperation(data({ ...base, state: "scheduled" }), context(base, "programar"))).state, "scheduled");
});

test("planning is frozen while scheduled, preparation is editable and reprogramming uses its action", async () => {
  const scheduled = { ...base, state: "scheduled" as const };
  await assert.rejects(prepareOperation(data({ ...scheduled, lineIds: [{ ...base.lineIds[0], plannedQuantity: "12.000000" }] }), context(scheduled)), /Borrador/);
  assert.equal((await prepareOperation(data({ ...scheduled, lineIds: [{ ...base.lineIds[0], doneQuantity: "2.000000" }] }), context(scheduled))).state, "scheduled");
  const reprogrammed = { ...scheduled, scheduledDate: "2026-12-01T18:00:00.000Z" };
  await assert.rejects(prepareOperation(data(reprogrammed), context(scheduled)), /Reprogramar/);
  assert.equal((await prepareOperation(data(reprogrammed), context(scheduled, "reprogramar"))).scheduledDate, reprogrammed.scheduledDate);
});

test("closed documents are semantically immutable and cannot be moved to another branch", async () => {
  const confirmed = { ...base, state: "confirmed" as const, confirmedAt: "2026-12-06T18:00:00.000Z" };
  assert.deepEqual(await prepareOperation(data(confirmed), context(confirmed)), data(confirmed));
  await assert.rejects(prepareOperation(data({ ...confirmed, reference: "modified" }), context(confirmed)), /inmutables/);
  await assert.rejects(prepareOperation(data({ ...base, companyId: "other" }), context(base)), /sucursal/);
});

test("openings only transition from draft through their dedicated confirmation; no source or backorder", async () => {
  const opening: OperationData = { ...base, type: "opening", sourceLocationId: null, scheduledDate: null, openingReason: "Carga inicial" };
  const confirmed = { ...opening, state: "confirmed" as const, confirmedAt: "2026-12-07T18:00:00.000Z" };
  assert.equal((await prepareOperation(data(confirmed), context(opening, "confirmarApertura"))).state, "confirmed");
  await assert.rejects(prepareOperation(data(confirmed), context(opening, "confirmar")), /acciones/);
  await assert.rejects(prepareOperation(data({ ...opening, state: "scheduled" }), context(opening, "programar")), /programación/);
  await assert.rejects(prepareOperation(data({ ...opening, sourceLocationId: "supplier" }), context(opening)), /origen/);
  await assert.rejects(prepareOperation(data({ ...confirmed, openingReason: "Otro motivo" }), context(confirmed)), /inmutables/);
  await assert.rejects(prepareOperation(data({ ...base, state: "confirmed", confirmedAt: confirmed.confirmedAt }), context(base, "confirmarApertura")), /acciones/);
});

test("physical counts protect their capture timestamp, identity and state transitions", async () => {
  const draft: OperationData = { ...base, type: "count", sourceLocationId: "internal", destinationLocationId: "adjustment", countStartedAt: null };
  const active: OperationData = { ...draft, state: "counting", countStartedAt: "2026-12-07T18:00:00.000Z" };
  await assert.rejects(prepareOperation(data(active), context(draft)), /acciones/);
  assert.equal((await prepareOperation(data(active), context(draft, "iniciarConteo"))).state, "counting");
  await assert.rejects(prepareOperation(data({ ...active, countStartedAt: "2026-12-06T18:00:00.000Z" }), context(active)), /inicio del conteo/);
  await assert.rejects(prepareOperation(data({ ...active, sourceLocationId: "other" }), context(active)), /conteo nuevo/);
  assert.equal((await prepareOperation(data(draft), context(active, "volverABorrador"))).countStartedAt, null);
  const final = { ...active, state: "confirmed" as const, confirmedAt: "2026-12-07T19:00:00.000Z" };
  await assert.rejects(prepareOperation(data(final), context(active, "confirmar")), /acciones/);
  assert.equal((await prepareOperation(data(final), context(active, "confirmarConteo"))).state, "confirmed");
  await assert.rejects(prepareOperation(data({ ...base, countStartedAt: active.countStartedAt }), context(base)), /inicio del conteo/);
  await assert.rejects(prepareOperation(data({ ...final, countReason: "Alterado" }), context(final)), /inmutables/);
});

test("a new draft switched to count clears quantities hidden by the count form", async () => {
  const draft: OperationData = { ...base, type: "count", sourceLocationId: "internal", destinationLocationId: "adjustment", countStartedAt: null };
  const creation = { ...context(null), env: { InventoryOperationtype: { read: async () => ({ active: true, companyId: "branch", warehouseId: "warehouse", type: "count", backorderPolicy: "ask", sourceLocationId: "internal", destinationLocationId: "adjustment" }) } } as unknown as ModelContext["env"] };
  const prepared = await prepareOperation(data(draft), creation);
  assert.equal((prepared.lineIds as OperationData["lineIds"])[0].plannedQuantity, "0");
  assert.equal((prepared.lineIds as OperationData["lineIds"])[0].doneQuantity, "0");
  assert.equal((prepared.lineIds as OperationData["lineIds"])[0].productId, "product");
});
