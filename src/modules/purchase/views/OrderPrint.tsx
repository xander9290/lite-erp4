"use client";

import { useCallback, useState, useTransition } from "react";
import { useFormState, useWatch } from "react-hook-form";
import { Printer } from "lucide-react";
import PrintDocument from "@/components/ui/print/PrintDocument";
import { formatDecimal, formatSignificant } from "@/lib/orm/decimal";
import { purchaseOrderDocument } from "../order-actions";

type Document = Extract<Awaited<ReturnType<typeof purchaseOrderDocument>>, { ok: true }>["data"];

const states: Record<string, string> = { draft: "Borrador", submitted: "Por autorizar", confirmed: "Confirmada", partial: "Recibida parcial", received: "Recibida", cancelled: "Cancelada" };
const money = (value: string) => formatDecimal(value || "0", 2);
const day = (value: string) => value ? value.slice(0, 10).split("-").reverse().join("/") : "";

/** Prints what is saved; unsaved changes would not match the paper. */
export default function OrderPrint() {
  const id = useWatch({ name: "id" }) as string | undefined;
  const { isDirty } = useFormState();
  const [document, setDocument] = useState<Document | null>(null);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const done = useCallback(() => setDocument(null), []);
  if (!id) return null;
  return (
    <>
      <button type="button" className="btn btn-sm btn-soft gap-1.5" disabled={busy || isDirty} title={isDirty ? "Guarda los cambios para imprimir." : undefined}
        onClick={() => start(async () => {
          setError("");
          const result = await purchaseOrderDocument(id).catch(() => ({ ok: false as const, error: "Sin conexión. Intenta nuevamente." }));
          if (result.ok) setDocument(result.data); else setError(result.error);
        })}>
        <Printer className="size-4" aria-hidden />{busy ? "Preparando…" : "Imprimir"}
      </button>
      {error && <span role="alert" className="text-xs text-error">{error}</span>}
      {document && <PrintDocument onDone={done}><OrderSheet document={document} /></PrintDocument>}
    </>
  );
}

function OrderSheet({ document: order }: { document: Document }) {
  const official = ["confirmed", "partial", "received"].includes(order.state);
  return (
    <article>
      <header style={{ display: "flex", justifyContent: "space-between", gap: 16, borderBottom: "2px solid #000", paddingBottom: 6, marginBottom: 10 }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: 700 }}>{order.company}</div>
          {order.branchCode && <div>Sucursal {order.branchCode}</div>}
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 16, fontWeight: 700 }}>Orden de compra</div>
          <div style={{ fontSize: 14 }}>{order.name}</div>
          <div>{states[order.state] ?? order.state}</div>
        </div>
      </header>
      {!official && <p style={{ border: "1.5px solid #000", padding: 6, marginBottom: 10, fontWeight: 700, textAlign: "center" }}>
        {order.state === "cancelled" ? "ORDEN CANCELADA · SIN VALIDEZ" : "DOCUMENTO NO CONFIRMADO · NO ES UN PEDIDO VÁLIDO"}
      </p>}
      <section style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 10 }}>
        <dl>
          <dt style={{ fontWeight: 600 }}>Proveedor</dt>
          <dd>{order.supplier.name}</dd>
          {order.supplier.vat && <dd>RFC: {order.supplier.vat}</dd>}
          {order.supplier.phones && <dd>Tel.: {order.supplier.phones}</dd>}
          {order.supplier.emails && <dd>{order.supplier.emails}</dd>}
        </dl>
        <dl>
          <Item label="Entregar en" value={order.warehouse} />
          <Item label="Fecha esperada" value={day(order.expectedDate)} />
          <Item label="Confirmada el" value={day(order.confirmedAt)} />
          <Item label="Referencia del proveedor" value={order.supplierReference} />
          <Item label="Términos de pago" value={order.paymentTerms ? `${order.paymentTerms}${order.paymentDays ? ` · ${order.paymentDays} días` : ""}` : "Contado"} />
        </dl>
      </section>
      <table>
        <thead>
          <tr>
            <th>Clave</th><th>Producto</th><th>Empaque</th>
            <th style={{ textAlign: "right" }}>Cantidad</th><th style={{ textAlign: "right" }}>Total en UdM</th>
            {order.prices && <><th style={{ textAlign: "right" }}>Precio</th><th style={{ textAlign: "right" }}>Desc. %</th><th style={{ textAlign: "right" }}>Importe</th></>}
          </tr>
        </thead>
        <tbody>
          {order.lines.map((line, index) => (
            <tr key={index}>
              <td>{line.sku}</td>
              <td>{line.product}</td>
              <td>{line.packaging ? `${line.packaging} (${formatSignificant(line.packagingQuantity)} ${line.unit})` : "—"}</td>
              <td style={{ textAlign: "right" }}>{formatSignificant(line.quantity)}</td>
              <td style={{ textAlign: "right" }}>{formatSignificant(line.baseQuantity)} {line.unit}</td>
              {order.prices && <>
                <td style={{ textAlign: "right" }}>{money(line.unitPrice ?? "")}</td>
                <td style={{ textAlign: "right" }}>{formatSignificant(line.discount ?? "0")}</td>
                <td style={{ textAlign: "right" }}>{money(line.subtotal ?? "")}</td>
              </>}
            </tr>
          ))}
        </tbody>
      </table>
      {order.totals && (
        <table style={{ width: "auto", marginLeft: "auto", marginTop: 8 }}>
          <tbody>
            <Total label="Subtotal" value={money(order.totals.subtotal)} />
            <Total label={order.applyTaxes ? "Impuestos" : "Impuestos (no aplicados)"} value={money(order.totals.taxTotal)} />
            {order.totals.withheldTotal !== "0.00" && <Total label="Retenciones" value={`-${money(order.totals.withheldTotal)}`} />}
            <Total label="Total MXN" value={formatDecimal(order.totals.total || "0", 2, "MXN")} strong />
          </tbody>
        </table>
      )}
      {order.payments.length > 0 && (
        <section style={{ marginTop: 10 }}>
          <div style={{ fontWeight: 600 }}>Condiciones de pago (opciones para el total)</div>
          {order.payments.map((payment, index) => <div key={index}>{payment.name}{payment.dueDate ? ` · vence ${day(payment.dueDate)}` : ""} · {formatDecimal(payment.amount || "0", 2, "MXN")}</div>)}
        </section>
      )}
      {order.notes && <section style={{ marginTop: 10 }}><div style={{ fontWeight: 600 }}>Notas</div><p style={{ whiteSpace: "pre-wrap" }}>{order.notes}</p></section>}
      <footer style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 48, marginTop: 48 }}>
        <div style={{ borderTop: "1px solid #000", textAlign: "center", paddingTop: 4 }}>Autorizó</div>
        <div style={{ borderTop: "1px solid #000", textAlign: "center", paddingTop: 4 }}>Recibió el proveedor</div>
      </footer>
    </article>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return <div style={{ display: "flex", gap: 6 }}><dt style={{ fontWeight: 600 }}>{label}:</dt><dd>{value}</dd></div>;
}

function Total({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return <tr style={strong ? { fontWeight: 700 } : undefined}><td style={{ border: "none", paddingRight: 16 }}>{label}</td><td style={{ border: "none", textAlign: "right" }}>{value}</td></tr>;
}
