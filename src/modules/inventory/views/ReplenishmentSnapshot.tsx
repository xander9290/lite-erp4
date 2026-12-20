"use client";
import { useEffect, useState, startTransition } from "react";
import { loadReplenishmentSuggestion } from "../replenishment-actions";
import { QuantityText } from "@/modules/product/components/FieldQuantity";
import ReplenishmentRequest from "./ReplenishmentRequest";
const labels = { unitName: "UdM", availableQuantity: "Disponible", receivingQuantity: "En recepción", incomingQuantity: "En camino", consideredQuantity: "Cantidad considerada", suggestedQuantity: "Reposición sugerida", suggestionStatus: "Situación" };
export default function ReplenishmentSnapshot({ id, productId }: { id?: string; productId: unknown }) {
  const [refresh, setRefresh] = useState(0);
  const [result, setResult] = useState<Awaited<ReturnType<typeof loadReplenishmentSuggestion>> | null>(null);
  useEffect(() => {
    if (!id) return;
    let current = true;
    startTransition(() => { void loadReplenishmentSuggestion(id).then(value => { if (current) setResult(value); }).catch(() => { if (current) setResult({ ok: false, error: "No se pudo consultar la sugerencia. Intenta nuevamente." }); }); });
    return () => { current = false; };
  }, [id, refresh]);
  if (!id) return <p>Guarda la regla para consultar su sugerencia.</p>;
  return <div className="space-y-3" aria-live="polite">
    <p className="text-sm text-base-content/70">Calculada con la regla guardada. Guarda tus cambios y actualiza para recalcular.</p>
    {!result ? <p>Consultando…</p> : !result.ok ? <p role="alert" className="text-error">{result.error}</p> : <dl className="space-y-2">{Object.entries(labels).map(([key, label]) => <div key={key} className="flex items-center gap-2"><dt className="w-28 shrink-0 text-sm">{label}</dt><dd className="min-w-0 text-sm">{key.endsWith("Quantity") ? <QuantityText value={result.data[key as keyof typeof labels]} productId={productId} /> : result.data[key as keyof typeof labels]}</dd></div>)}</dl>}
    {result?.ok && <ReplenishmentRequest productId={productId} key={`${id}:${refresh}`} id={id} data={result.data} update={data => setResult({ ok: true, data })} />}
    <button type="button" className="btn btn-soft btn-sm" onClick={() => { setResult(null); setRefresh(value => value + 1); }}>Actualizar sugerencia</button>
  </div>;
}
