import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { ModelValidationError, type ModelContext, type ActionContext } from "@/lib/orm";
import { AccessError } from "@/lib/auth/policy";
import { recordActivity } from "@/lib/orm/activity.server";
import { nestedWrite } from "@/lib/orm/environment";
import { quantity, decimal, assertStep } from "./arithmetic";
import { resolutionCounters } from "./transit-values";

type Context = Pick<ModelContext, "tx" | "actor" | "company" | "env">;
type RequestLine = { id?: string; productId: string; uomId: string; requestedQuantity: string; authorizedQuantity: string; transferQuantity: string; assignedQuantity: string; sentQuantity: string; receivedQuantity: string; closedQuantity: string };
type Request = { id?: string; state: string; companyId: string; supplierCompanyId: string; matrixId: string; warehouseKey: string; requesterName: string | null; supplierName: string | null; requiredDate: string | null; reference: string | null; decisionReason: string | null; operationTypeKey: string | null; sourceLocationKey: string | null; scheduledDate: string | null; arrivalDate: string | null; lineIds: RequestLine[] };
function fail(message: string): never { throw new ModelValidationError(message); }
const request = (input: unknown) => input as Request;
export async function requestAdministrator(context: Pick<Context, "tx" | "actor">) {
  const { readAccessCapabilities } = await import("@/lib/access/engine");
  const access = await readAccessCapabilities(context.tx, context.actor);
  return access.isAdmin || access.groups.has("inventory.admin");
}
function participant(record: Request, context: Pick<Context, "company">) {
  if (!context.company?.parentId || record.matrixId !== context.company.parentId || ![record.companyId, record.supplierCompanyId].includes(context.company.id)) fail("La solicitud no está disponible para esta sucursal.");
}
async function references(record: Request, context: Context, active: boolean) {
  const warehouse = await context.env.InventoryWarehouse.read(record.warehouseKey, ["name", "companyId", "active"]);
  const supplier = await context.tx.companyCompany.findFirst({ where: { parentId: context.company!.parentId, id: { equals: record.supplierCompanyId, not: context.company!.id } }, select: { id: true, name: true, active: true } });
  const company = await context.env.CompanyCompany.read(context.company!.id, ["name", "active"]);
  if (!warehouse || warehouse.companyId !== context.company?.id || !company || !supplier || (active && (!warehouse.active || !supplier.active || !company.active))) fail("Selecciona tu almacén receptor y otra sucursal activa de la misma matriz.");
  if (active && !await context.tx.inventoryLocation.findFirst({ where: { companyId: warehouse.companyId, warehouseId: warehouse.id, type: "receiving", active: true }, select: { id: true } })) fail("El almacén receptor debe tener una ubicación activa de tipo Recepción.");
  return { requesterName: `${company.name} · ${warehouse.name}`, supplierName: supplier.name };
}
async function validateProducts(record: Request, context: Context) {
  if (!record.lineIds.length || record.lineIds.length > 50 || new Set(record.lineIds.map(line => line.productId)).size !== record.lineIds.length) fail("Incluye entre uno y 50 productos únicos.");
  const products = await context.env.ProductProduct.readMany(record.lineIds.map(line => line.productId), ["type", "active", "uomId"]);
  const units = await context.env.ProductUom.readMany([...new Set(products.map(row => row.uomId))], ["quantityStep", "active"]);
  for (const line of record.lineIds) {
    const product = products.find(row => row.id === line.productId), unit = units.find(row => row.id === line.uomId);
    if (!product?.active || product.type !== "goods" || product.uomId !== line.uomId || !unit?.active || quantity(line.requestedQuantity) <= 0n || quantity(line.authorizedQuantity) > quantity(line.requestedQuantity)) fail("Revisa los productos activos, su UdM y las cantidades solicitadas/autorizadas.");
    for (const field of ["requestedQuantity", "authorizedQuantity", "transferQuantity"] as const) assertStep(line[field], unit.quantityStep, field);
  }
}
export async function prepareRequest(input: Record<string, unknown>, context: ModelContext) {
  let next = request(input);
  const previous = context.previous ? request(context.previous) : null;
  if (!context.company?.parentId) fail("Selecciona una sucursal con matriz.");
  if (!previous) {
    if (next.state !== "draft" || input.submittedAt || next.decisionReason || [next.operationTypeKey, next.sourceLocationKey, next.scheduledDate, next.arrivalDate].some(Boolean) || next.lineIds.some(line => ["authorizedQuantity", "transferQuantity", "assignedQuantity", "sentQuantity", "receivedQuantity", "closedQuantity"].some(key => quantity(String(line[key as keyof RequestLine] ?? "0")) !== 0n))) fail("Una solicitud nueva comienza en Borrador, sin hechos ni autorizaciones.");
    next = { ...next, companyId: context.company.id, matrixId: context.company.parentId };
    return { ...next, ...await references(next, context, false) } as unknown as Record<string, unknown>;
  }
  participant(previous, context);
  if (["companyId", "matrixId"].some(key => input[key] !== context.previous?.[key])) fail("Conserva la identidad de la solicitud.");
  const receiver = previous.companyId === context.company.id, source = previous.supplierCompanyId === context.company.id;
  if (["completed", "rejected", "cancelled"].includes(previous.state)) fail("La solicitud cerrada es inmutable.");
  if (previous.state !== "draft" || !receiver) {
    const fixed = ["supplierCompanyId", "warehouseKey", "requiredDate", "reference", "requesterName", "supplierName"];
    if (fixed.some(key => input[key] !== context.previous?.[key]) || JSON.stringify(next.lineIds.map(line => [line.id, line.productId, line.uomId, line.requestedQuantity])) !== JSON.stringify(previous.lineIds.map(line => [line.id, line.productId, line.uomId, line.requestedQuantity]))) fail("Lo solicitado conserva sus referencias y cantidades después de enviarse.");
  }
  const action = context.action;
  if (input.submittedAt !== context.previous?.submittedAt && action !== "solicitar") fail("La fecha de solicitud la establece el servidor al solicitar.");
  const transitions: Record<string, [string, string]> = { solicitar: ["draft", "requested"], autorizar: ["requested", "approved"], rechazar: ["requested", "rejected"] };
  if (next.state !== previous.state && !(transitions[action ?? ""]?.[0] === previous.state && transitions[action ?? ""]?.[1] === next.state) && !(action === "cancelar" && receiver && ["draft", "requested"].includes(previous.state) && next.state === "cancelled")) fail("Usa las acciones autorizadas para cambiar el estado.");
  if (["operationTypeKey", "sourceLocationKey", "scheduledDate", "arrivalDate"].some(key => input[key] !== context.previous?.[key]) && (!source || !["approved", "attending"].includes(previous.state))) fail("Sólo la abastecedora prepara el traslado autorizado.");
  if (next.decisionReason !== previous.decisionReason && !["cancelar", "rechazar", "cerrarPendientes"].includes(action ?? "")) fail("El motivo se registra mediante la acción de decisión o cierre.");
  if (previous.state === "draft") {
    const labels = await references(next, context, next.state === "requested");
    next = { ...next, ...labels };
  }
  return next as unknown as Record<string, unknown>;
}

/** Request row lock serializes assignment, cancellation release and final closures. */
async function lockRequest(id: string, context: Context) {
  const row = await context.tx.inventoryTransferrequest.findUniqueOrThrow({ where: { id } });
  participant(row as unknown as Request, context);
  await context.tx.inventoryTransferrequest.update({ where: { id }, data: { updatedAt: row.updatedAt } });
  return row;
}
async function authorizedRequest(id: string, context: Context) {
  const { authorizeModel, readActorElementPolicies } = await import("@/lib/access/engine");
  const policies = await readActorElementPolicies(context.tx, context.actor);
  for (const model of ["inventory.transferrequest", "inventory.transferrequestline", "inventory.branchtransfer", "inventory.branchtransferline"]) {
    const scope = await authorizeModel(context.tx, context.actor, model, model.startsWith("inventory.transferrequest") ? "write" : "read");
    if (model === "inventory.transferrequest" && !await context.tx.inventoryTransferrequest.findFirst({ where: { AND: [{ id }, (scope ?? {}) as Prisma.InventoryTransferrequestWhereInput] }, select: { id: true } })) throw new AccessError("DENIED");
    if (Object.values(policies.fieldAccess[model] ?? {}).some(field => field.noRead || (model.startsWith("inventory.transferrequest") && field.noWrite))) throw new AccessError("DENIED");
  }
}
export async function requestProjection(id: string, context: Context) {
  await authorizedRequest(id, context);
  const record = await context.tx.inventoryTransferrequest.findUniqueOrThrow({ where: { id }, include: { inventoryTransferrequestlineRequestIdRecords: true } });
  participant(record as unknown as Request, context);
  const transfers = await context.tx.inventoryBranchtransfer.findMany({ where: { requestId: id }, include: { inventoryBranchtransferlineTransferIdRecords: true } });
  const { authorizeModel } = await import("@/lib/access/engine");
  const scope = (await authorizeModel(context.tx, context.actor, "inventory.branchtransfer", "read") ?? {}) as Prisma.InventoryBranchtransferWhereInput;
  const lineScope = (await authorizeModel(context.tx, context.actor, "inventory.branchtransferline", "read") ?? {}) as Prisma.InventoryBranchtransferlineWhereInput;
  if (await context.tx.inventoryBranchtransfer.count({ where: { AND: [{ requestId: id }, scope] } }) !== transfers.length) throw new AccessError("DENIED");
  const lineIds = transfers.flatMap(row => row.inventoryBranchtransferlineTransferIdRecords.map(line => line.id));
  if (await context.tx.inventoryBranchtransferline.count({ where: { AND: [{ id: { in: lineIds } }, lineScope] } }) !== lineIds.length) throw new AccessError("DENIED");
  const metrics = record.inventoryTransferrequestlineRequestIdRecords.map(line => {
    let assigned = 0n, sent = 0n, received = 0n;
    for (const transfer of transfers) for (const row of transfer.inventoryBranchtransferlineTransferIdRecords) if (row.productId === line.productId) {
      if (row.uomId !== line.uomId) fail("La UdM del traslado no coincide con la solicitud.");
      assigned += transfer.state === "cancelled" ? 0n : quantity(row.plannedQuantity.toFixed(6)) - quantity(row.cancelledQuantity.toFixed(6));
      sent += quantity(row.sentQuantity.toFixed(6)); received += quantity(row.receivedQuantity.toFixed(6));
    }
    if (assigned + quantity(line.closedQuantity.toFixed(6)) > quantity(line.authorizedQuantity.toFixed(6))) fail("Los traslados exceden la cantidad autorizada pendiente.");
    return { line, assigned, sent, received };
  });
  let state = record.state;
  if (["approved", "attending", "completed"].includes(state)) {
    const covered = metrics.every(({ line, assigned }) => assigned + quantity(line.closedQuantity.toFixed(6)) === quantity(line.authorizedQuantity.toFixed(6)));
    state = covered && transfers.every(row => ["completed", "cancelled"].includes(row.state)) ? "completed" : transfers.length ? "attending" : "approved";
  }
  return { record, transfers, metrics, state };
}
const canonical = (row: Record<string, unknown>) => Object.fromEntries(Object.entries(row).map(([key, value]) => [key, value instanceof Date ? value.toISOString() : value && typeof value === "object" && "toFixed" in value ? (value as { toFixed: (n: number) => string }).toFixed(6) : value]));
export async function syncRequest(id: string, context: Context) {
  await lockRequest(id, context);
  const plan = await requestProjection(id, context);
  const { getModuleModel } = await import("@/lib/modules/registry");
  let changed = plan.state !== plan.record.state;
  for (const { line, assigned, sent, received } of plan.metrics) {
    const values = { assignedQuantity: decimal(assigned, 6, 24), sentQuantity: decimal(sent, 6, 24), receivedQuantity: decimal(received, 6, 24) };
    if (Object.entries(values).every(([key, value]) => value === line[key as "assignedQuantity"].toFixed(6))) continue;
    const after = await context.tx.inventoryTransferrequestline.update({ where: { id: line.id }, data: { ...values, updatedAt: new Date(Math.max(Date.now(), line.updatedAt.getTime() + 1)) } });
    await recordActivity(context.tx, "InventoryTransferrequestline", context.actor.id, getModuleModel("inventory.transferrequestline")!.entry.contract.metadata, canonical(line), canonical(after) as { id: string }, "Seguimiento del traslado");
    changed = true;
  }
  if (changed) {
    const after = await context.tx.inventoryTransferrequest.update({ where: { id }, data: { state: plan.state, updatedAt: new Date(Math.max(Date.now(), plan.record.updatedAt.getTime() + 1)) } });
    await recordActivity(context.tx, "InventoryTransferrequest", context.actor.id, getModuleModel("inventory.transferrequest")!.entry.contract.metadata, canonical(plan.record), canonical(after) as { id: string }, "Avance de la solicitud");
  }
}
export async function requestAction(input: unknown, kind: "submit" | "approve" | "reject" | "cancel" | "transfer" | "close", context: ActionContext, reason?: string) {
  const record = request(input); participant(record, context);
  if (!record.id) fail("Guarda la solicitud antes de ejecutarla.");
  await lockRequest(record.id, context);
  const receiver = record.companyId === context.company!.id, source = record.supplierCompanyId === context.company!.id;
  if (kind === "submit") {
    if (!receiver || record.state !== "draft") fail("Sólo destino envía su Borrador.");
    await references(record, context, true); await validateProducts(record, context);
    return { state: "requested", submittedAt: new Date().toISOString() };
  }
  if (kind === "approve" || kind === "reject") {
    if (!source || record.state !== "requested" || !await requestAdministrator(context)) fail("Sólo Administrador de la abastecedora decide una solicitud recibida.");
    if (kind === "reject") return { state: "rejected", decisionReason: requiredReason(reason), lineIds: record.lineIds.map(line => ({ ...line, authorizedQuantity: "0" })) };
    await validateProducts(record, context);
    if (!record.lineIds.some(line => quantity(line.authorizedQuantity) > 0n)) fail("Autoriza al menos una cantidad mayor que cero o rechaza la solicitud.");
    return { state: "approved" };
  }
  if (kind === "cancel") {
    if (!receiver || !["draft", "requested"].includes(record.state)) fail("Sólo destino cancela una solicitud antes de autorizar.");
    return { state: "cancelled", decisionReason: requiredReason(reason) };
  }
  if (!["approved", "attending"].includes(record.state)) fail("Usa una solicitud autorizada pendiente de atender.");
  const plan = await requestProjection(record.id, context);
  if (kind === "close") {
    if (!await requestAdministrator(context)) fail("Sólo Administrador cierra cantidades pendientes.");
    let closed = false;
    const lineIds = record.lineIds.map(line => {
      const metric = plan.metrics.find(row => row.line.id === line.id)!;
      const remaining = quantity(line.authorizedQuantity) - metric.assigned - quantity(line.closedQuantity);
      closed ||= remaining > 0n;
      return { ...line, closedQuantity: decimal(quantity(line.closedQuantity) + remaining, 6, 24) };
    });
    if (!closed) fail("No hay cantidades sin asignar que cerrar; cancela primero un traslado no enviado si corresponde.");
    return { decisionReason: requiredReason(reason), lineIds };
  }
  if (!source) fail("Sólo la abastecedora genera traslados.");
  await validateProducts(record, context);
  const selected = record.lineIds.filter(line => quantity(line.transferQuantity) > 0n);
  if (!selected.length) fail("Captura alguna cantidad A asignar.");
  for (const line of selected) {
    const metric = plan.metrics.find(row => row.line.id === line.id)!;
    if (quantity(line.transferQuantity) + metric.assigned + quantity(line.closedQuantity) > quantity(line.authorizedQuantity)) fail("La cantidad excede lo autorizado sin asignar.");
  }
  const { modelService, getModuleModel } = await import("@/lib/modules/registry");
  const defaults = getModuleModel("inventory.branchtransfer")!.entry.contract.createDefaults();
  await nestedWrite(context.tx, "InventoryBranchtransfer", () => modelService("inventory.branchtransfer").transaction.persist(context.tx, context.actor, {
    ...defaults, name: "", requestId: record.id, operationTypeKey: record.operationTypeKey, sourceLocationKey: record.sourceLocationKey,
    destinationWarehouseKey: record.warehouseKey, scheduledDate: record.scheduledDate, arrivalDate: record.arrivalDate, reference: record.reference,
    lineIds: selected.map(line => ({ productId: line.productId, uomId: line.uomId, plannedQuantity: line.transferQuantity, sendQuantity: "0", sentQuantity: "0", receivedQuantity: "0", cancelledQuantity: "0", incomingQuantity: "0", transitQuantity: "0", returnQuantity: "0", ...Object.fromEntries(resolutionCounters.map(key => [key, "0"])) })),
  }, "Traslado desde solicitud", { system: true, action: "generarTraslado" }));
  return { lineIds: record.lineIds.map(line => ({ ...line, transferQuantity: "0" })) };
}
function requiredReason(reason: string | undefined) { if (!reason?.trim()) fail("Captura el motivo de la decisión."); return reason.trim(); }

export async function prepareRequestTransfer(values: Record<string, unknown>, context: ModelContext) {
  const previous = context.previous;
  const id = values.requestId;
  if (previous && (previous.requestId ?? null) !== (id ?? null)) fail("El vínculo con la solicitud es inmutable.");
  if (!id) return;
  const row = await context.tx.inventoryTransferrequest.findUniqueOrThrow({ where: { id: String(id) } });
  participant(row as unknown as Request, context);
  if (values.destinationWarehouseKey !== row.warehouseKey || values.companyId !== row.supplierCompanyId || values.destinationCompanyId !== row.companyId) fail("El traslado debe conservar los participantes y el almacén receptor de la solicitud.");
  if (previous) {
    const fixed = (input: unknown) => request(input).lineIds.map(line => [line.id, line.productId, line.uomId, (line as unknown as { plannedQuantity: string }).plannedQuantity]);
    if (JSON.stringify(fixed(values)) !== JSON.stringify(fixed(previous))) fail("Las cantidades asignadas a una solicitud son inmutables; cancela el traslado no enviado y vuelve a asignar.");
    return;
  }
  const backorder = context.action === "enviar" && values.backorderKey;
  if (backorder) {
    const parent = await context.tx.inventoryBranchtransfer.findUnique({ where: { id: String(values.backorderKey) } });
    if (!parent || parent.requestId !== id) fail("El pendiente debe conservar la solicitud original.");
  } else if (context.action !== "generarTraslado") fail("Los traslados vinculados se crean mediante la solicitud autorizada.");
  if (!["approved", "attending"].includes(row.state) || context.company?.id !== row.supplierCompanyId) fail("La solicitud no admite nuevas asignaciones.");
  const lines = await context.tx.inventoryTransferrequestline.findMany({ where: { requestId: row.id } });
  for (const line of (values.lineIds as { productId: string; uomId: string; plannedQuantity: string }[])) if (!lines.some(item => item.productId === line.productId && item.uomId === line.uomId)) fail("El producto no pertenece a esta solicitud.");
}
