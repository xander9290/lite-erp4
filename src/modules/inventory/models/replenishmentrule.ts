import "server-only";
import { depends, onchange, Fields, Model, ModelValidationError, type ModelContext, type ReactionContext } from "@/lib/orm";
import { replenishmentAmounts } from "../lib/replenishment-values";
import { replenishmentSnapshot } from "../lib/replenishment";
import { AccessError } from "@/lib/auth/policy";
import type { ReplenishmentSource, ReplenishmentSourceContext } from "../lib/replenishment-sources";

export class ReplenishmentRule extends Model {
  readonly uniqueTogether = [["warehouseId", "productId"]] as const;
  companyId = Fields.Many2one("CompanyCompany", { label: "Sucursal", required: true, onDelete: "Restrict", domain: d => d.eq("id", d.company.id) });
  warehouseId = Fields.Many2one("InventoryWarehouse", { label: "Almacén", required: true, onDelete: "Restrict", domain: d => d.eq("companyId", d.company.id), candidateDomain: d => d.eq("active", true), tracking: true });
  productId = Fields.Many2one("ProductProduct", { label: "Producto", required: true, onDelete: "Restrict", candidateDomain: d => d.all(d.eq("type", "goods"), d.eq("active", true)), tracking: true });
  minimumQuantity = Fields.Decimal({ label: "Mínimo", precision: 24, scale: 6, min: "0", default: "0", required: true, tracking: true });
  maximumQuantity = Fields.Decimal({ label: "Máximo", precision: 24, scale: 6, min: "0", required: true, tracking: true });
  supplyMethod = Fields.Selection([{ value: "purchase", label: "Compra" }, { value: "transfer", label: "Traslado" }], { label: "Abastecimiento", required: true, default: "purchase", tracking: true });
  sourceWarehouseId = Fields.Many2one("InventoryWarehouse", { label: "Almacén abastecedor", onDelete: "Restrict", domain: d => d.eq("companyId", d.company.id), candidateDomain: d => d.eq("active", true), tracking: true });
  active = Fields.Boolean({ label: "Activo", default: true, tracking: true });
  unitName = Fields.Text({ label: "UdM", compute: "suggestion" });
  availableQuantity = Fields.Text({ label: "Disponible", compute: "suggestion" });
  receivingQuantity = Fields.Text({ label: "En recepción", compute: "suggestion" });
  incomingQuantity = Fields.Text({ label: "En camino", compute: "suggestion" });
  consideredQuantity = Fields.Text({ label: "Cantidad considerada", compute: "suggestion" });
  suggestedQuantity = Fields.Text({ label: "Reposición sugerida", compute: "suggestion" });
  suggestionStatus = Fields.Text({ label: "Situación", compute: "suggestion" });
  displayName(record: Readonly<Record<string, unknown>>) { return record.id ? "Regla de reabastecimiento" : "Nueva regla de reabastecimiento"; }

  @onchange({ fields: ["supplyMethod"], writes: ["sourceWarehouseId"] })
  supplyChanged(values: Readonly<Record<string, unknown>>) { return values.supplyMethod === "purchase" ? { sourceWarehouseId: null } : {}; }

  async beforeSave(values: Record<string, unknown>, context: ModelContext) {
    const warehouse = await context.env.InventoryWarehouse.read(String(values.warehouseId), ["companyId", "active"]);
    const product = await context.env.ProductProduct.read(String(values.productId), ["type", "active", "uomId"]);
    if (!warehouse || warehouse.companyId !== context.company?.id || warehouse.companyId !== values.companyId || (values.active && !warehouse.active)) throw new ModelValidationError("Selecciona un almacén activo de la sucursal.");
    if (!product || product.type !== "goods" || (values.active && !product.active)) throw new ModelValidationError("Selecciona un producto físico activo.");
    const unit = await context.env.ProductUom.read(product.uomId, ["quantityStep", "active"]);
    if (!unit || (values.active && !unit.active)) throw new ModelValidationError("Revisa la unidad de medida del producto.");
    replenishmentAmounts(String(values.minimumQuantity), String(values.maximumQuantity), "0", "0", unit.quantityStep);
    if (values.supplyMethod === "transfer") {
      const source = values.sourceWarehouseId ? await context.env.InventoryWarehouse.read(String(values.sourceWarehouseId), ["active", "companyId"]) : null;
      if (!source || source.companyId !== values.companyId || source.id === values.warehouseId || (values.active && !source.active)) throw new ModelValidationError("Selecciona otro almacén abastecedor activo de la sucursal.");
    } else if (values.sourceWarehouseId) throw new ModelValidationError("Una regla de compra no necesita almacén abastecedor.");
    return values;
  }
  /** Extension point: supplying modules (Compras) add their open commitments. Server-only, never remote. */
  async replenishmentSources(context: ReplenishmentSourceContext): Promise<ReplenishmentSource[]> { void context; return []; }
  /** Prepares a draft of the source; extensions handle their own key and call super for the rest. */
  async replenishmentCreate(source: string, choiceId: string, quantity: string, context: ReplenishmentSourceContext): Promise<{ href: string }> {
    void [source, choiceId, quantity, context];
    throw new AccessError("DENIED");
  }

  @depends("warehouseId", "productId", "minimumQuantity", "maximumQuantity", "active", "companyId", "supplyMethod", "sourceWarehouseId")
  async suggestion(values: Readonly<Record<string, unknown>>, context: ReactionContext) { return replenishmentSnapshot(values, context); }
}
