"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useFormNavigation } from "@/components/ui/form/FormNavigationProvider";
import { QuantityText } from "@/modules/product/components/FieldQuantity";
import { createRequestFromReplenishment, type loadReplenishmentSuggestion } from "../replenishment-actions";
import { transferRequestRoutingOptions } from "../request-actions";
import ReplenishmentSource from "./ReplenishmentSource";

type Snapshot = Extract<Awaited<ReturnType<typeof loadReplenishmentSuggestion>>, { ok: true }>["data"];
export default function ReplenishmentRequest({ id, productId, data, update }: { id: string; productId: unknown; data: Snapshot; update: (data: Snapshot) => void }) {
  const router = useRouter(), navigation = useFormNavigation();
  const [busy, start] = useTransition();
  const [suppliers, setSuppliers] = useState<{ id: string; name: string }[] | null>(null);
  const [supplier, setSupplier] = useState("");
  const [error, setError] = useState("");
  const [createdHref, setCreatedHref] = useState("");
  const go = (href: string) => { void navigation.run(() => router.push(href)); };
  return <div className="space-y-3">
    <dl className="space-y-2">
      <div><dt className="text-sm text-base-content/70">Cubierto por solicitudes</dt><dd><QuantityText value={data.coveredQuantity} productId={productId} /></dd></div>
      {data.sources.map(source => source.coveredQuantity !== null && <div key={source.key}><dt className="text-sm text-base-content/70">{source.label}</dt><dd><QuantityText value={source.coveredQuantity} productId={productId} /></dd></div>)}
      <div><dt className="text-sm text-base-content/70">Falta cubrir</dt><dd className="font-semibold"><QuantityText value={data.remainingQuantity} productId={productId} /></dd></div>
    </dl>
    <p className="text-xs text-base-content/60">Lo enviado ya cuenta en camino. Solicitudes y órdenes por autorizar o por recibir cubren la necesidad; los borradores no. Cada acción prepara un borrador que deberás revisar.</p>
    {data.drafts.length > 0 ? <div className="flex flex-wrap gap-2">{data.drafts.map(draft => <button key={draft.id} type="button" className="btn btn-soft btn-sm" onClick={() => go(draft.href)}>Continuar borrador {draft.name}</button>)}</div>
      : data.canCreate && data.remainingQuantity !== "0.000000" && !createdHref && <>
        {!suppliers ? <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => start(async () => {
          setError("");
          try { const result = await transferRequestRoutingOptions(); if (!result.ok) { setError(result.error); return; } setSuppliers(result.data.suppliers); }
          catch { setError("No se pudieron consultar las sucursales. Intenta nuevamente."); }
        })}>Crear solicitud</button> : <div className="space-y-2">
          <label className="flex flex-col gap-1 text-sm">Sucursal abastecedora
            <select className="select w-full" value={supplier} disabled={busy} autoComplete="off" onChange={event => setSupplier(event.target.value)}>
              <option value="">Seleccionar…</option>{suppliers.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          {!suppliers.length && <p>No hay sucursales abastecedoras activas disponibles.</p>}
          <button type="button" className="btn btn-primary btn-sm" disabled={busy || !supplier} onClick={() => start(async () => {
            setError("");
            try {
              const result = await createRequestFromReplenishment(id, supplier);
              if (!result.ok) { setError(result.error); return; }
              if (result.data.kind === "covered") { update(result.data.snapshot); return; }
              setCreatedHref(result.data.href);
              go(result.data.href);
            } catch { setError("No se pudo preparar la solicitud. Actualiza la sugerencia e intenta nuevamente."); }
          })}>{busy ? "Revalidando…" : "Preparar borrador"}</button>
        </div>}
      </>}
    {createdHref && <button type="button" className="btn btn-soft btn-sm" onClick={() => go(createdHref)}>Abrir borrador preparado</button>}
    {!!data.requests.length && <details><summary className="cursor-pointer text-sm text-primary">Ver solicitudes abiertas</summary><div className="mt-2 flex flex-wrap gap-2">{data.requests.map(request => <button type="button" key={request.id} className="btn btn-ghost btn-sm" onClick={() => go(request.href)}>{request.name}</button>)}</div></details>}
    {error && <p role="alert" className="text-sm text-error">{error}</p>}
    {data.sources.map(source => <ReplenishmentSource key={source.key} id={id} source={source} remaining={data.remainingQuantity} go={go} update={update} />)}
  </div>;
}
