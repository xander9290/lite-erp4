"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Moon, Sun } from "lucide-react";
import { appearances, appearanceTheme, type Appearance } from "@/lib/appearance/catalog";
import { useUserTheme } from "@/components/ui/UserTheme";

export default function AppearanceSettings() {
  const { appearance, selectAppearance, darkMode, canToggleMode, toggle, saving } = useUserTheme();
  const [message, setMessage] = useState("");
  function apply(id: Appearance) {
    const persisted = selectAppearance(id);
    setMessage(`${appearances.find(entry => entry.id === id)!.name} aplicada. ${persisted ? "La selección se conserva para tu usuario en este navegador." : "El navegador no permitió guardarla; se mantendrá en esta pestaña."}`);
  }
  return <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div><div className="text-xs text-base-content/60">Ajustes / Apariencia</div><h1 className="mt-1 text-2xl font-bold">Elige la apariencia de tu ERP</h1><p className="mt-2 max-w-2xl text-sm text-base-content/70">Compara las plantillas y aplícalas a todas tus pantallas. La selección es personal y se guarda en este navegador.</p></div>
        <button type="button" className="btn btn-soft btn-sm" onClick={toggle} disabled={saving || !canToggleMode} aria-pressed={darkMode} title={!canToggleMode ? "Esta plantilla sólo admite modo oscuro" : undefined}>{darkMode && canToggleMode ? <Sun size={16} /> : <Moon size={16} />}{!canToggleMode ? "Sólo modo oscuro" : darkMode ? "Cambiar a claro" : "Cambiar a oscuro"}</button>
      </header>
      <div className="grid gap-5 lg:grid-cols-2">
        {appearances.map(entry => <article key={entry.id} className={`min-w-0 overflow-hidden rounded-xl border ${appearance === entry.id ? "border-primary ring-1 ring-primary/20" : "border-base-300"}`}>
          <div data-theme={appearanceTheme(entry.id, darkMode)} className="bg-base-100 p-4 text-base-content sm:p-5" aria-label={`Vista previa de ${entry.name}`}>
            <div data-slot="preview-bar" className="mb-4 flex items-center justify-between border-b border-base-300 pb-3"><span className="text-sm font-semibold">Lite ERP · Inventario</span><span className="badge badge-soft badge-success">Recibido</span></div>
            <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-lg font-bold">Recepción de productos</h2><span className="btn btn-primary btn-sm pointer-events-none" aria-hidden="true">Guardar</span></div>
            <div className="mb-4 grid gap-3 sm:grid-cols-2"><label className="space-y-1 text-xs font-medium">Almacén<input className="input input-sm w-full" value="Bodega Central" readOnly autoComplete="off" tabIndex={-1} /></label><label className="space-y-1 text-xs font-medium">Referencia<input className="input input-sm w-full" value="Entrada de material eléctrico" readOnly autoComplete="off" tabIndex={-1} /></label></div>
            <div className="overflow-x-auto rounded-lg border border-base-300"><table className="table table-sm"><caption className="sr-only">Ejemplo de tabla de {entry.name}</caption><thead><tr><th scope="col">Producto</th><th scope="col" className="text-right">Cantidad</th><th scope="col">Ubicación</th></tr></thead><tbody><tr><td>Cable THW</td><td className="text-right">120</td><td>Estante eléctrico</td></tr><tr><td>Contacto doble</td><td className="text-right">24</td><td>Recepción</td></tr></tbody></table></div>
            <div className="mt-3 rounded-lg border border-info/25 bg-info/5 p-2.5 text-xs text-info">La mercancía sin regla permanece en Recepción.</div>
          </div>
          <div className="space-y-3 border-t border-base-300 bg-base-100 p-4 sm:p-5"><div className="flex items-center justify-between"><h2 className="font-semibold">{entry.name}</h2>{appearance === entry.id && <span className="flex items-center gap-1 text-xs font-medium text-primary"><Check size={14} />Activa</span>}</div><p className="text-sm text-base-content/70">{entry.description}</p><div className="flex flex-wrap items-center justify-between gap-3"><button type="button" className={`btn btn-sm ${appearance === entry.id ? "btn-soft" : "btn-primary"}`} disabled={appearance === entry.id || saving} onClick={() => apply(entry.id)}>{appearance === entry.id ? "Aplicada" : `Aplicar ${entry.name}`}</button><a className="link text-xs text-base-content/60" href={entry.reference} target="_blank" rel="noreferrer">Referencia Bootswatch</a></div></div>
        </article>)}
      </div>
      <p role="status" aria-live="polite" className="text-sm text-primary">{message || `Apariencia actual: ${appearances.find(entry => entry.id === appearance)!.name} · ${darkMode ? "Modo oscuro" : "Modo claro"}.`}</p>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-base-300 pt-4 text-xs text-base-content/60"><span>Plantillas inspiradas en Bootswatch. Cada plantilla indica sus modos disponibles; las exclusivamente oscuras desactivan el cambio a claro. Los controles y la densidad del ERP se conservan.</span><Link href="/erp" className="btn btn-ghost btn-sm">Ver en el ERP</Link></div>
    </div>
  </div>;
}
