import "server-only";
import { ModelValidationError, type ActionContext, type ModelContext } from "@/lib/orm";
import { customerConditions } from "@/modules/directory/lib/commercial-terms";
import { sumLines, type LineAmounts } from "@/modules/product/lib/amounts";
import { addDays, today } from "./dates";
import { prepareLine, type LineData } from "./terms";
import { deliversSales } from "./warehouses";

type Values = Readonly<Record<string, unknown>>;
const changed = (a: unknown, b: unknown) => String(a ?? "") !== String(b ?? "");
/** State, dates and reasons belong to the actions; nobody types them. */
const actionFields = ["confirmedAt", "creditReason", "cancelReason", "closeReason"];
/** Written by Facturación through `recordCollections`. */
const collectionDefaults: Readonly<Record<string, unknown>> = { collectionState: "pending", collectedAmount: "0", invoiceBalance: "0", firstDueDate: null };
const openStates = ["submitted", "confirmed", "partial"] as const;
const agreedStates = ["confirmed", "partial", "delivered"];
/** What may still change after the sale is agreed. */
const followUpFields = ["expectedDate", "customerReference", "notes"];

async function checkCustomer(customerId: string, context: Pick<ModelContext, "env">) {
  const customer = await context.env.DirectoryPartner.read(customerId, ["active", "isCustomer"]);
  if (!customer?.active || !customer.isCustomer) throw new ModelValidationError("Revisa el cliente.", { customerId: "Selecciona un contacto activo marcado como cliente." });
}
async function checkWarehouse(values: Values, context: Pick<ModelContext, "env" | "company">) {
  const warehouse = await context.env.InventoryWarehouse.read(String(values.warehouseId), ["companyId", "active"]);
  if (!context.company || values.companyId !== context.company.id || warehouse?.companyId !== context.company.id || !warehouse.active) {
    throw new ModelValidationError("Revisa el almacén.", { warehouseId: "Selecciona un almacén activo de la sucursal." });
  }
  if (!await deliversSales(warehouse.id, context.env)) {
    throw new ModelValidationError("Revisa el almacén.", { warehouseId: "Este almacén no tiene un tipo de operación activo de clase Entrega. Créalo en Inventario → Configuración." });
  }
}

/** Cash never carries days. Copied even if the seller cannot open the customer's conditions. */
async function customerTerms(customerId: string, paymentMode: unknown, context: Pick<ModelContext, "tx">) {
  if (paymentMode !== "credit") return { paymentTerms: "Contado", paymentDays: 0 };
  const { paymentTerms, paymentDays } = await customerConditions(context.tx, customerId);
  return { paymentTerms, paymentDays };
}

/**
 * Credit when the customer has it available; otherwise cash. The quotation is valid as many days as
 * the customer's terms, or only today without them. The seller may change both.
 */
export async function proposedTerms(customerId: string, context: Pick<ModelContext, "tx">) {
  const { paymentDays, suspended, agentId } = await customerConditions(context.tx, customerId);
  const paymentMode = paymentDays > 0 && !suspended ? "credit" : "cash";
  return { paymentMode, ...await customerTerms(customerId, paymentMode, context), validUntil: addDays(today(), paymentDays), salesAgentId: agentId };
}

/** A new customer or payment mode takes a new copy; otherwise the draft keeps what was agreed. */
async function agreedTerms(values: Values, previous: Values | null, context: ModelContext) {
  if (previous && !changed(values.customerId, previous.customerId) && !changed(values.paymentMode, previous.paymentMode)) {
    return { paymentTerms: previous.paymentTerms, paymentDays: previous.paymentDays };
  }
  const terms = await customerTerms(String(values.customerId), values.paymentMode, context);
  if (values.paymentMode === "credit" && terms.paymentDays <= 0) {
    throw new ModelValidationError("El cliente no tiene crédito.", { paymentMode: "Vende de contado, o asígnale términos de pago y límite en el contacto." });
  }
  return terms;
}

/** Who sells is never typed: the agent comes from the customer and the attendant is who created it. */
async function people(values: Values, previous: Values | null, context: ModelContext) {
  if (previous && !changed(values.customerId, previous.customerId)) return { salesAgentId: previous.salesAgentId, attendedById: previous.attendedById };
  const { agentId, paymentDays } = await customerConditions(context.tx, String(values.customerId));
  return {
    salesAgentId: agentId, attendedById: previous ? previous.attendedById : context.actor.id,
    ...(previous || values.validUntil ? {} : { validUntil: addDays(today(), paymentDays) }),
  };
}

export async function prepareOrder(values: Record<string, unknown>, context: ModelContext): Promise<Record<string, unknown>> {
  // The patch of an authorized action was built by the server from the saved document.
  if (context.action) return values;
  const previous = context.previous as Values | null;
  if (!previous) values = { ...values, ...collectionDefaults };
  else if (Object.keys(collectionDefaults).some(field => changed(values[field], previous[field]))) throw new ModelValidationError("Lo cobrado del pedido cambia sólo con sus facturas y cobros.");
  if (changed(values.state, previous?.state ?? "draft") || actionFields.some(field => changed(values[field], previous?.[field]))) {
    throw new ModelValidationError("El estado del pedido cambia sólo con sus acciones.");
  }
  if (previous && previous.state !== "draft") {
    const editable = agreedStates.includes(String(previous.state)) ? followUpFields : [];
    if (Object.keys(values).some(field => field !== "lineIds" && !editable.includes(field) && changed(values[field], previous[field]))) {
      throw new ModelValidationError("El pedido ya no está en Cotización; sus condiciones no se modifican.");
    }
    return values;
  }
  if (!previous || changed(values.customerId, previous.customerId)) await checkCustomer(String(values.customerId), context);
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
  return { ...values, ...sumLines(lineIds as unknown as LineAmounts[]), ...await agreedTerms(values, previous, context), ...await people(values, previous, context), lineIds };
}

/** Checked again before leaving the quotation: the catalogue may have changed meanwhile. */
export async function validateOrder(record: Values, context: ActionContext) {
  const lines = record.lineIds as LineData[];
  if (!lines.length) throw new ModelValidationError("Agrega al menos un producto.", { lineIds: "El pedido no tiene productos." });
  if (record.validUntil && String(record.validUntil) < today()) throw new ModelValidationError("La cotización venció.", { validUntil: "Revisa los precios y actualiza la vigencia." });
  await checkCustomer(String(record.customerId), context);
  await checkWarehouse(record, context);
  const products = new Map((await context.env.ProductProduct.readMany([...new Set(lines.map(line => String(line.productId)))], ["active", "canSell", "uomId"])).map(product => [product.id, product]));
  for (const [index, line] of lines.entries()) {
    const product = products.get(String(line.productId));
    if (!product?.active || !product.canSell || product.uomId !== line.uomId) {
      throw new ModelValidationError("Un producto del pedido ya no se puede vender como estaba capturado.", { [`lineIds.${index}.productId`]: "Está inactivo, no se puede vender o cambió de unidad." });
    }
  }
}

/** Sales in progress keep the meaning of their products. Shared catalogue: the branch is never revealed. */
export async function protectSoldProduct(values: Values, context: ModelContext) {
  const previous = context.previous as Values | null;
  if (!context.id || !previous) return;
  const field = ["uomId", "type"].find(name => changed(values[name], previous[name])) ?? (previous.active && values.active === false ? "active" : null);
  if (!field) return;
  if (await context.tx.salesOrderline.findFirst({ where: { productId: context.id, order: { state: { in: [...openStates] } } }, select: { id: true } })) {
    throw new ModelValidationError("El producto está en pedidos de venta en curso.", { [field]: "Conserva este dato hasta terminar o cancelar esos pedidos. Para dejar de venderlo, desactiva «Se puede vender»." });
  }
}

/** A customer with sales in progress stays active and keeps its profile. The branch is never revealed. */
export async function protectSoldCustomer(values: Values, context: ModelContext) {
  const previous = context.previous as Values | null;
  if (!context.id || !previous) return;
  const field = ["active", "isCustomer"].find(name => previous[name] === true && values[name] === false);
  if (!field) return;
  if (await context.tx.salesOrder.findFirst({ where: { customerId: context.id, state: { in: [...openStates] } }, select: { id: true } })) {
    throw new ModelValidationError("El cliente tiene pedidos de venta en curso.", { [field]: "Termina o cancela esos pedidos antes de cambiar este dato." });
  }
}
