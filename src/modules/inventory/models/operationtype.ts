import "server-only";
import { constraint, Fields, Model, ModelValidationError, type DisplayRecord } from "@/lib/orm";
import { ModelTypes } from "@/types/model-types";
import { protectTransferReference } from "../lib/history";
import type { RemoveContext } from "@/lib/orm/context";

export class OperationType extends Model {
  beforeRemove(_record: Readonly<Record<string, unknown>>, context: RemoveContext) { return protectTransferReference("type", context); }
  readonly uniqueTogether = [["warehouseId", "code"]] as const;

  name = Fields.Text({ label: "Nombre", required: true, maxLength: 120, tracking: true });
  code = Fields.Text({
    label: "Código",
    required: true,
    maxLength: 12,
    tracking: true,
  });
  warehouseId = Fields.Many2one("InventoryWarehouse", {
    label: "Almacén",
    required: true,
    onDelete: "Restrict",
    tracking: true,
    domain: (d) => d.eq("companyId", d.company.id),
  });
  companyId = Fields.Many2one("CompanyCompany", {
    label: "Empresa",
    required: true,
    onDelete: "Restrict",
    tracking: true,
    domain: (d) => d.eq("id", d.company.id),
  });
  type = Fields.Selection(
    [
      { label: "Recepción", value: "receipt" },
      { label: "Entrega", value: "delivery" },
      { label: "Traslado", value: "transfer" },
      { label: "Apertura", value: "opening" },
      { label: "Conteo físico", value: "count" },
      { label: "Ingreso a cuarentena", value: "quarantine" },
      { label: "Liberación de cuarentena", value: "release" },
      { label: "Baja de cuarentena", value: "scrap" },
      { label: "Recuperación de baja", value: "scrap_recovery" },
    ],
    {
      label: "Clase de operación",
      required: true,
      tracking: true,
    },
  );
  backorderPolicy = Fields.Selection(
    [
      { label: "Preguntar", value: "ask" },
      { label: "Siempre", value: "always" },
      { label: "Nunca", value: "never" },
    ],
    {
      label: "Política de backorder",
      required: true,
      default: "ask",
      tracking: true,
    },
  );
  sourceLocationId = Fields.Many2one("InventoryLocation", {
    label: "Origen predeterminado",
    candidateDomain: d => d.neq("type", "grouping"),
    onDelete: "Restrict",
    tracking: true,
    domain: (d) => d.eq("companyId", d.company.id),
  });
  destinationLocationId = Fields.Many2one("InventoryLocation", {
    label: "Destino predeterminado",
    candidateDomain: d => d.neq("type", "grouping"),
    onDelete: "Restrict",
    tracking: true,
    domain: (d) => d.eq("companyId", d.company.id),
  });
  active = Fields.Boolean({ label: "Activo", default: true, tracking: true });
  displayName(record: DisplayRecord<OperationType, "name">): string {
    return record.name;
  }

  normalize(values: Readonly<Record<string, unknown>>) {
    return {
      ...values,
      code: typeof values.code === "string" ? values.code.trim().toUpperCase() : values.code,
    };
  }

  async beforeSave(values: Record<string, unknown>, context: ModelTypes["context"]) {
    if ((values.code === "ERP-PUT" || context.previous?.code === "ERP-PUT") && context.action !== "crearTipoAcomodo" && (!context.previous || ["code", "name", "warehouseId", "companyId", "type", "sourceLocationId", "destinationLocationId"].some(field => values[field] !== context.previous?.[field]))) throw new ModelValidationError("El tipo ERP-PUT lo administra el ERP para acomodar desde Recepción.");
    if ((values.code === "ERP-RCV" || context.previous?.code === "ERP-RCV") && context.action !== "crearTipoRecepcion" && (!context.previous || ["code", "name", "warehouseId", "companyId", "type", "sourceLocationId", "destinationLocationId"].some(field => values[field] !== context.previous?.[field]))) throw new ModelValidationError("El tipo ERP-RCV lo administra el ERP para recibir en la ubicación de Recepción.");
    if (context.id && context.previous && ["warehouseId", "companyId", "type"].some(field => values[field] !== context.previous?.[field]) && await context.tx.inventoryTransferrequest.count({ where: { operationTypeKey: context.id } })) throw new ModelValidationError("El tipo participa en solicitudes; conserva clase, sucursal y almacén.");
    if (context.id && context.previous && ["warehouseId", "companyId", "type"].some(field => values[field] !== context.previous?.[field]) && await context.tx.inventoryBranchtransfer.count({ where: { operationTypeKey: context.id } })) throw new ModelValidationError("El tipo participa en traslados entre sucursales; conserva clase, sucursal y almacén.");
    if (context.id && context.previous && ["warehouseId", "companyId"].some(field => values[field] !== context.previous?.[field]) && await context.tx.inventoryOperation.count({ where: { operationTypeId: context.id } })) throw new ModelValidationError("El tipo ya se usa en operaciones; conserva su empresa y almacén o crea otro tipo.");
    return values;
  }

  @constraint("warehouseId", "companyId")
  async validateWarehouseCompany(values: ModelTypes["values"], context: ModelTypes["context"]) {
    if (!values.warehouseId) return;

    const warehouse = await context.env.InventoryWarehouse.read(String(values.warehouseId), ["companyId"]);

    if (!warehouse || warehouse.companyId !== values.companyId) {
      throw new ModelValidationError("Revisa el almacén.", {
        warehouseId: "El almacén debe estar disponible y pertenecer a la empresa seleccionada.",
      });
    }
  }

  @constraint("type", "warehouseId", "companyId", "sourceLocationId", "destinationLocationId")
  async validateLocations(values: ModelTypes["values"], context: ModelTypes["context"]) {
    if (values.type === "opening" && values.sourceLocationId) {
      throw new ModelValidationError("La apertura no tiene ubicación de origen.", { sourceLocationId: "Deja el origen vacío para una apertura." });
    }
    if (values.sourceLocationId && values.sourceLocationId === values.destinationLocationId) {
      throw new ModelValidationError("Revisa las ubicaciones.", {
        destinationLocationId: "El destino debe ser distinto del origen.",
      });
    }

    for (const field of ["sourceLocationId", "destinationLocationId"] as const) {
      if (!values[field]) continue;

      const location = await context.env.InventoryLocation.read(String(values[field]), ["companyId", "type", "warehouseId"]);

      if (!location || location.companyId !== values.companyId) {
        throw new ModelValidationError("Revisa las ubicaciones.", {
          [field]: "La ubicación debe estar disponible y pertenecer a la empresa seleccionada.",
        });
      }

      const warehouseField = values.type === "receipt" || values.type === "opening" ? "destinationLocationId" : "sourceLocationId";

      const disposal = values.type === "scrap" || values.type === "scrap_recovery";
      const controlled = values.type === "quarantine" || values.type === "release";
      const allowedTypes = disposal ? (values.type === "scrap" ? field === "sourceLocationId" ? ["quarantine"] : ["adjustment"] : field === "sourceLocationId" ? ["adjustment"] : ["quarantine"]) : controlled ? (values.type === "quarantine" ? field === "sourceLocationId" ? ["internal", "receiving"] : ["quarantine"] : field === "sourceLocationId" ? ["quarantine"] : ["internal"]) : values.type === "transfer" ? field === "sourceLocationId" ? ["internal", "receiving"] : ["internal", "receiving", "quarantine"] : values.type === "receipt" && field === "destinationLocationId" ? ["internal", "receiving"] : values.type === "count" && field === "sourceLocationId" ? ["internal", "receiving"] : field === warehouseField ? ["internal"] : values.type === "count" ? ["adjustment"] : ["supplier", "customer"];

      if (!allowedTypes.includes(location.type)) {
        throw new ModelValidationError("Revisa las ubicaciones.", {
          [field]: "La ubicación no es compatible con esta clase de operación.",
        });
      }

      if ((disposal ? location.type === "quarantine" : field === warehouseField || controlled) && location.warehouseId !== values.warehouseId) {
        throw new ModelValidationError("Revisa las ubicaciones.", {
          [field]: "Esta ubicación debe pertenecer al almacén seleccionado.",
        });
      }
    }
  }
}
