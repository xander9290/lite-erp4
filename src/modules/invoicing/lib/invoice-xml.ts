import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { ModelValidationError, type ModelActor } from "@/lib/orm";
import { readCfdi } from "./cfdi";

const kinds: Readonly<Record<string, string>> = {
  E: "Es una nota de crédito (tipo E); las notas de crédito todavía no se registran.",
  P: "Es un complemento de pago (tipo P), no una factura.",
  T: "Es un comprobante de traslado (tipo T), no una factura.",
  N: "Es un recibo de nómina (tipo N), no una factura de proveedor.",
};

/**
 * Reads the supplier's XML and proposes the invoice's data; it writes nothing. The issuer must be
 * the order's supplier when Directory has its RFC. The usual save still validates everything.
 */
export async function invoiceFromXml(tx: Prisma.TransactionClient, actor: ModelActor, orderId: string, xml: string) {
  const { authorizeModel } = await import("@/lib/access/engine");
  const { modelService } = await import("@/lib/modules/registry");
  await authorizeModel(tx, actor, "invoicing.supplierinvoice", "create");
  let cfdi;
  try { cfdi = readCfdi(xml); } catch (error) { throw new ModelValidationError(error instanceof Error ? error.message : "No se pudo leer el XML."); }
  if (cfdi.type !== "I") throw new ModelValidationError(kinds[cfdi.type] ?? "El CFDI no es una factura de ingreso (tipo I).");
  if (cfdi.currency !== "MXN") throw new ModelValidationError(`La factura está en ${cfdi.currency || "otra moneda"}; sólo se registran facturas en MXN.`);
  const order = await modelService("purchase.order").environment(tx, actor).read(orderId, ["supplierId"]);
  if (!order) throw new ModelValidationError("Selecciona primero la orden de compra.");
  // Only the comparison is returned; Directory's data is not published.
  const partner = await tx.directoryPartner.findUnique({ where: { id: String(order.supplierId) }, select: { vat: true } });
  const warnings: string[] = [];
  if (!partner?.vat) warnings.push("El proveedor no tiene RFC en Directorio; no se comprobó que el emisor sea el mismo.");
  else if (partner.vat.toUpperCase() !== cfdi.issuerRfc) throw new ModelValidationError(`El emisor del XML (${cfdi.issuerRfc}) no es el proveedor de la orden.`);
  if (!cfdi.uuid) warnings.push("El XML no tiene timbre fiscal; captura el folio fiscal si lo conoces.");
  if (!cfdi.folio) warnings.push("El XML no tiene serie ni folio; captura el folio impreso.");
  return {
    supplierFolio: cfdi.folio, uuid: cfdi.uuid, invoiceDate: cfdi.date, supplierTotal: cfdi.total,
    issuerRfc: cfdi.issuerRfc, issuerName: cfdi.issuerName, subtotal: cfdi.subtotal, warnings,
  };
}
