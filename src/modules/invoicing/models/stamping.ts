import "server-only";
import { timeZones } from "../lib/sat-catalogs";
import { Fields, Model, ModelValidationError, type DisplayRecord, type ModelContext } from "@/lib/orm";

const rfcPattern = /^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/;

/**
 * Stamping provider and issuer of one parent company; its branches share it.
 * The provider's token is a secret: it lives in the server's configuration, never here.
 */
export class Stamping extends Model {
  matrixId = Fields.Text({ label: "Clave matriz", required: true, default: "pending", invisible: true, list: false });
  name = Fields.Text({ label: "Nombre", required: true, maxLength: 60, default: "Timbrado", tracking: true });
  provider = Fields.Selection([{ label: "SW sapien", value: "sw" }], { label: "Proveedor (PAC)", required: true, default: "sw", tracking: true });
  environment = Fields.Selection([{ label: "Pruebas", value: "test" }, { label: "Producción", value: "production" }], { label: "Ambiente", required: true, default: "test", tracking: true });
  // Stamping requires them; written exactly as the SAT registered them.
  legalName = Fields.Text({ label: "Razón social", maxLength: 254, tracking: true });
  rfc = Fields.Text({ label: "R.F.C.", maxLength: 13, tracking: true });
  fiscalRegime = Fields.Text({ label: "Régimen fiscal (clave SAT)", maxLength: 3, tracking: true });
  zipCode = Fields.Text({ label: "C.P. fiscal", maxLength: 5, tracking: true });

  timeZone = Fields.Selection(timeZones, { label: "Hora local del emisor", required: true, default: "center", list: false, tracking: true });

  displayName(record: DisplayRecord<Stamping, "name">): string { return record.name; }

  normalize(values: Readonly<Record<string, unknown>>) {
    const upper = (value: unknown) => typeof value === "string" ? value.trim().toUpperCase() || null : value;
    return { ...values, legalName: upper(values.legalName), rfc: upper(values.rfc), fiscalRegime: upper(values.fiscalRegime), zipCode: upper(values.zipCode) };
  }

  async beforeSave(values: Record<string, unknown>, context: ModelContext) {
    if (!context.company) throw new ModelValidationError("Selecciona la sucursal activa.");
    const matrixId = context.company.parentId;
    const errors: Record<string, string> = {};
    if (values.rfc && !rfcPattern.test(String(values.rfc))) errors.rfc = "Introduce un RFC de 12 o 13 caracteres.";
    if (values.fiscalRegime && !/^\d{3}$/.test(String(values.fiscalRegime))) errors.fiscalRegime = "Usa la clave de 3 dígitos del SAT; por ejemplo, 601.";
    if (values.zipCode && !/^\d{5}$/.test(String(values.zipCode))) errors.zipCode = "Usa 5 dígitos.";
    if (Object.keys(errors).length) throw new ModelValidationError("Revisa los datos del emisor.", errors);
    // Serializable covers two people creating it at once.
    if (await context.tx.invoicingStamping.findFirst({ where: { matrixId, ...(context.id ? { id: { not: context.id } } : {}) }, select: { id: true } })) {
      throw new ModelValidationError("Esta empresa ya tiene su configuración de timbrado; edita la existente.");
    }
    return { ...values, matrixId };
  }
  beforeRemove(): never { throw new ModelValidationError("Conserva la configuración de timbrado; edítala."); }
}
