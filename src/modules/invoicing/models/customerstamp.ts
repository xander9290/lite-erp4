import "server-only";
import { cancelReasons } from "../lib/sat-catalogs";
import { Fields, Model, ModelValidationError, type DisplayRecord } from "@/lib/orm";

/**
 * One attempt to stamp a customer invoice, written only by `lib/stamping.ts`. What was sent is kept
 * before sending it, so an attempt without an answer is repeated exactly and never stamps twice.
 */
export class CustomerStamp extends Model {
  name = Fields.Text({ label: "Factura", required: true, maxLength: 40 });
  invoiceId = Fields.Many2one("InvoicingCustomerinvoice", { label: "Factura de cliente", required: true, onDelete: "Restrict", list: false });
  companyId = Fields.Many2one("CompanyCompany", { label: "Sucursal", required: true, onDelete: "Restrict", list: false });
  state = Fields.Selection([
    { label: "Enviado", value: "sent" }, { label: "Timbrado", value: "stamped" }, { label: "Rechazado", value: "rejected" }, { label: "Descartado", value: "discarded" },
  ], { label: "Estado", required: true, default: "sent" });
  environment = Fields.Selection([{ label: "Pruebas", value: "test" }, { label: "Producción", value: "production" }], { label: "Ambiente", required: true });
  customId = Fields.Text({ label: "Identificador del envío", required: true, unique: true, maxLength: 100, list: false });
  sentAt = Fields.DateTime({ label: "Enviado el", required: true });
  uuid = Fields.Text({ label: "Folio fiscal (UUID)", maxLength: 36 });
  message = Fields.Text({ label: "Respuesta", maxLength: 1000 });
  payload = Fields.Text({ label: "Comprobante enviado", required: true, list: false });
  xml = Fields.Text({ label: "XML timbrado", list: false });
  stampData = Fields.Text({ label: "Datos del timbre", list: false });
  // Its cancellation at the SAT, kept with the stamp it cancels.
  satReason = Fields.Selection(cancelReasons, { label: "Motivo ante el SAT", list: false });
  cancelNote = Fields.Text({ label: "Motivo de cancelación", maxLength: 500, list: false });
  substituteUuid = Fields.Text({ label: "Folio que la sustituye", maxLength: 36, list: false });
  cancelAcceptedAt = Fields.DateTime({ label: "Solicitud recibida el", list: false });
  cancelReceipt = Fields.Text({ label: "Acuse de cancelación", list: false });

  displayName(record: DisplayRecord<CustomerStamp, "name">): string { return record.name; }
  beforeSave(): never { throw new ModelValidationError("Los timbres los registra el ERP al timbrar."); }
  beforeRemove(): never { throw new ModelValidationError("Conserva la trazabilidad de los timbres."); }
}
