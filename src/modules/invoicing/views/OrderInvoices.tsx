"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useWatch } from "react-hook-form";
import { useFormNavigation } from "@/components/ui/form/FormNavigationProvider";
import NotebookPage from "@/components/ui/form/NotebookPage";
import { Inserter } from "@/components/ui/form/insertions/Insertions";
import { loadOrderInvoices } from "../invoice-actions";

type Result = Awaited<ReturnType<typeof loadOrderInvoices>>;
const states: Record<string, string> = { draft: "Borrador", confirmed: "Confirmada", cancelled: "Cancelada" };
const day = (value: string) => value ? value.split("-").reverse().join("/") : "";

/** Facturación adds its page to the purchase order; Compras does not know about invoices. */
export default function OrderInvoices() {
  const state = useWatch({ name: "state" });
  if (state !== "partial" && state !== "received") return null;
  return (
    <Inserter target="notebook:orderInfo" position="inside">
      <NotebookPage name="invoices" label="Facturas" className="p-2">
        <Invoices />
      </NotebookPage>
    </Inserter>
  );
}

function Invoices() {
  const id = useWatch({ name: "id" }) as string | undefined;
  const revision = useWatch({ name: "revision" });
  const router = useRouter(), pathname = usePathname(), navigation = useFormNavigation();
  const [result, setResult] = useState<Result | null>(null);
  useEffect(() => {
    if (!id) return;
    let current = true;
    void loadOrderInvoices(id).then(value => { if (current) setResult(value); })
      .catch(() => { if (current) setResult({ ok: false, error: "Sin conexión. Intenta nuevamente." }); });
    return () => { current = false; };
  }, [id, revision]);
  const go = (href: string) => { void navigation.run(() => router.push(`${href}${href.includes("?") ? "&" : "?"}${new URLSearchParams({ returnTo: pathname })}`)); };
  if (!result) return <p role="status" className="text-sm">Consultando…</p>;
  if (!result.ok) return <p role="alert" className="text-sm text-error">{result.error}</p>;
  if (!result.data) return <p className="text-sm text-base-content/70">No tienes acceso a las facturas de proveedor.</p>;
  const { invoices, createHref } = result.data;
  return (
    <div className="space-y-2">
      {invoices.length ? (
        <ul className="divide-y divide-base-300">
          {invoices.map(invoice => (
            <li key={invoice.id} className="flex flex-wrap items-center gap-3 py-1.5 text-sm">
              <button type="button" className="link link-primary" onClick={() => go(invoice.href)}>{invoice.name}</button>
              <span>Factura {invoice.supplierFolio}</span>
              <span className="text-base-content/70">{day(invoice.invoiceDate)}</span>
              <span className="badge badge-sm">{states[invoice.state] ?? invoice.state}</span>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-base-content/70">Todavía no hay facturas de esta orden.</p>}
      {createHref && <button type="button" className="btn btn-sm btn-primary" onClick={() => go(createHref)}>Registrar factura</button>}
    </div>
  );
}
