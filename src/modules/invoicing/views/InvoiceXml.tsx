"use client";

import { useRef, useState, useTransition } from "react";
import { useFormContext } from "react-hook-form";
import { FileCode } from "lucide-react";
import { formatDecimal } from "@/lib/orm/decimal";
import { readInvoiceXml } from "../invoice-actions";

const MAX_BYTES = 900_000;
type Message = { error: boolean; text: string; details?: readonly string[] };

/**
 * Optional: the supplier's XML fills folio, fiscal folio, date and total in the draft.
 * Nothing is saved until the user saves; the file itself is not kept.
 */
export default function InvoiceXml() {
  const { getValues, setValue } = useFormContext();
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const [busy, start] = useTransition();
  const read = (file: File | undefined) => start(async () => {
    if (!file) return;
    setMessage(null);
    const orderId = getValues("orderId") as string | null;
    if (!orderId) { setMessage({ error: true, text: "Selecciona primero la orden de compra." }); return; }
    if (file.size > MAX_BYTES) { setMessage({ error: true, text: "El XML supera 900 KB." }); return; }
    const xml = await file.text().catch(() => "");
    const result = await readInvoiceXml({ orderId, xml }).catch(() => ({ ok: false as const, error: "Sin conexión. Intenta nuevamente." }));
    if (!result.ok) { setMessage({ error: true, text: result.error }); return; }
    const { data } = result;
    const fill = { supplierFolio: data.supplierFolio, uuid: data.uuid, invoiceDate: data.invoiceDate, supplierTotal: data.supplierTotal };
    for (const [name, value] of Object.entries(fill)) if (value) setValue(name, value, { shouldDirty: true, shouldValidate: true });
    setMessage({
      error: false,
      text: `Datos tomados del XML de ${data.issuerName ?? data.issuerRfc} (${data.issuerRfc}), total ${formatDecimal(data.supplierTotal, 2, "MXN")}. Revisa y guarda.`,
      details: data.warnings,
    });
  });
  return (
    <div className="col-span-full flex min-w-0 flex-wrap items-center gap-2">
      <input ref={input} type="file" accept=".xml,text/xml,application/xml" className="hidden" aria-label="Archivo XML de la factura"
        onChange={event => { read(event.target.files?.[0]); event.target.value = ""; }} />
      <button type="button" className="btn btn-sm btn-soft gap-1.5" disabled={busy} onClick={() => input.current?.click()}>
        <FileCode className="size-4" aria-hidden="true" />{busy ? "Leyendo…" : "Leer XML del proveedor"}
      </button>
      {message && (
        <div role={message.error ? "alert" : "status"} className={`text-sm ${message.error ? "text-error" : ""}`}>
          <p>{message.text}</p>
          {message.details?.map(detail => <p key={detail} className="text-warning">{detail}</p>)}
        </div>
      )}
    </div>
  );
}
