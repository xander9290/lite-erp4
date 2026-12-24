import "server-only";
import { Fields, Model, ModelValidationError, type DisplayRecord } from "@/lib/orm";
import { cancelReasons } from "../lib/sat-catalogs";

/**
 * One attempt to stamp the payment complement of a collection, written only by `lib/stamping.ts`.
 * Same columns as `CustomerStamp`, except its owner: both are handled by the same code.
 */
export class CustomerPaymentStamp extends Model {
  name = Fields.Text({ label: "Cobro", required: true, maxLength: 40 });
  paymentId = Fields.Many2one("InvoicingCustomerpayment", { label: "Cobro de cliente", required: true, onDelete: "Restrict", list: false });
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
  satReason = Fields.Selection(cancelReasons, { label: "Motivo ante el SAT", list: false });
  cancelNote = Fields.Text({ label: "Motivo de cancelación", maxLength: 500, list: false });
  substituteUuid = Fields.Text({ label: "Folio que lo sustituye", maxLength: 36, list: false });
  cancelAcceptedAt = Fields.DateTime({ label: "Solicitud recibida el", list: false });
  cancelReceipt = Fields.Text({ label: "Acuse de cancelación", list: false });

  displayName(record: DisplayRecord<CustomerPaymentStamp, "name">): string { return record.name; }
  beforeSave(): never { throw new ModelValidationError("Los timbres los registra el ERP al timbrar."); }
  beforeRemove(): never { throw new ModelValidationError("Conserva la trazabilidad de los timbres."); }
}
