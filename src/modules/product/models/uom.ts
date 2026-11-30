import "server-only";
import { Fields, Model, type DisplayRecord } from "@/lib/orm";

export class Uom extends Model {
  name = Fields.Text({ label: "Nombre", required: true, maxLength: 120, tracking: true });
  code = Fields.Text({
    label: "Código",
    unique: true,
    required: true,
    maxLength: 10,
  });
  symbol = Fields.Text({
    label: "Símbolo",
    maxLength: 10,
    required: true,
  });
  active = Fields.Boolean({ label: "Activo", default: true, tracking: true });
  displayName(record: DisplayRecord<Uom, "name">): string {
    return record.name;
  }

  normalize(values: Readonly<Record<string, unknown>>) {
    return {
      ...values,
      name: typeof values.name === "string" ? values.name.trim() : values.name,
      code: typeof values.code === "string" ? values.code.trim().toUpperCase() : values.code,
      symbol: typeof values.symbol === "string" ? values.symbol.trim() : values.symbol,
    };
  }
}
