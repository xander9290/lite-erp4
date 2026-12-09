import "server-only";
import { Fields, Model, ModelValidationError } from "@/lib/orm";

/** Cost scope is product + matrix; total quantities/value are not a branch report. */
export class Valuation extends Model {
  readonly uniqueTogether = [["matrixId", "productId"]] as const;
  productId = Fields.Many2one("ProductProduct", { label: "Producto", required: true, onDelete: "Restrict" });
  matrixId = Fields.Many2one("CompanyCompany", { label: "Matriz", required: true, onDelete: "Restrict" });
  quantity = Fields.Decimal({ label: "Cantidad de matriz", precision: 24, scale: 6, required: true, default: "0", min: "0", list: false });
  value = Fields.Decimal({ label: "Valor de matriz", precision: 38, scale: 12, required: true, default: "0", min: "0", list: false });
  averageCost = Fields.Decimal({ label: "Costo promedio · MXN", precision: 38, scale: 12, required: true, default: "0", min: "0" });
  posting = Fields.Integer({ label: "Orden de valoración", required: true, default: 0, min: 0, list: false });
  beforeSave(): never {
    throw new ModelValidationError("El costo se actualiza al confirmar operaciones.");
  }
  beforeRemove(): never {
    throw new ModelValidationError("No se puede eliminar el historial de costo.");
  }
}
