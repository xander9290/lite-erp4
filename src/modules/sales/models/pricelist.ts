import "server-only";
import { Fields, Model, ModelValidationError, type ModelContext } from "@/lib/orm";

/** Name of a group of prices (Público, Mayoreo…). Shared like contacts; the amounts belong to each parent company. */
export class PriceList extends Model {
  name = Fields.Text({ label: "Nombre", required: true, maxLength: 60, unique: true, tracking: true });
  isDefault = Fields.Boolean({ label: "Predeterminado", default: false, tracking: true });
  active = Fields.Boolean({ label: "Activo", default: true, tracking: true });

  normalize(values: Readonly<Record<string, unknown>>) {
    return { ...values, name: typeof values.name === "string" ? values.name.trim().replace(/\s+/g, " ") : values.name };
  }

  async beforeSave(values: Record<string, unknown>, context: ModelContext) {
    const others = context.id ? { id: { not: context.id } } : {};
    if (await context.tx.salesPricelist.findFirst({ where: { ...others, name: { equals: String(values.name), mode: "insensitive" } }, select: { id: true } })) {
      throw new ModelValidationError("Ya existe un precio de venta con ese nombre.", { name: "Usa otro nombre o edita el existente." });
    }
    const current = await context.tx.salesPricelist.findFirst({ where: { ...others, isDefault: true }, select: { id: true } });
    if (!values.isDefault && current) return values;
    // There is always one default: the first list takes it, and only another list can replace it.
    if (!values.active) throw new ModelValidationError("El precio de venta predeterminado debe estar activo.", { active: "Marca antes otro como predeterminado." });
    if (!values.isDefault && context.previous?.isDefault) throw new ModelValidationError("Debe haber un precio de venta predeterminado.", { isDefault: "Para cambiarlo, marca otro como predeterminado." });
    if (current) await context.tx.salesPricelist.updateMany({ where: { ...others, isDefault: true }, data: { isDefault: false } });
    return { ...values, isDefault: true };
  }

  async beforeRemove(record: Readonly<Record<string, unknown>>) {
    if (record.isDefault) throw new ModelValidationError("No se elimina el precio de venta predeterminado. Marca antes otro como predeterminado.");
  }
}
