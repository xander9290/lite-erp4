import "server-only";
import { constraint, Fields, Model, ModelValidationError, type DisplayRecord } from "@/lib/orm";
import { ModelTypes } from "@/types/model-types";
import { protectLocation } from "../lib/history";

export class Location extends Model {
  name = Fields.Text({ label: "Nombre", required: true, maxLength: 120, tracking: true });
  type = Fields.Selection(
    [
      { label: "Interno", value: "internal" },
      { label: "Proveedor", value: "supplier" },
      { label: "Cliente", value: "customer" },
      { label: "Ajuste", value: "adjustment" },
    ],
    {
      label: "Tipo",
      tracking: true,
      required: true,
      default: "internal",
    },
  );
  warehouseId = Fields.Many2one("InventoryWarehouse", {
    label: "Almacén",
    tracking: true,
    domain: (d) => d.eq("companyId", d.company.id),
  });
  companyId = Fields.Many2one("CompanyCompany", {
    label: "Empresa",
    tracking: true,
    required: true,
    domain: (d) => d.eq("id", d.company.id),
  });
  active = Fields.Boolean({ label: "Activo", default: true, tracking: true });
  displayName(record: DisplayRecord<Location, "name">): string {
    return record.name;
  }

  async beforeSave(values: Record<string, unknown>, context: ModelTypes["context"]) {
    await protectLocation(values, context); return values;
  }

  @constraint("type", "warehouseId")
  validateType(values: ModelTypes["values"]) {
    if (values.type === "internal" && !values.warehouseId) {
      throw new ModelValidationError("Revisa el almacén", {
        warehouseId: "Es obligatorio para una ubicación interna",
      });
    }
  }

  @constraint("warehouseId", "companyId")
  async validateWarehouseCompany(values: ModelTypes["values"], context: ModelTypes["context"]) {
    if (!values.warehouseId) return;

    const warehouse = await context.env.InventoryWarehouse.read(String(values.warehouseId), ["companyId"]);

    if (!warehouse || warehouse.companyId !== values.companyId) {
      throw new ModelValidationError("Revisa el almacén", {
        warehouseId: "El almacén debe estar disponible y pertenecer a la empresa seleccionada",
      });
    }
  }
}
