import "server-only";
import { Fields, Model, type DisplayRecord } from "@/lib/orm";
import { ModelTypes } from "@/types/model-types";
import { protectWarehouse, protectTransferReference } from "../lib/history";
import type { RemoveContext } from "@/lib/orm/context";

export class Warehouse extends Model {
  beforeRemove(_record: Readonly<Record<string, unknown>>, context: RemoveContext) { return protectTransferReference("warehouse", context); }
  readonly uniqueTogether = [["companyId", "code"]];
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
  companyId = Fields.Many2one("CompanyCompany", {
    label: "Empresa",
    onDelete: "Restrict",
    tracking: true,
    required: true,
    domain: (d) => d.all(d.neq("parentId", null), d.eq("id", d.company.id)),
  });
  active = Fields.Boolean({ label: "Activo", default: true, tracking: true });
  displayName(record: DisplayRecord<Warehouse, "name">): string {
    return record.name;
  }

  normalize(values: Readonly<Record<string, unknown>>) {
    return {
      ...values,
      name: typeof values.name === "string" ? values.name.trim() : values.name,
      code: typeof values.code === "string" ? values.code.trim().toUpperCase() : values.code,
    };
  }

  async beforeSave(values: Record<string, unknown>, context: ModelTypes["context"]) {
    await protectWarehouse(values, context); return values;
  }

  async afterSave(record: ModelTypes["values"], context: ModelTypes["context"]) {
    if (context.operation !== "create") return;

    await context.env.InventoryLocation.create({
      name: `Existencias · ${record.code}`,
      type: "internal",
      warehouseId: String(record.id),
      companyId: String(record.companyId),
      active: true,
    });
  }
}
