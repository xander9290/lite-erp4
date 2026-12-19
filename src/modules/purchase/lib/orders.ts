import "server-only";
import { ModelValidationError, type ActionContext, type ModelContext } from "@/lib/orm";
import { sumLines, type LineAmounts } from "./amounts";
import { prepareLine, type LineData } from "./terms";

type Values = Readonly<Record<string, unknown>>;
const changed = (a: unknown, b: unknown) => String(a ?? "") !== String(b ?? "");
/** State, dates and reasons belong to the actions; nobody types them. */
const actionFields = ["state", "confirmedAt", "cancelReason"];
const agreedFields = ["companyId", "supplierId", "warehouseId", "applyTaxes", "paymentTermId", "paymentTerms", "paymentDays"];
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

/** Copied while in draft. Text captured before the catalogue existed is kept until a term is chosen. */
async function agreedTerms(values: Values, previous: Values | null, context: ModelContext) {
  if (!values.paymentTermId) return previous && !previous.paymentTermId ? { paymentTerms: previous.paymentTerms, paymentDays: previous.paymentDays } : { paymentTerms: null, paymentDays: null };
  const term = await context.env.DirectoryPaymentterm.read(String(values.paymentTermId), ["name", "days", "active"]);
  if (!term || (!term.active && changed(values.paymentTermId, previous?.paymentTermId))) throw new ModelValidationError("Revisa las condiciones de pago.", { paymentTermId: "Selecciona una condición de pago activa." });
  return { paymentTerms: term.name, paymentDays: term.days };
}

export async function prepareOrder(values: Record<string, unknown>, context: ModelContext): Promise<Record<string, unknown>> {
  // The patch of an authorized action was built by the server from the saved document.
  if (context.action) return values;
  const previous = context.previous as Values | null;
  if (changed(values.state, previous?.state ?? "draft") || ["confirmedAt", "cancelReason"].some(field => changed(values[field], previous?.[field]))) {
    throw new ModelValidationError("El estado de la orden cambia sólo con sus acciones.");
  }
  if (previous && previous.state !== "draft") {
    const locked = previous.state === "confirmed" ? agreedFields : [...agreedFields, ...followUpFields];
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
  return { ...values, ...await agreedTerms(values, previous, context), ...sumLines(lineIds as unknown as LineAmounts[]), lineIds };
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
  if (await context.tx.purchaseOrderline.findFirst({ where: { productId: context.id, order: { state: { in: ["submitted", "confirmed"] } } }, select: { id: true } })) {
    throw new ModelValidationError("El producto está en órdenes de compra en curso.", { [field]: "Conserva este dato hasta terminar o cancelar esas órdenes. Para dejar de comprarlo, desactiva «Se puede comprar»." });
  }
}
