"use client";
import { useState, useTransition } from "react";
import { createFromReplenishmentSource, type loadReplenishmentSuggestion } from "../replenishment-actions";

type Snapshot = Extract<Awaited<ReturnType<typeof loadReplenishmentSuggestion>>, { ok: true }>["data"];
type Source = Snapshot["sources"][number];

/** Commitments of a supplying module (Compras) and, when allowed, a draft for the shortage. */
export default function ReplenishmentSource({ id, source, remaining, go, update }: {
  id: string; source: Source; remaining: string;
  go: (href: string) => void; update: (data: Snapshot) => void;
}) {
  const [busy, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState("");
  const [error, setError] = useState("");
  const [createdHref, setCreatedHref] = useState("");
  const create = source.create;
  if (!source.note && !source.drafts.length && !create && !source.documents.length) return null;
  return <div className="space-y-2 border-t border-base-300 pt-3">
    {source.note && <p className="text-xs text-warning">{source.note}</p>}
    {source.drafts.length > 0 && <div className="flex flex-wrap gap-2">{source.drafts.map(draft => <button key={draft.id} type="button" className="btn btn-soft btn-sm" onClick={() => go(draft.href)}>Continuar borrador {draft.name}</button>)}</div>}
    {create && !source.drafts.length && remaining !== "0.000000" && !createdHref && (!open
      ? <button type="button" className="btn btn-primary btn-sm" onClick={() => setOpen(true)}>{create.label}</button>
      : !create.choices.length ? <p className="text-sm">{create.empty}</p> : <div className="space-y-2">
        <label className="flex flex-col gap-1 text-sm">{create.choiceLabel}
          <select className="select w-full" value={choice} disabled={busy} autoComplete="off" onChange={event => setChoice(event.target.value)}>
            <option value="">Seleccionar…</option>
            {create.choices.map(item => <option key={item.id} value={item.id}>{item.detail ? `${item.name} · ${item.detail}` : item.name}</option>)}
          </select>
        </label>
        <button type="button" className="btn btn-primary btn-sm" disabled={busy || !choice} onClick={() => start(async () => {
          setError("");
          try {
            const result = await createFromReplenishmentSource(id, source.key, choice);
            if (!result.ok) { setError(result.error); return; }
            if (result.data.kind === "covered") { update(result.data.snapshot); return; }
            setCreatedHref(result.data.href);
            go(result.data.href);
          } catch { setError("No se pudo preparar el borrador. Actualiza la sugerencia e intenta nuevamente."); }
        })}>{busy ? "Revalidando…" : "Preparar borrador"}</button>
      </div>)}
    {createdHref && <button type="button" className="btn btn-soft btn-sm" onClick={() => go(createdHref)}>Abrir borrador preparado</button>}
    {!!source.documents.length && <details><summary className="cursor-pointer text-sm text-primary">Ver documentos abiertos</summary><div className="mt-2 flex flex-wrap gap-2">{source.documents.map(document => <button type="button" key={document.id} className="btn btn-ghost btn-sm" onClick={() => go(document.href)}>{document.name}</button>)}</div></details>}
    {error && <p role="alert" className="text-sm text-error">{error}</p>}
  </div>;
}
