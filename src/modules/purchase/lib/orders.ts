import "server-only";
import { ModelValidationError, type ActionContext, type ModelContext } from "@/lib/orm";
import { supplierConditions } from "@/modules/directory/lib/commercial-terms";
import { sumLines, type LineAmounts } from "./amounts";
import { paymentPlan, type PaymentOption } from "./payments";
import { prepareLine, type LineData } from "./terms";

type Values = Readonly<Record<string, unknown>>;
const changed = (a: unknown, b: unknown) => String(a ?? "") !== String(b ?? "");
/** State, dates and reasons belong to the actions; nobody types them. */
const actionFields = ["confirmedAt", "cancelReason", "closeReason"];
/** Agreed with the supplier; a partly received order is still waiting for goods. */
const agreedStates = ["confirmed", "partial", "received"];
const openStates = ["submitted", "confirmed", "partial"] as const;
const agreedFields = ["companyId", "supplierId", "warehouseId", "applyTaxes", "paymentTerms", "paymentDays", "minimumOrder"];
/** Follow-up data that the supplier may change after the order is confirmed. */
const followUpFields = ["expectedDate", "supplierReference", "notes"];

async function checkSupplier(supplierId: string, context: Pick<ModelContext, "env">) {
  const supplier = await context.env.DirectoryPartner.read(supplierId, ["active", "isSupplier"]);
  if (!supplier?.active || !supplier.isSupplier) throw new ModelValidationError("Revisa el proveedor.", { supplierId: "Selecciona un contacto activo marcado como proveedor." });
}
async function checkWarehouse(values: Values, context: Pick<ModelContext, "env" | "company">) {
  const warehouse = await context.env.InventoryWarehouse.read(String(values.warehouseId), ["companyId", "active"]);
  if (!context.company || values.companyId !== context.company.id || warehouse?.companyId !== context.company.id || !warehouse.active) {
    throw new ModelValidationError("Revisa el almacén.", { warehouseId: "Selecciona un almacén activo de la sucursal." });
  }
}

const termFields = ["paymentTerms", "paymentDays", "minimumOrder"] as const;

/** Copied for the order even if the buyer cannot open the supplier's conditions in Directory. */
export async function supplierTerms(supplierId: string, context: Pick<ModelContext, "tx">) {
  const { paymentTerms, paymentDays, minimumOrder, leadDays, payments } = await supplierConditions(context.tx, supplierId);
  return { leadDays, payments, copy: { paymentTerms, paymentDays, minimumOrder } };
}

/** New supplier, new copy. Otherwise a draft keeps its terms until someone updates them expressly. */
async function agreedTerms(values: Values, total: string, previous: Values | null, context: ModelContext) {
  if (previous && !changed(values.supplierId, previous.supplierId)) {
    const copy = Object.fromEntries(termFields.map(field => [field, previous[field]]));
    // Identities included: whatever the browser sent for these lines is ignored.
    return { ...copy, paymentIds: paymentPlan(previous.paymentIds as PaymentOption[], total, null) };
  }
  const { copy, payments } = await supplierTerms(String(values.supplierId), context);
  return { ...copy, paymentIds: paymentPlan(payments, total, null) };
}

export async function prepareOrder(values: Record<string, unknown>, context: ModelContext): Promise<Record<string, unknown>> {
  // The patch of an authorized action was built by the server from the saved document.
  if (context.action) return values;
  const previous = context.previous as Values | null;
  if (changed(values.state, previous?.state ?? "draft") || actionFields.some(field => changed(values[field], previous?.[field]))) {
    throw new ModelValidationError("El estado de la orden cambia sólo con sus acciones.");
  }
  if (previous && previous.state !== "draft") {
    const locked = agreedStates.includes(String(previous.state)) ? agreedFields : [...agreedFields, ...followUpFields];
    if (locked.some(field => changed(values[field], previous[field]))) throw new ModelValidationError("La orden ya no está en Borrador; sus condiciones no se modifican.");
    return values;
  }
  if (!previous || changed(values.supplierId, previous.supplierId)) await checkSupplier(String(values.supplierId), context);
  if (!previous || changed(values.warehouseId, previous.warehouseId) || changed(values.companyId, previous.companyId)) await checkWarehouse(values, context);
  const before = new Map(((previous?.lineIds ?? []) as LineData[]).map(line => [line.id, line]));
  const lineIds: Record<string, unknown>[] = [];
  for (const [index, line] of (values.lineIds as LineData[]).entries()) {
    try { lineIds.push(await prepareLine(line, values.applyTaxes === true, line.id ? before.get(line.id) : null, context)); }
    catch (error) {
      if (!(error instanceof ModelValidationError)) throw error;
      throw new ModelValidationError(error.message, Object.fromEntries(Object.entries(error.fieldErrors ?? {}).map(([field, message]) => [`lineIds.${index}.${field}`, message])));
    }
  }
  const totals = sumLines(lineIds as unknown as LineAmounts[]);
  return { ...values, ...totals, ...await agreedTerms(values, totals.total, previous, context), lineIds };
}

/** Checked again on submit and on confirm: the catalogue may have changed since the draft. */
export async function validateOrder(record: Values, context: ActionContext) {
  const lines = record.lineIds as LineData[];
  if (!lines.length) throw new ModelValidationError("Agrega al menos un producto.", { lineIds: "La orden no tiene productos." });
  if (!record.expectedDate) throw new ModelValidationError("Completa la orden.", { expectedDate: "Indica cuándo esperas recibirla." });
  await checkSupplier(String(record.supplierId), context);
  await checkWarehouse(record, context);
  const products = new Map((await context.env.ProductProduct.readMany([...new Set(lines.map(line => String(line.productId)))], ["active", "canPurchase", "uomId"])).map(product => [product.id, product]));
  for (const [index, line] of lines.entries()) {
    const product = products.get(String(line.productId));
    if (!product?.active || !product.canPurchase || product.uomId !== line.uomId) {
      throw new ModelValidationError("Un producto de la orden ya no se puede comprar como estaba capturado.", { [`lineIds.${index}.productId`]: "Está inactivo, no se puede comprar o cambió de unidad." });
    }
  }
}

/** Orders in progress keep the meaning of their products. Shared catalogue: the branch is never revealed. */
export async function protectOrderedProduct(values: Values, context: ModelContext) {
  const previous = context.previous as Values | null;
  if (!context.id || !previous) return;
  const field = ["uomId", "type"].find(name => changed(values[name], previous[name])) ?? (previous.active && values.active === false ? "active" : null);
  if (!field) return;
  if (await context.tx.purchaseOrderline.findFirst({ where: { productId: context.id, order: { state: { in: [...openStates] } } }, select: { id: true } })) {
    throw new ModelValidationError("El producto está en órdenes de compra en curso.", { [field]: "Conserva este dato hasta terminar o cancelar esas órdenes. Para dejar de comprarlo, desactiva «Se puede comprar»." });
  }
}

/** A supplier with orders in progress stays active and keeps its profile. The branch is never revealed. */
export async function protectOrderedSupplier(values: Values, context: ModelContext) {
  const previous = context.previous as Values | null;
  if (!context.id || !previous) return;
  const field = ["active", "isSupplier"].find(name => previous[name] === true && values[name] === false);
  if (!field) return;
  if (await context.tx.purchaseOrder.findFirst({ where: { supplierId: context.id, state: { in: [...openStates] } }, select: { id: true } })) {
    throw new ModelValidationError("El proveedor tiene órdenes de compra en curso.", { [field]: "Termina o cancela esas órdenes antes de cambiar este dato." });
  }
}
