"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Link2 } from "lucide-react";

export type FormRelatedItem = { name: string; label: string; count: number };

/** Navigation menu, available in read-only forms; it never submits or runs business actions. */
export default function FormRelatedMenu({ items, disabled = false, loading = false, error, onSelect, onRetry }: {
  items: readonly FormRelatedItem[]; disabled?: boolean; loading?: boolean; error?: string;
  onSelect: (name: string) => void; onRetry: () => void;
}) {
  const id = useId(), root = useRef<HTMLDivElement>(null), trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: Event) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", dismiss); document.addEventListener("focusin", dismiss);
    return () => { document.removeEventListener("pointerdown", dismiss); document.removeEventListener("focusin", dismiss); };
  }, [open]);
  const buttons = () => [...(root.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? [])];
  const close = () => { setOpen(false); trigger.current?.focus(); };
  return <div ref={root} className="dropdown dropdown-end max-w-full" onKeyDown={event => {
    if (disabled || loading) return;
    if (event.key === "Escape" && open) { event.preventDefault(); event.stopPropagation(); close(); }
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault(); setOpen(true);
      requestAnimationFrame(() => {
        const entries = buttons(), index = entries.indexOf(document.activeElement as HTMLButtonElement);
        const next = event.key === "Home" ? 0 : event.key === "End" ? entries.length - 1 : index < 0 ? event.key === "ArrowUp" ? entries.length - 1 : 0 : (index + (event.key === "ArrowUp" ? -1 : 1) + entries.length) % entries.length;
        entries[next]?.focus();
      });
    }
  }}>
    <button ref={trigger} type="button" disabled={disabled || loading} aria-haspopup="menu" aria-expanded={open && !disabled} aria-controls={id}
      className="btn btn-ghost btn-sm max-w-full gap-1.5" onClick={() => setOpen(value => !value)}>
      {loading ? <span className="loading loading-spinner loading-xs" aria-hidden="true" /> : <Link2 size={15} aria-hidden="true" />}
      <span className="whitespace-normal text-left">Accesos relacionados</span><ChevronDown size={14} aria-hidden="true" />
    </button>
    {open && !disabled && !loading && <ul id={id} role="menu" aria-label="Accesos relacionados" className="menu dropdown-content z-40 mt-2 w-full max-w-[calc(100vw-2rem)] rounded-xl border border-base-300 bg-base-100 p-1.5 shadow-lg">
      {error ? <li role="none"><p role="alert" className="text-sm text-error">{error}</p><button role="menuitem" type="button" onClick={() => { close(); onRetry(); }}>Reintentar</button></li>
        : items.map(item => <li key={item.name} role="none"><button role="menuitem" type="button" disabled={item.count === 0 || loading}
          className="flex justify-between gap-3 whitespace-normal py-2.5 text-sm disabled:opacity-50" onClick={() => { close(); onSelect(item.name); }}>
          <span className="min-w-0 break-words">{item.label}</span><span className="badge badge-sm badge-ghost shrink-0 tabular-nums">{item.count}</span>
        </button></li>)}
    </ul>}
  </div>;
}
