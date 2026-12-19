import "server-only";
import { Fields, Model, ModelValidationError, onchange, type ModelContext, type ReactionContext } from "@/lib/orm";

function ruleName(parts: string[]) {
  const complete = `${parts[0]} · ${parts[1]} → ${parts[2]}`;
  if (complete.length <= 120) return complete;
  const compact = parts.map(part => {
    if (part.length <= 38) return part;
    const chars = [...part];
    while (chars.join("").length > 37) chars.pop();
    return `${chars.join("").trimEnd()}…`;
  });
  return `${compact[0]} · ${compact[1]} → ${compact[2]}`;
}

async function automaticName(values: Readonly<Record<string, unknown>>, context: Pick<ReactionContext, "env">) {
  if (!values.warehouseId || !values.destinationLocationId || Boolean(values.productId) === Boolean(values.categoryId)) return "Nueva regla";
  const warehouse = await context.env.InventoryWarehouse.read(String(values.warehouseId), ["name"]);
  const target = await context.env.InventoryLocation.read(String(values.destinationLocationId), ["name"]);
  const match = values.productId ? await context.env.ProductProduct.read(String(values.productId), ["name"]) : await context.env.ProductCategory.read(String(values.categoryId), ["name"]);
  if (!warehouse || !target || !match) throw new ModelValidationError("Selecciona las referencias de la regla para generar su nombre.");
  return ruleName([warehouse.name, match.name, target.name]);
}

export class StorageRule extends Model {
  name = Fields.Text({ label: "Nombre", required: true, maxLength: 120, tracking: true });
  normalize(values: Readonly<Record<string, unknown>>) { return { ...values, name: "Nueva regla" }; }
  companyId = Fields.Many2one("CompanyCompany", { label: "Empresa", required: true, onDelete: "Restrict", domain: d => d.eq("id", d.company.id) });
  warehouseId = Fields.Many2one("InventoryWarehouse", { label: "Almacén", required: true, onDelete: "Restrict", domain: d => d.eq("companyId", d.company.id), tracking: true });
  productId = Fields.Many2one("ProductProduct", { label: "Producto", onDelete: "Restrict", candidateDomain: d => d.all(d.eq("type", "goods"), d.eq("active", true)), tracking: true });
  categoryId = Fields.Many2one("ProductCategory", { label: "Categoría", onDelete: "Restrict", candidateDomain: d => d.eq("active", true), tracking: true });
  destinationLocationId = Fields.Many2one("InventoryLocation", { label: "Ubicación final", required: true, onDelete: "Restrict", domain: d => d.all(d.eq("companyId", d.company.id), d.eq("warehouseId", d.draft("warehouseId"))), candidateDomain: d => d.all(d.eq("type", "internal"), d.eq("active", true)), tracking: true });
  active = Fields.Boolean({ label: "Activo", default: true, tracking: true });
  @onchange({ fields: ["warehouseId", "productId", "categoryId", "destinationLocationId"], writes: ["name"] })
  async nameFromReferences(values: Readonly<Record<string, unknown>>, context: ReactionContext) {
    return { name: await automaticName(values, context) };
  }
  async beforeSave(values: Record<string, unknown>, context: ModelContext) {
    if (Boolean(values.productId) === Boolean(values.categoryId)) throw new ModelValidationError("Indica un producto o una categoría, sólo uno de los dos.");
    const warehouse = await context.env.InventoryWarehouse.read(String(values.warehouseId), ["companyId", "active"]);
    const target = await context.env.InventoryLocation.read(String(values.destinationLocationId), ["companyId", "warehouseId", "type", "active"]);
    if (!warehouse || warehouse.companyId !== values.companyId || values.companyId !== context.company?.id || !target || target.companyId !== values.companyId || target.warehouseId !== values.warehouseId || target.type !== "internal" || (values.active && (!warehouse.active || !target.active))) throw new ModelValidationError("Selecciona un almacén y una ubicación interna activa de la sucursal.");
    if (values.productId) {
      const product = await context.env.ProductProduct.read(String(values.productId), ["active", "type"]);
      if (!product || product.type !== "goods" || (!product.active && values.productId !== context.previous?.productId)) throw new ModelValidationError("Selecciona un producto físico activo.");
    }
    if (values.categoryId) {
      const category = await context.env.ProductCategory.read(String(values.categoryId), ["active"]);
      if (!category || (!category.active && values.categoryId !== context.previous?.categoryId)) throw new ModelValidationError("Selecciona una categoría activa.");
    }
    return { ...values, name: await automaticName(values, context) };
  }
}
