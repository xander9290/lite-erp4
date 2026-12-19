import "server-only";
import { constraint, depends, Fields, Model, ModelValidationError, type ReactionContext } from "@/lib/orm";
import { ModelTypes } from "@/types/model-types";
import { protectLocation, protectTransferReference } from "../lib/history";
import { validateLocationHierarchy } from "../lib/location-hierarchy";
import type { RemoveContext } from "@/lib/orm/context";

export class Location extends Model {
  async beforeRemove(_record: Readonly<Record<string, unknown>>, context: RemoveContext) {
    if (await context.tx.inventoryLocation.count({ where: { parentId: context.id } })) throw new ModelValidationError("Reubica primero las sububicaciones antes de eliminar su ubicación principal.");
    return protectTransferReference("location", context);
  }
  parentId = Fields.Many2one("InventoryLocation", { label: "Ubicación principal", onDelete: "Restrict", tracking: true, domain: d => d.all(d.eq("companyId", d.company.id), d.eq("warehouseId", d.draft("warehouseId")), d.neq("id", d.record.id)), candidateDomain: d => d.all(d.eq("type", "grouping"), d.eq("active", true)) });
  childIds = Fields.One2many("InventoryLocation", { label: "Sububicaciones", inverse: "parentId", readonly: true });
  fullPath = Fields.Text({ label: "Ruta completa", compute: "locationPath", list: false });
  name = Fields.Text({ label: "Nombre", required: true, maxLength: 120, tracking: true });
  type = Fields.Selection(
    [
      { label: "Agrupación", value: "grouping" },
      { label: "Interno", value: "internal" },
      { label: "Recepción", value: "receiving" },
      { label: "Proveedor", value: "supplier" },
      { label: "Cliente", value: "customer" },
      { label: "Ajuste", value: "adjustment" },
      { label: "Tránsito entre sucursales", value: "transit" },
      { label: "Cuarentena", value: "quarantine" },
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
  readonly displayFields = ["name", "parent.name", "parent.parent.name", "parent.parent.parent.name"] as const;
  displayName(record: Readonly<{ name: string; parent?: { name: string; parent?: { name: string; parent?: { name: string } | null } | null } | null }>): string {
    return [record.parent?.parent?.parent?.name, record.parent?.parent?.name, record.parent?.name, record.name].filter(name => typeof name === "string").join(" / ");
  }

  @depends("name", "parentId")
  async locationPath(values: Readonly<Record<string, unknown>>, context: ReactionContext) {
    const names = [String(values.name ?? "")];
    let parentId = typeof values.parentId === "string" ? values.parentId : null;
    const seen = new Set<string>();
    while (parentId) {
      if (seen.has(parentId) || seen.size >= 3) throw new ModelValidationError("La ruta excede los cuatro niveles o contiene un ciclo.");
      seen.add(parentId);
      const parent = await context.env.InventoryLocation.read(parentId, ["name", "parentId"]);
      if (!parent) throw new ModelValidationError("La ubicación principal no está disponible para consultar su ruta.");
      names.unshift(parent.name); parentId = parent.parentId;
    }
    return names.filter(Boolean).join(" / ");
  }

  async beforeSave(values: Record<string, unknown>, context: ModelTypes["context"]) {
    await validateLocationHierarchy(values, context);
    if (values.type === "receiving") {
      if (!values.warehouseId) throw new ModelValidationError("La ubicación de recepción requiere un almacén.");
      if (await context.tx.inventoryLocation.count({ where: { warehouseId: String(values.warehouseId), type: "receiving", ...(context.id ? { id: { not: context.id } } : {}) } })) throw new ModelValidationError("Sólo existe una ubicación de recepción por almacén, incluidas las inactivas. Reactiva la existente si corresponde.");
    }
    if (values.type === "quarantine") {
      if (!context.previous && context.action !== "crearCuarentena") throw new ModelValidationError("La cuarentena se crea automáticamente al primer ingreso autorizado del almacén.");
      if (context.previous && ["type", "companyId", "warehouseId"].some(field => values[field] !== context.previous?.[field])) throw new ModelValidationError("Conserva la identidad de la cuarentena del almacén.");
      if (!values.warehouseId) throw new ModelValidationError("La cuarentena requiere almacén.", { warehouseId: "Selecciona su almacén." });
      if (await context.tx.inventoryLocation.count({ where: { warehouseId: String(values.warehouseId), type: "quarantine", ...(context.id ? { id: { not: context.id } } : {}) } })) throw new ModelValidationError("Sólo existe una cuarentena por almacén, incluidas las inactivas.");
    }
    if (context.previous?.type === "quarantine" && ["type", "companyId", "warehouseId"].some(field => values[field] !== context.previous?.[field])) throw new ModelValidationError("No conviertas cuarentena en ubicación apta; libera la mercancía mediante su operación autorizada.");
    if (values.type === "transit") {
      if (values.warehouseId) throw new ModelValidationError("El tránsito pertenece a la sucursal, sin almacén.");
      if (await context.tx.inventoryLocation.count({ where: { companyId: String(values.companyId), type: "transit", ...(context.id ? { id: { not: context.id } } : {}) } })) throw new ModelValidationError("Sólo puede existir un tránsito por sucursal, incluidas las ubicaciones inactivas.");
    }
    await protectLocation(values, context); return values;
  }

  @constraint("type", "warehouseId")
  validateType(values: ModelTypes["values"]) {
    if (["internal", "quarantine", "receiving", "grouping"].includes(String(values.type)) && !values.warehouseId) {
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
