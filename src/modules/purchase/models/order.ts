import "server-only";
import { action, Fields, Model, ModelValidationError, onchange, type ActionContext, type ActionParams, type ActionRecord, type DisplayRecord, type ModelContext, type ReactionContext } from "@/lib/orm";
import { inventoryFolioPrefix } from "@/modules/inventory/lib/folios";
import { addDays, paymentPlan, today, type PaymentOption } from "../lib/payments";
import { closeShortages, receiveOrder } from "../lib/receiving";
import { prepareOrder, supplierTerms, validateOrder } from "../lib/orders";

const operators = ["admin", "auxiliar"];
const reasonParams = { reason: Fields.Text({ label: "Motivo", required: true, maxLength: 500 }) };
const arrivalParams = { items: Fields.Text({ label: "Cantidades recibidas", required: true, maxLength: 12000 }), document: Fields.Text({ label: "Remisión o factura", maxLength: 60 }) };

/** What was agreed with the supplier. Stock and cost change only when Inventory receives. */
export class Order extends Model {
  sequenceScope(values: Readonly<Record<string, unknown>>, context: Parameters<typeof inventoryFolioPrefix>[1]) { return inventoryFolioPrefix(String(values.warehouseId ?? ""), context); }
  name = Fields.Text({ label: "Folio", sequence: { prefix: "OC-", padding: 6, reset: "none" }, tracking: true });
  state = Fields.Selection([
    { label: "Borrador", value: "draft" }, { label: "Por autorizar", value: "submitted" },
    { label: "Confirmada", value: "confirmed" },
    { label: "Recibida parcial", value: "partial" }, { label: "Recibida", value: "received" }, { label: "Cancelada", value: "cancelled" },
  ], { label: "Estado", required: true, default: "draft", tracking: true });
  supplierId = Fields.Many2one("DirectoryPartner", { label: "Proveedor", required: true, onDelete: "Restrict", tracking: true, candidateDomain: d => d.all(d.eq("isSupplier", true), d.eq("active", true)) });
  companyId = Fields.Many2one("CompanyCompany", { label: "Sucursal", required: true, onDelete: "Restrict", tracking: true, list: false, domain: d => d.eq("id", d.company.id) });
  warehouseId = Fields.Many2one("InventoryWarehouse", { label: "Almacén", required: true, onDelete: "Restrict", tracking: true, domain: d => d.eq("companyId", d.company.id), candidateDomain: d => d.eq("active", true) });
  expectedDate = Fields.Date({ label: "Fecha esperada", tracking: true });
  supplierReference = Fields.Text({ label: "Referencia del proveedor", maxLength: 120, tracking: true });
  // Sin uso desde las condiciones comerciales; se conserva hasta retirar su columna.
  paymentTermId = Fields.Many2one("DirectoryPaymentterm", { label: "Condición de pago (sin uso)", onDelete: "Restrict", invisible: true, list: false });
  // Copies of the conditions captured in the supplier: a future invoice uses these, not the current ones.
  paymentTerms = Fields.Text({ label: "Términos de pago", maxLength: 120, tracking: true });
  paymentDays = Fields.Integer({ label: "Días de crédito", min: 0, max: 365, tracking: true });
  // Sin uso: lo sustituyen las líneas de paymentIds. Se conservan hasta retirar sus columnas.
  earlyDiscount = Fields.Decimal({ label: "Pronto pago % (sin uso)", invisible: true, precision: 5, scale: 2, required: true, default: "0", min: "0", max: "100", list: false });
  earlyDays = Fields.Integer({ label: "Días para pronto pago (sin uso)", invisible: true, required: true, default: 0, min: 0, max: 365, list: false });
  minimumOrder = Fields.Decimal({ label: "Pedido mínimo · MXN", precision: 18, scale: 2, required: true, default: "0", min: "0", list: false });
  applyTaxes = Fields.Boolean({ label: "Aplicar impuestos del producto", default: true, tracking: true });
  notes = Fields.Text({ label: "Notas", maxLength: 1000, tracking: true });
  subtotal = Fields.Decimal({ label: "Subtotal", precision: 18, scale: 2, required: true, default: "0", min: "0" });
  taxTotal = Fields.Decimal({ label: "Impuestos", precision: 18, scale: 2, required: true, default: "0", min: "0" });
  withheldTotal = Fields.Decimal({ label: "Retenciones", precision: 18, scale: 2, required: true, default: "0", min: "0" });
  total = Fields.Decimal({ label: "Total · MXN", precision: 18, scale: 2, required: true, default: "0", tracking: true });
  confirmedAt = Fields.DateTime({ label: "Confirmada el", tracking: true });
  cancelReason = Fields.Text({ label: "Motivo de cancelación", maxLength: 500, tracking: true });
  closeReason = Fields.Text({ label: "Motivo del cierre", maxLength: 500, tracking: true, list: false });
  lineIds = Fields.One2many("PurchaseOrderline", { inverse: "orderId", label: "Productos", maxRows: 50 });
  paymentIds = Fields.One2many("PurchaseOrderterm", { inverse: "orderId", label: "Condiciones de pago", maxRows: 20 });
  receiptIds = Fields.One2many("PurchaseReceipt", { inverse: "orderId", label: "Recepciones", readonly: true });

  displayName(record: DisplayRecord<Order, "name">): string { return record.name; }

  @onchange({ fields: ["warehouseId"], writes: ["companyId"] })
  async selectWarehouse(values: Readonly<Record<string, unknown>>, context: ReactionContext) {
    const warehouse = values.warehouseId ? await context.env.InventoryWarehouse.read(String(values.warehouseId), ["companyId"]) : null;
    return warehouse ? { companyId: warehouse.companyId } : {};
  }

  @onchange({ fields: ["supplierId"], reads: ["supplierId", "expectedDate"], writes: ["paymentTerms", "paymentDays", "minimumOrder", "expectedDate"] })
  async selectSupplier(values: Readonly<Record<string, unknown>>, context: ReactionContext) {
    if (!values.supplierId) return { paymentTerms: null, paymentDays: null, minimumOrder: "0" };
    const { leadDays, copy } = await supplierTerms(String(values.supplierId), context);
    // A date already captured is the user's.
    return leadDays === null || values.expectedDate ? copy : { ...copy, expectedDate: addDays(today(), leadDays) };
  }

  beforeSave(values: Record<string, unknown>, context: ModelContext) { return prepareOrder(values, context); }
  beforeRemove(): never { throw new ModelValidationError("Conserva la trazabilidad: cancela la orden."); }

  @action({ label: "Actualizar condiciones", groups: operators })
  async actualizarCondiciones(record: ActionRecord<Order>, context: ActionContext) {
    if (record.state !== "draft") throw new ModelValidationError("Las condiciones sólo se actualizan en Borrador.");
    const { copy, payments } = await supplierTerms(record.supplierId, context);
    return { ...copy, paymentIds: paymentPlan(payments, record.total, null) };
  }

  @action({ label: "Solicitar autorización", groups: operators })
  async solicitar(record: ActionRecord<Order>, context: ActionContext) {
    if (record.state !== "draft") throw new ModelValidationError("Sólo se solicita autorización desde Borrador.");
    await validateOrder(record, context);
    return { state: "submitted" };
  }

  @action({ label: "Confirmar", groups: ["admin"] })
  async confirmar(record: ActionRecord<Order>, context: ActionContext) {
    if (!["draft", "submitted"].includes(record.state)) throw new ModelValidationError("La orden ya fue confirmada o cancelada.");
    await validateOrder(record, context);
    // Estimated from today; the supplier invoice will recalculate with its own date.
    const paymentIds = paymentPlan(record.paymentIds as unknown as PaymentOption[], record.total, today());
    return { state: "confirmed", confirmedAt: new Date().toISOString(), paymentIds };
  }

  @action({ label: "Volver a Borrador", groups: operators })
  volverABorrador(record: ActionRecord<Order>) {
    if (record.state !== "submitted") throw new ModelValidationError("Sólo una orden por autorizar vuelve a Borrador.");
    return { state: "draft" };
  }

  @action({ label: "Cancelar", groups: operators, params: reasonParams })
  cancelar(record: ActionRecord<Order>, params: ActionParams<typeof reasonParams>) {
    if (!["draft", "submitted"].includes(record.state)) throw new ModelValidationError("Una orden confirmada sólo la cancela un Administrador.");
    return { state: "cancelled", cancelReason: params.reason };
  }

  @action({ label: "Cancelar orden confirmada", groups: ["admin"], params: reasonParams })
  cancelarConfirmada(record: ActionRecord<Order>, params: ActionParams<typeof reasonParams>) {
    if (record.state !== "confirmed") throw new ModelValidationError("Sólo se cancela una orden confirmada sin recepciones.");
    return { state: "cancelled", cancelReason: params.reason };
  }

  @action({ label: "Recibir", groups: operators, params: arrivalParams })
  recibir(record: ActionRecord<Order>, params: ActionParams<typeof arrivalParams>, context: ActionContext) { return receiveOrder(record, params, context); }

  @action({ label: "Cerrar faltantes", groups: ["admin"], params: reasonParams })
  cerrarFaltantes(record: ActionRecord<Order>, params: ActionParams<typeof reasonParams>) { return closeShortages(record, params.reason); }
}
