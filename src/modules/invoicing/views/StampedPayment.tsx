"use client";

import { formatDecimal } from "@/lib/orm/decimal";
import { fiscalRegimes } from "@/modules/directory/lib/sat-catalogs";
import { customerPaymentDocument, customerPaymentReceipt, customerPaymentXml, stampCustomerPayment, syncComplementCancellation } from "../invoice-actions";
import { paymentOf } from "../lib/payment-cfdi";
import type { PrintablePayment } from "../lib/stamping";
import { catalogLabel, paymentForms } from "../lib/sat-catalogs";
import { right, SheetHeader, SheetSeals, Total, type StampSide } from "./stamped-parts";

const taxNames: Readonly<Record<string, string>> = { "001": "ISR", "002": "IVA", "003": "IEPS" };
const money = (value: string) => formatDecimal(value, 2);
/** 0.160000 → 16 % */
const percent = (rate: string) => `${Number((Number(rate) * 100).toFixed(4))} %`;

function PaymentSheet({ document }: { document: PrintablePayment }) {
  const { voucher, stamp } = document, { Receptor: receiver } = voucher, payment = paymentOf(voucher).Pago[0];
  return (
    <article>
      <SheetHeader document={document} title="Complemento de pago" type="P · Pago" />
      <section style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 10 }}>
        <div>
          <div style={{ fontWeight: 600 }}>Cliente</div>
          <div>{receiver.Nombre}</div>
          <div>RFC: {receiver.Rfc} · C.P. {receiver.DomicilioFiscalReceptor}</div>
          <div>{catalogLabel(fiscalRegimes, receiver.RegimenFiscalReceptor)}</div>
          <div>Uso: CP01 · Pagos</div>
        </div>
        <div>
          <div style={{ fontWeight: 600 }}>Pago recibido</div>
          <div>Fecha: {payment.FechaPago.slice(0, 10).split("-").reverse().join("/")}</div>
          <div>Forma: {catalogLabel(paymentForms, payment.FormaDePagoP)}</div>
          {payment.NumOperacion && <div>Operación: {payment.NumOperacion}</div>}
          <div>Moneda: MXN</div>
        </div>
      </section>
      <table>
        <thead><tr><th>Factura</th><th style={right}>Parcialidad</th><th style={right}>Saldo anterior</th><th style={right}>Pagado</th><th style={right}>Saldo</th></tr></thead>
        <tbody>
          {payment.DoctoRelacionado.map(row => (
            <tr key={row.IdDocumento}>
              <td>{row.Serie ? `${row.Serie}-` : ""}{row.Folio}<div style={{ fontSize: 9 }}>{row.IdDocumento}</div></td>
              <td style={right}>{row.NumParcialidad}</td><td style={right}>{money(row.ImpSaldoAnt)}</td><td style={right}>{money(row.ImpPagado)}</td><td style={right}>{money(row.ImpSaldoInsoluto)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <table style={{ width: "auto", marginLeft: "auto", marginTop: 8 }}>
        <tbody>
          {payment.ImpuestosP?.TrasladosP?.map(row => <Total key={`${row.ImpuestoP}${row.TasaOCuotaP}`} label={`${taxNames[row.ImpuestoP]} ${row.TasaOCuotaP ? percent(row.TasaOCuotaP) : "exento"} incluido (base ${money(row.BaseP)})`} value={money(row.ImporteP ?? "0")} />)}
          {payment.ImpuestosP?.RetencionesP?.map(row => <Total key={row.ImpuestoP} label={`${taxNames[row.ImpuestoP]} retenido`} value={`-${money(row.ImporteP)}`} />)}
          <Total label="Total pagado MXN" value={formatDecimal(payment.Monto, 2, "MXN")} strong />
        </tbody>
      </table>
      <SheetSeals stamp={stamp} />
    </article>
  );
}

export const paymentSide: StampSide<PrintablePayment> = {
  model: "invoicing.customerpayment", button: "Timbrar complemento", title: "Timbrar complemento de pago", done: "Complemento timbrado", failed: "El complemento no quedó timbrado",
  cancelled: "Complemento cancelado ante el SAT", valid: "El complemento sigue vigente",
  stamp: stampCustomerPayment, sync: syncComplementCancellation, xml: customerPaymentXml, receipt: customerPaymentReceipt, document: customerPaymentDocument, Sheet: PaymentSheet,
};
