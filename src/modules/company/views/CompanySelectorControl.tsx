"use client";

import { useRef, useState } from "react";
import { BuildingComplex, ChevronDown } from "lucide-react";
import { useFormNavigation } from "@/components/ui/form/FormNavigationProvider";
import type { CompanySessionState } from "@/lib/company/types";
import { changeCompany } from "../actions";

export default function CompanySelectorControl({ company, choices }: CompanySessionState) {
  const guard = useFormNavigation();
  const busy = useRef(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function select(id: string) {
    if (!id || id === company?.id || busy.current) return;
    busy.current = true;
    setSaving(true);
    setError("");
    try {
      await guard.run(async () => {
        const result = await changeCompany(id);
        if (!result.ok) throw new Error(result.error);
        // A full navigation clears mounted forms, lookups and list caches of the previous company.
        window.location.reload();
      });
    } catch (error) { setError(error instanceof Error ? error.message : "No se pudo cambiar de empresa. Intenta nuevamente."); }
    finally { busy.current = false; setSaving(false); }
  }
  if (!choices.length) return <span role="img" aria-label="Sin sucursales asignadas" title="Sin sucursales asignadas" className="inline-flex size-8 shrink-0 items-center justify-center text-primary">
    <BuildingComplex size={20} aria-hidden="true" />
  </span>;
  const selected = choices.find(choice => choice.id === company?.id);
  const locked = saving || choices.length <= 1;
  return <div className="flex min-w-0 max-w-64 flex-col gap-1">
    <div title={selected ? `${selected.name} — ${selected.parentName}` : "Selecciona una empresa"}
      className="relative inline-flex h-8 shrink-0 items-center gap-2 self-start rounded-md px-2 text-primary focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary">
      <BuildingComplex size={20} aria-hidden="true" className="shrink-0" />
      {selected && <span aria-hidden="true" className="whitespace-nowrap text-sm font-medium">{selected.code}</span>}
      {choices.length > 1 && <ChevronDown size={14} aria-hidden="true" className="shrink-0" />}
      <select aria-label="Empresa activa (sucursal)" autoComplete="off" className={`absolute inset-0 h-full w-full opacity-0 ${locked ? "cursor-default" : "cursor-pointer"}`} value={company?.id ?? ""}
        disabled={locked} onChange={event => void select(event.target.value)}>
        <option value="" disabled>Selecciona una empresa</option>
        {choices.map(choice => <option key={choice.id} value={choice.id}>{choice.code} · {choice.name} — {choice.parentName}</option>)}
      </select>
    </div>
    {saving && <span role="status" className="text-xs">Cambiando empresa…</span>}
    {error && <span role="alert" className="text-xs text-error">{error}</span>}
  </div>;
}
