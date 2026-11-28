import "server-only";
import { Fields, Model, type DisplayRecord } from "@/lib/orm";

export class Warehouse extends Model {
  name = Fields.Text({
    label: "Nombre",
    required: true,
    maxLength: 120,
    tracking: true,
  });
  code = Fields.Text({
    label: "Código",
    required: true,
    maxLength: 6,
    tracking: true,
  });
  type = Fields.Selection(
    [
      { label: "Compras", value: "purchase" },
      { label: "Ventas", value: "sales" },
      { label: "Ajuste", value: "adjustment" },
      { label: "Salida", value: "outgoing" },
      { label: "Entrada", value: "incomig" },
    ],
    {
      tracking: true,
      label: "Tipo de almacén",
      required: true,
    },
  );
  companyId = Fields.Many2one("CompanyCompany", {
    label: "Empresa",
    onDelete: "Restrict",
    tracking: true,
    domain: (d) => d.neq("parentId", null),
  });
  active = Fields.Boolean({ label: "Activo", default: true, tracking: true });
  displayName(record: DisplayRecord<Warehouse, "name">): string {
    return record.name;
  }
  // Define aquí normalize, beforeSave y afterSave cuando tu negocio lo necesite.
}
