import "server-only";
import { Fields, Model, ModelValidationError, type ModelContext } from "@/lib/orm";
import type { RemoveContext } from "@/lib/orm/context";
import { exceedsOrder } from "../lib/pending";
import { prepareLine } from "../lib/terms";

const captured = ["productId", "packagingId", "uomId", "quantity", "unitPrice", "discount"];

/** Quantity and price are per packaging, or per unit without one. Derived values are copies, not live links. */
export class OrderLine extends Model {
  orderId = Fields.Many2one("PurchaseOrder", { label: "Orden", required: true, onDelete: "Restrict", domain: d => d.eq("companyId", d.company.id) });
  productId = Fields.Many2one("ProductProduct", { label: "Producto", required: true, onDelete: "Restrict", candidateDomain: d => d.all(d.eq("active", true), d.eq("canPurchase", true)) });
  packagingId = Fields.Many2one("ProductPackaging", { label: "Empaque", onDelete: "Restrict", domain: d => d.eq("productId", d.draft("productId")), candidateDomain: d => d.eq("active", true) });
  packagingName = Fields.Text({ label: "Nombre del empaque", maxLength: 60, list: false });
  packagingQuantity = Fields.Decimal({ label: "Unidades por empaque", precision: 24, scale: 6, required: true, default: "1", min: "0.000001", list: false });
  uomId = Fields.Many2one("ProductUom", { label: "UdM", required: true, onDelete: "Restrict" });
  quantity = Fields.Decimal({ label: "Cantidad", precision: 24, scale: 6, required: true, default: "1", min: "0.000001", tracking: true });
  baseQuantity = Fields.Decimal({ label: "Total en UdM", precision: 24, scale: 6, required: true, default: "0", min: "0" });
  unitPrice = Fields.Decimal({ label: "Precio sin impuestos", precision: 24, scale: 6, required: true, min: "0", tracking: true });
  discount = Fields.Decimal({ label: "Desc. %", precision: 5, scale: 2, required: true, default: "0", min: "0", max: "100", tracking: true });
  taxDetail = Fields.Text({ label: "Impuestos", maxLength: 2000, list: false });
  subtotal = Fields.Decimal({ label: "Importe", precision: 18, scale: 2, required: true, default: "0", min: "0" });
  taxAmount = Fields.Decimal({ label: "Impuestos de la línea", precision: 18, scale: 2, required: true, default: "0", min: "0", list: false });
  withheldAmount = Fields.Decimal({ label: "Retenciones de la línea", precision: 18, scale: 2, required: true, default: "0", min: "0", list: false });
  total = Fields.Decimal({ label: "Total de la línea", precision: 18, scale: 2, required: true, default: "0", list: false });
  unitCost = Fields.Decimal({ label: "Costo por UdM", precision: 24, scale: 6, required: true, default: "0", min: "0", list: false });
  // Both in UdM. Only the order's actions move them; what is left is the single pending balance.
  receivedQuantity = Fields.Decimal({ label: "Recibido", precision: 24, scale: 6, required: true, default: "0", min: "0", tracking: true });
  closedQuantity = Fields.Decimal({ label: "Cerrado sin recibir", precision: 24, scale: 6, required: true, default: "0", min: "0", tracking: true, list: false });

  async beforeSave(values: Record<string, unknown>, context: ModelContext) {
    const owner = await context.env.PurchaseOrder.read(String(values.orderId), ["state", "applyTaxes"]);
    if (!owner) throw new ModelValidationError("La orden no está disponible en la sucursal activa.");
    // Order actions freeze the lines exactly as they were saved and shown.
    if (context.action || owner.state !== "draft") {
      if (!context.previous || captured.some(field => String(values[field] ?? "") !== String(context.previous?.[field] ?? ""))) throw new ModelValidationError("La orden ya no está en Borrador; sus productos no se modifican.");
      const next: Record<string, unknown> = { ...values, ...Object.fromEntries(derived.map(field => [field, context.previous?.[field]])) };
      const progress = context.action ? progressFields[context.action] : undefined;
      if (progress) next[progress] = values[progress];
      if (exceedsOrder(next)) throw new ModelValidationError("No se puede recibir más de lo pedido.");
      return next;
    }
    return prepareLine(values, owner.applyTaxes === true, context.previous, context);
  }

  async beforeRemove(record: Readonly<Record<string, unknown>>, context: RemoveContext) {
    const owner = await context.env.PurchaseOrder.read(String(record.orderId), ["state"]);
    if (owner?.state !== "draft") throw new ModelValidationError("Sólo se quitan productos de una orden en Borrador.");
  }
}

const derived = ["packagingName", "packagingQuantity", "baseQuantity", "taxDetail", "subtotal", "taxAmount", "withheldAmount", "total", "unitCost", "receivedQuantity", "closedQuantity"];
const progressFields: Readonly<Record<string, "receivedQuantity" | "closedQuantity">> = { recibir: "receivedQuantity", cerrarFaltantes: "closedQuantity" };
