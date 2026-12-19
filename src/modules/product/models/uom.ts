import "server-only";
import { constraint, Fields, Model, ModelValidationError, type DisplayRecord, type ModelContext } from "@/lib/orm";
import { isStepMultiple } from "../lib/packaging";

export class Uom extends Model {
  name = Fields.Text({
    label: "Nombre",
    required: true,
    maxLength: 120,
    tracking: true,
  });
  code = Fields.Text({
    label: "Código",
    unique: true,
    required: true,
    maxLength: 10,
    tracking: true,
  });
  symbol = Fields.Text({
    label: "Símbolo",
    maxLength: 10,
    tracking: true,
  });
  quantityStep = Fields.Decimal({
    label: "Fracción mínima",
    precision: 24,
    scale: 6,
    required: true,
    default: "1",
    min: "0.000001",
    tracking: true,
  });
  // Formato de c_ClaveUnidad; no se comprueba contra el catálogo del SAT.
  satCode = Fields.Text({
    label: "Clave SAT",
    maxLength: 3,
    tracking: true,
  });
  active = Fields.Boolean({ label: "Activo", default: true, tracking: true });

  readonly displayFields = ["name", "symbol"];

  displayName(record: DisplayRecord<Uom, "name" | "symbol">): string {
    const symbol = record.symbol?.trim();

    return symbol ? `${record.name} (${symbol})` : record.name;
  }

  normalize(values: Readonly<Record<string, unknown>>) {
    return {
      ...values,
      name: typeof values.name === "string" ? values.name.trim() : values.name,
      code: typeof values.code === "string" ? values.code.trim().toUpperCase() : values.code,
      symbol: typeof values.symbol === "string" ? values.symbol.trim() : values.symbol,
      satCode: typeof values.satCode === "string" ? values.satCode.trim().toUpperCase() : values.satCode,
    };
  }

  @constraint("satCode")
  validarClaveSat(values: Readonly<Record<string, unknown>>): void {
    if (typeof values.satCode !== "string" || !values.satCode) return;
    if (!/^[A-Z0-9]{1,3}$/.test(values.satCode)) throw new ModelValidationError("Revisa la clave SAT.", { satCode: "La clave SAT de unidad usa hasta 3 letras o números; por ejemplo, H87 para pieza." });
  }

  @constraint("quantityStep")
  async validarEmpaques(values: Readonly<Record<string, unknown>>, context: ModelContext): Promise<void> {
    if (!context.id || context.previous?.quantityStep === values.quantityStep) return;
    const quantities = await context.tx.productPackaging.findMany({ where: { product: { uomId: context.id } }, distinct: ["quantity"], select: { quantity: true } });
    if (quantities.some(row => !isStepMultiple(row.quantity.toFixed(6), String(values.quantityStep)))) {
      throw new ModelValidationError("Revisa la fracción mínima.", { quantityStep: "Hay empaques cuya cantidad no es múltiplo de esta fracción." });
    }
  }
}
