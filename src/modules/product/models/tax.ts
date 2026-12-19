import "server-only";
import { constraint, Fields, Model, ModelValidationError, type DisplayRecord, type ModelContext } from "@/lib/orm";
import type { RemoveContext } from "@/lib/orm/context";
import { taxDefinitionError } from "../lib/taxes";

/** Products reach a tax through two link tables; both keep its meaning fixed. */
async function assignedToProducts(id: string, context: Pick<ModelContext, "tx">): Promise<boolean> {
  return Boolean(
    await context.tx.productProductPurchaseTaxIdsLink.findFirst({ where: { targetId: id }, select: { targetId: true } })
    || await context.tx.productProductSaleTaxIdsLink.findFirst({ where: { targetId: id }, select: { targetId: true } }),
  );
}

/** Definition of a tax. It does not calculate: each document copies what it applied. */
export class Tax extends Model {
  name = Fields.Text({ label: "Nombre", required: true, maxLength: 60, tracking: true });
  kind = Fields.Selection(
    [
      { label: "IVA", value: "iva" },
      { label: "IEPS", value: "ieps" },
      { label: "ISR", value: "isr" },
      { label: "Local u otro", value: "other" },
    ],
    { label: "Impuesto", required: true, default: "iva", tracking: true },
  );
  nature = Fields.Selection(
    [
      { label: "Traslado", value: "transfer" },
      { label: "Retención", value: "withholding" },
    ],
    { label: "Naturaleza", required: true, default: "transfer", tracking: true },
  );
  scope = Fields.Selection(
    [
      { label: "Compra y venta", value: "both" },
      { label: "Sólo compra", value: "purchase" },
      { label: "Sólo venta", value: "sale" },
    ],
    { label: "Se usa en", required: true, default: "both", tracking: true },
  );
  factor = Fields.Selection(
    [
      { label: "Tasa (%)", value: "rate" },
      { label: "Cuota por unidad (MXN)", value: "fixed" },
      { label: "Exento", value: "exempt" },
    ],
    { label: "Factor", required: true, default: "rate", tracking: true },
  );
  amount = Fields.Decimal({ label: "Valor", precision: 14, scale: 6, required: true, default: "0", min: "0", tracking: true });
  recoverable = Fields.Boolean({ label: "Acreditable en compras", default: true, tracking: true });
  active = Fields.Boolean({ label: "Activo", default: true, tracking: true });

  displayName(record: DisplayRecord<Tax, "name">): string {
    return record.name;
  }

  normalize(values: Readonly<Record<string, unknown>>) {
    // Exempt carries no value; the form hides it and any previous one would be misleading.
    return values.factor === "exempt" ? { ...values, amount: "0" } : { ...values };
  }

  @constraint("name")
  async validarNombreUnico(values: Readonly<Record<string, unknown>>, context: ModelContext): Promise<void> {
    if (typeof values.name !== "string" || !values.name.trim()) return;
    // ILIKE: the name's own wildcards are literal.
    const name = values.name.trim().replace(/[\\%_]/g, "\\$&");
    const repeated = await context.tx.productTax.findFirst({ where: { name: { equals: name, mode: "insensitive" }, ...(context.id ? { id: { not: context.id } } : {}) }, select: { id: true } });
    if (repeated) throw new ModelValidationError("Revisa el nombre del impuesto.", { name: "Ya existe un impuesto con este nombre." });
  }

  @constraint("kind", "nature", "factor", "amount")
  validarDefinicion(values: Readonly<Record<string, unknown>>): void {
    const error = taxDefinitionError({ kind: String(values.kind), nature: String(values.nature), factor: String(values.factor), amount: String(values.amount) });
    if (error) throw new ModelValidationError("Revisa la definición del impuesto.", { [error.field]: error.message });
  }

  @constraint("kind", "nature", "scope")
  async protegerAsignado(values: Readonly<Record<string, unknown>>, context: ModelContext): Promise<void> {
    if (!context.id || !context.previous) return;
    const changed = (["kind", "nature", "scope"] as const).find(field => values[field] !== context.previous?.[field]);
    if (!changed || !(await assignedToProducts(context.id, context))) return;
    throw new ModelValidationError("El impuesto ya está asignado a productos.", { [changed]: "Conserva este dato; crea otro impuesto para una definición distinta." });
  }

  async beforeRemove(_record: Readonly<Record<string, unknown>>, context: RemoveContext): Promise<void> {
    if (await assignedToProducts(context.id, context)) throw new ModelValidationError("El impuesto está asignado a productos. Inactívalo en lugar de eliminarlo.");
  }
}
