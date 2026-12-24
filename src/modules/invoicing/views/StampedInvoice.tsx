"use client";

import { useWatch } from "react-hook-form";
import { usePathname, useRouter } from "next/navigation";
import { useFormNavigation } from "@/components/ui/form/FormNavigationProvider";
import { formatDecimal, formatSignificant } from "@/lib/orm/decimal";
import { cfdiUses, fiscalRegimes } from "@/modules/directory/lib/sat-catalogs";
import { customerInvoiceDocument, customerInvoiceReceipt, customerInvoiceXml, stampCustomerInvoice, syncInvoiceCancellation } from "../invoice-actions";
import type { PrintableCfdi } from "../lib/stamping";
import { catalogLabel, paymentForms } from "../lib/sat-catalogs";
import { right, SheetHeader, SheetSeals, Total, type StampSide } from "./stamped-parts";

/** Starts the corrected invoice of the same order. */
export function ReplaceButton() {
  const [id, orderId] = useWatch({ name: ["id", "orderId"] }) as string[];
  const router = useRouter(), returnTo = usePathname(), navigation = useFormNavigation();
  const open = () => { void navigation.run(() => router.push(`/erp/invoicing/customerinvoice/nuevo?${new URLSearchParams({ default_orderId: orderId, default_replacesId: id, returnTo })}`)); };
  return <button type="button" className="btn btn-sm btn-soft" onClick={open}>Sustituir</button>;
}

function InvoiceSheet({ document }: { document: PrintableCfdi }) {
  const { voucher, stamp, dueDate, taxTotal, withheldTotal } = document, { Receptor: receiver } = voucher;
  return (
    <article>
      <SheetHeader document={document} title="Factura" type="I · Ingreso" />
      {voucher.CfdiRelacionados && <p style={{ marginBottom: 10 }}>Sustituye al folio fiscal: {voucher.CfdiRelacionados[0].CfdiRelacionado[0].UUID}</p>}
      <section style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 10 }}>
        <div>
          <div style={{ fontWeight: 600 }}>Cliente</div>
          <div>{receiver.Nombre}</div>
          <div>RFC: {receiver.Rfc} · C.P. {receiver.DomicilioFiscalReceptor}</div>
          <div>{catalogLabel(fiscalRegimes, receiver.RegimenFiscalReceptor)}</div>
          <div>Uso: {catalogLabel(cfdiUses, receiver.UsoCFDI)}</div>
        </div>
        <div>
          <div style={{ fontWeight: 600 }}>Pago</div>
          <div>Método: {voucher.MetodoPago === "PPD" ? "PPD · Parcialidades o diferido" : "PUE · Una sola exhibición"}</div>
          <div>Forma: {voucher.FormaPago === "99" ? "99 · Por definir" : catalogLabel(paymentForms, voucher.FormaPago)}</div>
          <div>Moneda: MXN · Exportación: 01 · No aplica</div>
          {voucher.MetodoPago === "PPD" && dueDate && <div>Vence: {dueDate.split("-").reverse().join("/")}</div>}
        </div>
      </section>
      <table>
        <thead><tr><th>Clave SAT</th><th>Descripción</th><th style={right}>Cantidad</th><th>Unidad</th><th style={right}>Precio</th><th style={right}>Descuento</th><th style={right}>Importe</th></tr></thead>
        <tbody>
          {voucher.Conceptos.map((line, index) => (
            <tr key={index}>
              <td>{line.ClaveProdServ}</td>
              <td>{line.NoIdentificacion ? `${line.NoIdentificacion} · ` : ""}{line.Descripcion}<div style={{ fontSize: 9 }}>Objeto de impuesto: {line.ObjetoImp === "02" ? "02 · Sí" : "01 · No"}</div></td>
              <td style={right}>{formatSignificant(line.Cantidad)}</td>
              <td>{line.ClaveUnidad}{line.Unidad ? ` · ${line.Unidad}` : ""}</td>
              <td style={right}>{formatDecimal(line.ValorUnitario, 2)}</td>
              <td style={right}>{formatDecimal(line.Descuento ?? "0", 2)}</td>
              <td style={right}>{formatDecimal(line.Importe, 2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <table style={{ width: "auto", marginLeft: "auto", marginTop: 8 }}>
        <tbody>
          <Total label="Subtotal" value={formatDecimal(voucher.SubTotal, 2)} />
          {voucher.Descuento && <Total label="Descuento" value={`-${formatDecimal(voucher.Descuento, 2)}`} />}
          <Total label="Impuestos trasladados" value={formatDecimal(taxTotal, 2)} />
          {Number(withheldTotal) > 0 && <Total label="Impuestos retenidos" value={`-${formatDecimal(withheldTotal, 2)}`} />}
          <Total label="Total MXN" value={formatDecimal(voucher.Total, 2, "MXN")} strong />
        </tbody>
      </table>
      <SheetSeals stamp={stamp} />
    </article>
  );
}

export const invoiceSide: StampSide<PrintableCfdi> = {
  model: "invoicing.customerinvoice", button: "Timbrar", title: "Timbrar factura", done: "Factura timbrada", failed: "La factura no quedó timbrada",
  cancelled: "Factura cancelada ante el SAT", valid: "La factura sigue vigente",
  stamp: stampCustomerInvoice, sync: syncInvoiceCancellation, xml: customerInvoiceXml, receipt: customerInvoiceReceipt, document: customerInvoiceDocument, Sheet: InvoiceSheet,
};
