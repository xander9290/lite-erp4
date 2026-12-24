"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState, useTransition, type ComponentType } from "react";
import { useFormContext, useFormState, useWatch } from "react-hook-form";
import { BadgeCheck, FileDown, Printer, RefreshCw } from "lucide-react";
import { useAlerts } from "@/components/ui/alerts/AlertProvider";
import PrintDocument from "@/components/ui/print/PrintDocument";
import { modelRead } from "@/lib/modules/actions";
import { fiscalRegimes } from "@/modules/directory/lib/sat-catalogs";
import type { stampCustomerInvoice, syncInvoiceCancellation, customerInvoiceXml } from "../invoice-actions";
import type { Voucher } from "../lib/stamping-kinds";
import type { StampData } from "../lib/sw-sapien";
import { catalogLabel } from "../lib/sat-catalogs";

/** What each stamped document brings to the same buttons. */
export type StampSide<T> = Readonly<{
  model: string; button: string; title: string; done: string; failed: string; cancelled: string; valid: string;
  stamp: typeof stampCustomerInvoice; sync: typeof syncInvoiceCancellation; xml: typeof customerInvoiceXml; receipt: typeof customerInvoiceXml;
  document: (id: string) => Promise<{ ok: true; data: T } | { ok: false; error: string }>;
  Sheet: ComponentType<{ document: T }>;
}>;
const offline = { ok: false as const, error: "Sin conexión. Intenta nuevamente." };
const small = { fontSize: 8, overflowWrap: "anywhere" } as const;
export const right = { textAlign: "right" } as const;

/** Shows the record as the server left it: even a refused attempt changes its revision. */
function useReload(model: string) {
  const { reset } = useFormContext();
  return async (id: string) => {
    const record = await modelRead(model, id).catch(() => null);
    if (record?.ok && record.values) reset(record.values);
  };
}

/** Sends the saved document to the provider and shows the updated record. */
export function StampButton<T>({ side }: { side: StampSide<T> }) {
  const id = useWatch({ name: "id" }) as string;
  const reload = useReload(side.model), { isDirty } = useFormState();
  const alerts = useAlerts();
  const [busy, start] = useTransition();
  const run = () => start(async () => {
    if (!await alerts.confirm({ title: side.title, message: "Se enviará al SAT por medio de SW sapien y usará un timbre. ¿Continuar?" })) return;
    const result = await side.stamp(id).catch(() => ({ ok: false, message: `Sin conexión. Pulsa «${side.button}» de nuevo: no se duplica.` }));
    await reload(id);
    if (result.ok) await alerts.info({ title: side.done, message: result.message });
    else await alerts.error({ title: side.failed, message: result.message });
  });
  return (
    <button type="button" className="btn btn-sm btn-primary gap-1.5" disabled={busy || isDirty} title={isDirty ? "Guarda los cambios antes de timbrar." : undefined} onClick={run}>
      <BadgeCheck className="size-4" aria-hidden />{busy ? "Timbrando…" : side.button}
    </button>
  );
}

/** Follows a cancellation at the SAT. Right after requesting it, sends it without another click. */
export function CancellationButton<T>({ side }: { side: StampSide<T> }) {
  const [id, stampState] = useWatch({ name: ["id", "stampState"] }) as string[];
  const reload = useReload(side.model), { isDirty } = useFormState();
  const alerts = useAlerts();
  const [busy, start] = useTransition();
  const run = () => start(async () => {
    const result = await side.sync(id).catch(() => ({ status: "error" as const, message: "Sin conexión. Pulsa «Consultar SAT» de nuevo." }));
    await reload(id);
    if (result.status === "cancelled") await alerts.info({ title: side.cancelled, message: result.message });
    else if (result.status === "pending") await alerts.info({ title: "Cancelación en proceso", message: result.message });
    else await alerts.error({ title: result.status === "refused" ? side.valid : "No se pudo consultar", message: result.message });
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

/** XML and printed version of a stamped document. */
export function StampedDocument<T>({ side }: { side: StampSide<T> }) {
  const [id, stampState] = useWatch({ name: ["id", "stampState"] }) as string[];
  const [document, setDocument] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const done = useCallback(() => setDocument(null), []);
  const download = (read: typeof side.xml) => start(async () => {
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
    const result = await side.document(id).catch(() => offline);
    if (result.ok) setDocument(result.data); else setError(result.error);
  });
  return (
    <>
      <button type="button" className="btn btn-sm btn-soft gap-1.5" disabled={busy} onClick={() => download(side.xml)}><FileDown className="size-4" aria-hidden />XML</button>
      {stampState === "cancelled" && <button type="button" className="btn btn-sm btn-soft gap-1.5" disabled={busy} onClick={() => download(side.receipt)}><FileDown className="size-4" aria-hidden />Acuse</button>}
      <button type="button" className="btn btn-sm btn-soft gap-1.5" disabled={busy} onClick={print}><Printer className="size-4" aria-hidden />Imprimir</button>
      {error && <span role="alert" className="text-xs text-error">{error}</span>}
      {document && <PrintDocument onDone={done}><side.Sheet document={document} /></PrintDocument>}
    </>
  );
}

type Printed = Readonly<{ name: string; uuid: string; test: boolean; cancelled: boolean; voucher: Voucher }>;
/** Issuer, folio and warnings at the top of every printed voucher. */
export function SheetHeader({ document: { name, uuid, test, cancelled, voucher }, title, type }: { document: Printed; title: string; type: string }) {
  const { Emisor: issuer } = voucher;
  return (
    <>
      <header style={{ display: "flex", justifyContent: "space-between", gap: 16, borderBottom: "2px solid #000", paddingBottom: 6, marginBottom: 10 }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: 700 }}>{issuer.Nombre}</div>
          <div>RFC: {issuer.Rfc}</div>
          <div>{catalogLabel(fiscalRegimes, issuer.RegimenFiscal)}</div>
          <div>Lugar de expedición: {voucher.LugarExpedicion}</div>
        </div>
        <div style={right}>
          <div style={{ fontSize: 16, fontWeight: 700 }}>{title} {name}</div>
          <div>{type === "I · Ingreso" ? "Emitida" : "Emitido"}: {voucher.Fecha.replace("T", " ")}</div>
          <div>Folio fiscal: {uuid}</div>
          <div>{type} · CFDI {voucher.Version}</div>
        </div>
      </header>
      {cancelled && <p style={{ border: "2px solid #000", padding: 6, marginBottom: 10, fontWeight: 700, textAlign: "center" }}>{type === "I · Ingreso" ? "CANCELADA" : "CANCELADO"} ANTE EL SAT</p>}
      {test && <p style={{ border: "1.5px solid #000", padding: 6, marginBottom: 10, fontWeight: 700, textAlign: "center" }}>AMBIENTE DE PRUEBAS · SIN VALIDEZ FISCAL</p>}
    </>
  );
}

/** QR and seals, as the provider returned them. */
export function SheetSeals({ stamp }: { stamp: StampData }) {
  return (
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
  );
}

export function Total({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return <tr style={strong ? { fontWeight: 700 } : undefined}><td style={{ border: "none", paddingRight: 16 }}>{label}</td><td style={{ border: "none", textAlign: "right" }}>{value}</td></tr>;
}
