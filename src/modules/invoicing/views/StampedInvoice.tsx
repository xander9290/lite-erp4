"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState, useTransition } from "react";
import { useFormContext, useFormState, useWatch } from "react-hook-form";
import { usePathname, useRouter } from "next/navigation";
import { BadgeCheck, FileDown, Printer, RefreshCw } from "lucide-react";
import { useAlerts } from "@/components/ui/alerts/AlertProvider";
import { useFormNavigation } from "@/components/ui/form/FormNavigationProvider";
import PrintDocument from "@/components/ui/print/PrintDocument";
import { modelRead } from "@/lib/modules/actions";
import { formatDecimal, formatSignificant } from "@/lib/orm/decimal";
import { cfdiUses, fiscalRegimes } from "@/modules/directory/lib/sat-catalogs";
import { customerInvoiceDocument, customerInvoiceReceipt, customerInvoiceXml, stampCustomerInvoice, syncInvoiceCancellation } from "../invoice-actions";
import type { PrintableCfdi } from "../lib/stamping";
import { catalogLabel, paymentForms } from "../lib/sat-catalogs";

const offline = { ok: false as const, error: "Sin conexión. Intenta nuevamente." };
const small = { fontSize: 8, overflowWrap: "anywhere" } as const;

/** Shows the record as the server left it: even a refused attempt changes its revision. */
function useReload() {
  const { reset } = useFormContext();
  return async (id: string) => {
    const record = await modelRead("invoicing.customerinvoice", id).catch(() => null);
    if (record?.ok && record.values) reset(record.values);
  };
}

/** Sends the saved invoice to the provider and shows the updated record. */
export function StampButton() {
  const id = useWatch({ name: "id" }) as string;
  const reload = useReload(), { isDirty } = useFormState();
  const alerts = useAlerts();
  const [busy, start] = useTransition();
  const run = () => start(async () => {
    if (!await alerts.confirm({ title: "Timbrar factura", message: "Se enviará al SAT por medio de SW sapien y usará un timbre. ¿Continuar?" })) return;
    const result = await stampCustomerInvoice(id).catch(() => ({ ok: false, message: "Sin conexión. Pulsa «Timbrar» de nuevo: no se duplica." }));
    await reload(id);
    if (result.ok) await alerts.info({ title: "Factura timbrada", message: result.message });
    else await alerts.error({ title: "La factura no quedó timbrada", message: result.message });
  });
  return (
    <button type="button" className="btn btn-sm btn-primary gap-1.5" disabled={busy || isDirty} title={isDirty ? "Guarda los cambios antes de timbrar." : undefined} onClick={run}>
      <BadgeCheck className="size-4" aria-hidden />{busy ? "Timbrando…" : "Timbrar"}
    </button>
  );
}

/** Follows a cancellation at the SAT. Right after requesting it, sends it without another click. */
export function CancellationButton() {
  const [id, stampState] = useWatch({ name: ["id", "stampState"] }) as string[];
  const reload = useReload(), { isDirty } = useFormState();
  const alerts = useAlerts();
  const [busy, start] = useTransition();
  const run = () => start(async () => {
    const result = await syncInvoiceCancellation(id).catch(() => ({ status: "error" as const, message: "Sin conexión. Pulsa «Consultar SAT» de nuevo." }));
    await reload(id);
    if (result.status === "cancelled") await alerts.info({ title: "Factura cancelada ante el SAT", message: result.message });
    else if (result.status === "pending") await alerts.info({ title: "Cancelación en proceso", message: result.message });
    else await alerts.error({ title: result.status === "refused" ? "La factura sigue vigente" : "No se pudo consultar", message: result.message });
  });
  const requested = useEffectEvent(run);
  const before = useRef({ id, stampState });
  useEffect(() => {
    const previous = before.current;
    before.current = { id, stampState };
    if (previous.id === id && previous.stampState === "stamped" && stampState === "cancelling") requested();
  }, [id, stampState]);
  if (stampState !== "cancelling") return null;
  return (
    <button type="button" className="btn btn-sm btn-primary gap-1.5" disabled={busy || isDirty} title={isDirty ? "Guarda los cambios antes de consultar." : undefined} onClick={run}>
      <RefreshCw className="size-4" aria-hidden />{busy ? "Consultando…" : "Consultar SAT"}
    </button>
  );
}

/** Starts the corrected invoice of the same order. */
export function ReplaceButton() {
  const [id, orderId] = useWatch({ name: ["id", "orderId"] }) as string[];
  const router = useRouter(), returnTo = usePathname(), navigation = useFormNavigation();
  const open = () => { void navigation.run(() => router.push(`/erp/invoicing/customerinvoice/nuevo?${new URLSearchParams({ default_orderId: orderId, default_replacesId: id, returnTo })}`)); };
  return <button type="button" className="btn btn-sm btn-soft" onClick={open}>Sustituir</button>;
}

/** XML and printed version of a stamped invoice. */
export function StampedDocument() {
  const [id, stampState] = useWatch({ name: ["id", "stampState"] }) as string[];
  const [document, setDocument] = useState<PrintableCfdi | null>(null);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const done = useCallback(() => setDocument(null), []);
  const download = (read: typeof customerInvoiceXml) => start(async () => {
    setError("");
    const result = await read(id).catch(() => offline);
    if (!result.ok) { setError(result.error); return; }
    const url = URL.createObjectURL(new Blob([result.data.xml], { type: "application/xml" }));
    const link = window.document.createElement("a");
    link.href = url; link.download = result.data.fileName; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  const print = () => start(async () => {
    setError("");
    const result = await customerInvoiceDocument(id).catch(() => offline);
    if (result.ok) setDocument(result.data); else setError(result.error);
  });
  return (
    <>
      <button type="button" className="btn btn-sm btn-soft gap-1.5" disabled={busy} onClick={() => download(customerInvoiceXml)}><FileDown className="size-4" aria-hidden />XML</button>
      {stampState === "cancelled" && <button type="button" className="btn btn-sm btn-soft gap-1.5" disabled={busy} onClick={() => download(customerInvoiceReceipt)}><FileDown className="size-4" aria-hidden />Acuse</button>}
      <button type="button" className="btn btn-sm btn-soft gap-1.5" disabled={busy} onClick={print}><Printer className="size-4" aria-hidden />Imprimir</button>
      {error && <span role="alert" className="text-xs text-error">{error}</span>}
      {document && <PrintDocument onDone={done}><InvoiceSheet document={document} /></PrintDocument>}
    </>
  );
}

function InvoiceSheet({ document: { name, uuid, test, cancelled, voucher, stamp, dueDate, taxTotal, withheldTotal } }: { document: PrintableCfdi }) {
  const { Emisor: issuer, Receptor: receiver } = voucher;
  const right = { textAlign: "right" } as const;
  return (
    <article>
      <header style={{ display: "flex", justifyContent: "space-between", gap: 16, borderBottom: "2px solid #000", paddingBottom: 6, marginBottom: 10 }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: 700 }}>{issuer.Nombre}</div>
          <div>RFC: {issuer.Rfc}</div>
          <div>{catalogLabel(fiscalRegimes, issuer.RegimenFiscal)}</div>
          <div>Lugar de expedición: {voucher.LugarExpedicion}</div>
        </div>
        <div style={right}>
          <div style={{ fontSize: 16, fontWeight: 700 }}>Factura {name}</div>
          <div>Emitida: {voucher.Fecha.replace("T", " ")}</div>
          <div>Folio fiscal: {uuid}</div>
          <div>I · Ingreso · CFDI {voucher.Version}</div>
        </div>
      </header>
      {cancelled && <p style={{ border: "2px solid #000", padding: 6, marginBottom: 10, fontWeight: 700, textAlign: "center" }}>CANCELADA ANTE EL SAT</p>}
      {test && <p style={{ border: "1.5px solid #000", padding: 6, marginBottom: 10, fontWeight: 700, textAlign: "center" }}>AMBIENTE DE PRUEBAS · SIN VALIDEZ FISCAL</p>}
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
      <footer style={{ display: "flex", gap: 12, marginTop: 14, breakInside: "avoid" }}>
        {/^[A-Za-z0-9+/=]+$/.test(stamp.qrCode ?? "") && (
          // eslint-disable-next-line @next/next/no-img-element -- Small inline image of the printed document.
          <img src={`data:image/png;base64,${stamp.qrCode}`} alt="Código QR del SAT" style={{ width: 110, height: 110, flexShrink: 0 }} />
        )}
        <div style={{ minWidth: 0 }}>
          <div>Certificado del emisor: {stamp.noCertificadoCFDI} · Certificado del SAT: {stamp.noCertificadoSAT} · Timbrado: {stamp.fechaTimbrado?.replace("T", " ")}</div>
          <p style={small}><strong>Sello digital del CFDI:</strong> {stamp.selloCFDI}</p>
          <p style={small}><strong>Sello del SAT:</strong> {stamp.selloSAT}</p>
          <p style={small}><strong>Cadena original del complemento de certificación:</strong> {stamp.cadenaOriginalSAT}</p>
          <div style={{ marginTop: 4, fontWeight: 600 }}>Este documento es una representación impresa de un CFDI.</div>
        </div>
      </footer>
    </article>
  );
}

function Total({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return <tr style={strong ? { fontWeight: 700 } : undefined}><td style={{ border: "none", paddingRight: 16 }}>{label}</td><td style={{ border: "none", textAlign: "right" }}>{value}</td></tr>;
}
