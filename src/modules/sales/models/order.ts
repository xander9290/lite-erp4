import "server-only";
import { action, Fields, Model, ModelValidationError, onchange, type ActionContext, type ActionParams, type ActionRecord, type DisplayRecord, type ModelContext, type ReactionContext } from "@/lib/orm";
import { inventoryFolioPrefix } from "@/modules/inventory/lib/folios";
import { authorizationMessages, needsAuthorization } from "../lib/credit";
import { closePending, deliverOrder } from "../lib/delivering";
import { prepareOrder, proposedTerms, validateOrder } from "../lib/orders";

const operators = ["admin", "auxiliar"];
const reasonParams = { reason: Fields.Text({ label: "Motivo", required: true, maxLength: 500 }) };
const deliveryParams = { items: Fields.Text({ label: "Cantidades por entregar", required: true, maxLength: 12000 }), document: Fields.Text({ label: "Guía o quién recibió", maxLength: 60 }) };

/** One document: a quotation until it is confirmed. It reserves no stock; only its deliveries move it. */
export class Order extends Model {
  sequenceScope(values: Readonly<Record<string, unknown>>, context: Parameters<typeof inventoryFolioPrefix>[1]) { return inventoryFolioPrefix(String(values.warehouseId ?? ""), context); }
  name = Fields.Text({ label: "Folio", sequence: { prefix: "PV-", padding: 6, reset: "none" }, tracking: true });
  state = Fields.Selection([
    { label: "Cotización", value: "draft" }, { label: "Por autorizar", value: "submitted" },
    { label: "Confirmado", value: "confirmed" },
    { label: "Entregado parcial", value: "partial" }, { label: "Entregado", value: "delivered" }, { label: "Cancelado", value: "cancelled" },
  ], { label: "Estado", required: true, default: "draft", tracking: true });
  customerId = Fields.Many2one("DirectoryPartner", { label: "Cliente", required: true, onDelete: "Restrict", tracking: true, candidateDomain: d => d.all(d.eq("isCustomer", true), d.eq("active", true)) });
  companyId = Fields.Many2one("CompanyCompany", { label: "Sucursal", required: true, onDelete: "Restrict", tracking: true, list: false, domain: d => d.eq("id", d.company.id) });
  warehouseId = Fields.Many2one("InventoryWarehouse", { label: "Almacén de salida", required: true, onDelete: "Restrict", tracking: true, domain: d => d.eq("companyId", d.company.id), candidateDomain: d => d.eq("active", true) });
  // Both are written by the server: the customer's agent, and whoever created the quotation.
  salesAgentId = Fields.Many2one("User", { label: "Agente de ventas", onDelete: "Restrict", tracking: true });
  attendedById = Fields.Many2one("User", { label: "Atendido por", onDelete: "Restrict", tracking: true });
  validUntil = Fields.Date({ label: "Vigencia", tracking: true });
  expectedDate = Fields.Date({ label: "Entrega prevista", tracking: true });
  customerReference = Fields.Text({ label: "Referencia del cliente", maxLength: 120, tracking: true });
  paymentMode = Fields.Selection([{ label: "Contado", value: "cash" }, { label: "Crédito", value: "credit" }], { label: "Forma de venta", required: true, default: "cash", tracking: true });
  // Copies of the customer's agreement: a future invoice uses these, not the current ones.
  paymentTerms = Fields.Text({ label: "Términos de pago", maxLength: 120, tracking: true });
  paymentDays = Fields.Integer({ label: "Días de crédito", min: 0, max: 365, tracking: true });
  applyTaxes = Fields.Boolean({ label: "Aplicar impuestos del producto", default: true, tracking: true });
  notes = Fields.Text({ label: "Notas", maxLength: 1000, tracking: true });
  subtotal = Fields.Decimal({ label: "Subtotal", precision: 18, scale: 2, required: true, default: "0", min: "0" });
  taxTotal = Fields.Decimal({ label: "Impuestos", precision: 18, scale: 2, required: true, default: "0", min: "0" });
  withheldTotal = Fields.Decimal({ label: "Retenciones", precision: 18, scale: 2, required: true, default: "0", min: "0" });
  total = Fields.Decimal({ label: "Total · MXN", precision: 18, scale: 2, required: true, default: "0", tracking: true });
  confirmedAt = Fields.DateTime({ label: "Confirmado el", tracking: true });
  // Totals of the order's confirmed invoices, written by Facturación; nobody types them.
  collectionState = Fields.Selection([
    { label: "Por cobrar", value: "pending" }, { label: "Cobro parcial", value: "partial" }, { label: "Cobrado", value: "paid" },
  ], { label: "Cobro", required: true, default: "pending", list: false });
  collectedAmount = Fields.Decimal({ label: "Cobrado · MXN", precision: 18, scale: 2, required: true, default: "0", min: "0", list: false });
  invoiceBalance = Fields.Decimal({ label: "Facturado por cobrar", precision: 18, scale: 2, required: true, default: "0", min: "0", list: false });
  firstDueDate = Fields.Date({ label: "Vence primero", list: false });
  creditReason = Fields.Text({ label: "Motivo de la autorización", maxLength: 500, tracking: true, list: false });
  cancelReason = Fields.Text({ label: "Motivo de cancelación", maxLength: 500, tracking: true, list: false });
  closeReason = Fields.Text({ label: "Motivo del cierre", maxLength: 500, tracking: true, list: false });
  lineIds = Fields.One2many("SalesOrderline", { inverse: "orderId", label: "Productos", maxRows: 50 });
  deliveryIds = Fields.One2many("SalesDelivery", { inverse: "orderId", label: "Entregas", readonly: true });

  displayName(record: DisplayRecord<Order, "name">): string { return record.name; }

  @onchange({ fields: ["warehouseId"], writes: ["companyId"] })
  async selectWarehouse(values: Readonly<Record<string, unknown>>, context: ReactionContext) {
    const warehouse = values.warehouseId ? await context.env.InventoryWarehouse.read(String(values.warehouseId), ["companyId"]) : null;
    return warehouse ? { companyId: warehouse.companyId } : {};
  }

  @onchange({ fields: ["customerId"], writes: ["paymentMode", "paymentTerms", "paymentDays", "validUntil", "salesAgentId"] })
  async selectCustomer(values: Readonly<Record<string, unknown>>, context: ReactionContext) {
    return values.customerId ? proposedTerms(String(values.customerId), context) : { paymentMode: "cash", paymentTerms: null, paymentDays: null, validUntil: null, salesAgentId: null };
  }

  beforeSave(values: Record<string, unknown>, context: ModelContext) { return prepareOrder(values, context); }
  beforeRemove(): never { throw new ModelValidationError("Conserva la trazabilidad: cancela el pedido."); }

  @action({ label: "Confirmar pedido", groups: operators })
  async confirmar(record: ActionRecord<Order>, context: ActionContext) {
    if (!["draft", "submitted"].includes(record.state)) throw new ModelValidationError("El pedido ya fue confirmado o cancelado.");
    await validateOrder(record, context);
    const reason = await needsAuthorization(record, context);
    if (reason) {
      throw new ModelValidationError(authorizationMessages[reason], { paymentMode: "Vende de contado o solicita la autorización de un Administrador." });
    }
    return { state: "confirmed", confirmedAt: new Date().toISOString() };
  }

  @action({ label: "Solicitar autorización", groups: operators })
  async solicitar(record: ActionRecord<Order>, context: ActionContext) {
    if (record.state !== "draft") throw new ModelValidationError("Sólo se solicita autorización desde Cotización.");
    await validateOrder(record, context);
    if (!await needsAuthorization(record, context)) throw new ModelValidationError("El pedido no necesita autorización: confírmalo.");
    return { state: "submitted" };
  }

  @action({ label: "Autorizar crédito", groups: ["admin"], params: reasonParams })
  async autorizarCredito(record: ActionRecord<Order>, params: ActionParams<typeof reasonParams>, context: ActionContext) {
    if (!["draft", "submitted"].includes(record.state)) throw new ModelValidationError("El pedido ya fue confirmado o cancelado.");
    await validateOrder(record, context);
    if (!await needsAuthorization(record, context)) throw new ModelValidationError("El pedido no necesita autorización: confírmalo.");
    return { state: "confirmed", confirmedAt: new Date().toISOString(), creditReason: params.reason };
  }

  @action({ label: "Volver a cotización", groups: operators })
  volverACotizacion(record: ActionRecord<Order>) {
    if (record.state !== "submitted") throw new ModelValidationError("Sólo un pedido por autorizar vuelve a Cotización.");
    return { state: "draft" };
  }

  @action({ label: "Cancelar", groups: operators, params: reasonParams })
  cancelar(record: ActionRecord<Order>, params: ActionParams<typeof reasonParams>) {
    if (!["draft", "submitted"].includes(record.state)) throw new ModelValidationError("Un pedido confirmado sólo lo cancela un Administrador.");
    return { state: "cancelled", cancelReason: params.reason };
  }

  @action({ label: "Cancelar pedido confirmado", groups: ["admin"], params: reasonParams })
  cancelarConfirmado(record: ActionRecord<Order>, params: ActionParams<typeof reasonParams>) {
    if (record.state !== "confirmed") throw new ModelValidationError("Sólo se cancela un pedido confirmado sin entregas.");
    return { state: "cancelled", cancelReason: params.reason };
  }

  @action({ label: "Entregar", groups: operators, params: deliveryParams })
  entregar(record: ActionRecord<Order>, params: ActionParams<typeof deliveryParams>, context: ActionContext) { return deliverOrder(record, params, context); }

  @action({ label: "Cerrar pendientes", groups: ["admin"], params: reasonParams })
  cerrarPendientes(record: ActionRecord<Order>, params: ActionParams<typeof reasonParams>) { return closePending(record, params.reason); }
}
