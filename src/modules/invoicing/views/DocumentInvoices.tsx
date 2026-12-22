"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useWatch } from "react-hook-form";
import { useFormNavigation } from "@/components/ui/form/FormNavigationProvider";
import type { InvoiceResult } from "../invoice-actions";

const states: Record<string, string> = { draft: "Borrador", confirmed: "Confirmada", cancelled: "Cancelada" };
const day = (value: string) => value ? value.split("-").reverse().join("/") : "";

/** Invoices of the order shown in the form, and the button that starts a new one. */
export default function DocumentInvoices({ load, createLabel, denied, empty }: { load: (id: string) => Promise<InvoiceResult>; createLabel: string; denied: string; empty: string }) {
  const id = useWatch({ name: "id" }) as string | undefined;
  const revision = useWatch({ name: "revision" });
  const router = useRouter(), pathname = usePathname(), navigation = useFormNavigation();
  const [result, setResult] = useState<InvoiceResult | null>(null);
  useEffect(() => {
    if (!id) return;
    let current = true;
    void load(id).then(value => { if (current) setResult(value); })
      .catch(() => { if (current) setResult({ ok: false, error: "Sin conexión. Intenta nuevamente." }); });
    return () => { current = false; };
  }, [id, revision, load]);
  const go = (href: string) => { void navigation.run(() => router.push(`${href}${href.includes("?") ? "&" : "?"}${new URLSearchParams({ returnTo: pathname })}`)); };
  if (!result) return <p role="status" className="text-sm">Consultando…</p>;
  if (!result.ok) return <p role="alert" className="text-sm text-error">{result.error}</p>;
  if (!result.data) return <p className="text-sm text-base-content/70">{denied}</p>;
  const { invoices, createHref } = result.data;
  return (
    <div className="space-y-2">
      {invoices.length ? (
        <ul className="divide-y divide-base-300">
          {invoices.map(invoice => (
            <li key={invoice.id} className="flex flex-wrap items-center gap-3 py-1.5 text-sm">
              <button type="button" className="link link-primary" onClick={() => go(invoice.href)}>{invoice.name}</button>
              {invoice.supplierFolio && <span>Factura {invoice.supplierFolio}</span>}
              <span className="text-base-content/70">{day(invoice.invoiceDate)}</span>
              <span className="badge badge-sm">{states[invoice.state] ?? invoice.state}</span>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-base-content/70">{empty}</p>}
      {createHref && <button type="button" className="btn btn-sm btn-primary" onClick={() => go(createHref)}>{createLabel}</button>}
    </div>
  );
}
