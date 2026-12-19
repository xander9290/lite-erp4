import "server-only";
import { action, Fields, Model, ModelValidationError, onchange, type ActionContext, type ActionParams, type ActionRecord, type DisplayRecord, type ModelContext, type ReactionContext } from "@/lib/orm";
import { inventoryFolioPrefix } from "@/modules/inventory/lib/folios";
import { prepareOrder, validateOrder } from "../lib/orders";

const operators = ["admin", "auxiliar"];
const reasonParams = { reason: Fields.Text({ label: "Motivo", required: true, maxLength: 500 }) };

/** What was agreed with the supplier. Stock and cost change only when Inventory receives. */
export class Order extends Model {
  sequenceScope(values: Readonly<Record<string, unknown>>, context: Parameters<typeof inventoryFolioPrefix>[1]) { return inventoryFolioPrefix(String(values.warehouseId ?? ""), context); }
  name = Fields.Text({ label: "Folio", sequence: { prefix: "OC-", padding: 6, reset: "none" }, tracking: true });
  state = Fields.Selection([
    { label: "Borrador", value: "draft" }, { label: "Por autorizar", value: "submitted" },
    { label: "Confirmada", value: "confirmed" }, { label: "Cancelada", value: "cancelled" },
  ], { label: "Estado", required: true, default: "draft", tracking: true });
  supplierId = Fields.Many2one("DirectoryPartner", { label: "Proveedor", required: true, onDelete: "Restrict", tracking: true, candidateDomain: d => d.all(d.eq("isSupplier", true), d.eq("active", true)) });
  companyId = Fields.Many2one("CompanyCompany", { label: "Sucursal", required: true, onDelete: "Restrict", tracking: true, list: false, domain: d => d.eq("id", d.company.id) });
  warehouseId = Fields.Many2one("InventoryWarehouse", { label: "Almacén", required: true, onDelete: "Restrict", tracking: true, domain: d => d.eq("companyId", d.company.id), candidateDomain: d => d.eq("active", true) });
  expectedDate = Fields.Date({ label: "Fecha esperada", tracking: true });
  supplierReference = Fields.Text({ label: "Referencia del proveedor", maxLength: 120, tracking: true });
  paymentTermId = Fields.Many2one("DirectoryPaymentterm", { label: "Condiciones de pago", onDelete: "Restrict", list: false, candidateDomain: d => d.eq("active", true) });
  // Copies of the chosen term: what was agreed, and the days a supplier invoice will need.
  paymentTerms = Fields.Text({ label: "Condiciones acordadas", maxLength: 120, tracking: true });
  paymentDays = Fields.Integer({ label: "Días de crédito", min: 0, max: 365, tracking: true });
  applyTaxes = Fields.Boolean({ label: "Aplicar impuestos del producto", default: true, tracking: true });
  notes = Fields.Text({ label: "Notas", maxLength: 1000, tracking: true });
  subtotal = Fields.Decimal({ label: "Subtotal", precision: 18, scale: 2, required: true, default: "0", min: "0" });
  taxTotal = Fields.Decimal({ label: "Impuestos", precision: 18, scale: 2, required: true, default: "0", min: "0" });
  withheldTotal = Fields.Decimal({ label: "Retenciones", precision: 18, scale: 2, required: true, default: "0", min: "0" });
  total = Fields.Decimal({ label: "Total · MXN", precision: 18, scale: 2, required: true, default: "0", tracking: true });
  confirmedAt = Fields.DateTime({ label: "Confirmada el", tracking: true });
  cancelReason = Fields.Text({ label: "Motivo de cancelación", maxLength: 500, tracking: true });
  lineIds = Fields.One2many("PurchaseOrderline", { inverse: "orderId", label: "Productos", maxRows: 50 });

  displayName(record: DisplayRecord<Order, "name">): string { return record.name; }

  @onchange({ fields: ["warehouseId"], writes: ["companyId"] })
  async selectWarehouse(values: Readonly<Record<string, unknown>>, context: ReactionContext) {
    const warehouse = values.warehouseId ? await context.env.InventoryWarehouse.read(String(values.warehouseId), ["companyId"]) : null;
    return warehouse ? { companyId: warehouse.companyId } : {};
  }

  @onchange({ fields: ["supplierId"], writes: ["paymentTermId"] })
  async selectSupplier(values: Readonly<Record<string, unknown>>, context: ReactionContext) {
    const supplier = values.supplierId ? await context.env.DirectoryPartner.read(String(values.supplierId), ["supplierPaymentTermId"]) : null;
    const term = supplier?.supplierPaymentTermId ? await context.env.DirectoryPaymentterm.read(supplier.supplierPaymentTermId, ["active"]) : null;
    return { paymentTermId: term?.active ? term.id : null };
  }

  beforeSave(values: Record<string, unknown>, context: ModelContext) { return prepareOrder(values, context); }
  beforeRemove(): never { throw new ModelValidationError("Conserva la trazabilidad: cancela la orden."); }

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
    return { state: "confirmed", confirmedAt: new Date().toISOString() };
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
    if (record.state !== "confirmed") throw new ModelValidationError("La orden no está confirmada.");
    return { state: "cancelled", cancelReason: params.reason };
  }
}
