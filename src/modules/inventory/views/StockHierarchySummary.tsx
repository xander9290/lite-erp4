"use client";
import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import FormLayout from "@/components/ui/form/FormLayout";
import FieldMany2One from "@/components/ui/form/FieldMany2One";
import FieldText from "@/components/ui/form/FieldText";
import { Fields } from "@/lib/orm/fields";
import { modelLookup } from "@/lib/modules/actions";
import { QuantityText } from "@/modules/product/components/FieldQuantity";
import { loadStockHierarchy, stockHierarchyLocationLookup } from "../stock-summary-actions";
import type { StockHierarchyQuery, StockHierarchyRow } from "../lib/stock-hierarchy";
import type { ModelLookupRequest } from "@/lib/many2one/model-lookup";

const filters = z.strictObject({ warehouseId: z.string().min(1, "Selecciona un almacén."), locationId: z.string().nullable(), query: z.string().trim().max(120) });
const columns = [["quantity", "Físico"], ["availableQuantity", "Disponible"], ["receivingQuantity", "En revisión"], ["quarantineQuantity", "Cuarentena"]] as const;
type Result = Awaited<ReturnType<typeof loadStockHierarchy>>;

export default function StockHierarchySummary() {
  const methods = useForm<z.infer<typeof filters>>({ resolver: zodResolver(filters), defaultValues: { warehouseId: "", locationId: null, query: "" } });
  const warehouseId = useWatch({ control: methods.control, name: "warehouseId" });
  const [request, setRequest] = useState<StockHierarchyQuery | null>(null);
  const [response, setResponse] = useState<{ key: string; result: Result } | null>(null);
  const [refresh, setRefresh] = useState(0);
  const key = JSON.stringify([request, refresh]);
  const result = response?.key === key ? response.result : null;
  const loading = Boolean(request && !result);
  const model = useMemo(() => ({ fields: {
    warehouseId: Fields.Many2one("InventoryWarehouse", { label: "Almacén", required: true }),
    locationId: Fields.Many2one("InventoryLocation", { label: "Ubicación principal" }),
    query: Fields.Text({ label: "Producto / SKU", maxLength: 120 }),
  }, lookups: { warehouseId: (query: ModelLookupRequest) => modelLookup("inventory.warehouse", query), locationId: (query: ModelLookupRequest) => stockHierarchyLocationLookup(warehouseId, query) } }), [warehouseId]);
  useEffect(() => {
    if (!request) return;
    let current = true;
    void loadStockHierarchy(request).then(result => { if (current) setResponse({ key, result }); }).catch(() => { if (current) setResponse({ key, result: { ok: false, error: "No se pudo consultar. Intenta nuevamente." } }); });
    return () => { current = false; };
  }, [request, key]);
  const changeMode = (mode: "summary" | "detail") => { void methods.handleSubmit(values => setRequest({ ...values, mode, page: 1, pageSize: 25 }))(); };
  const data = result?.ok ? result.data : null;
  return <section className="min-w-0 space-y-3">
    <h2 className="text-lg font-semibold">Existencias por ubicación principal</h2>
    <FormLayout methods={methods} model={model} density="compact" contentClassName="grid grid-cols-1 items-end gap-3 lg:grid-cols-2" onSubmit={values => setRequest({ ...values, mode: request?.mode ?? "summary", page: 1, pageSize: 25 })}>
      <FieldMany2One name="warehouseId" direction="inline" onChange={() => methods.setValue("locationId", null)} />
      <FieldMany2One name="locationId" direction="inline" disabled={!warehouseId} />
      <FieldText name="query" direction="inline" />
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="btn btn-primary btn-sm" disabled={loading}>Consultar</button>
        <button type="button" className="btn btn-soft btn-sm" disabled={!request || loading} onClick={() => setRefresh(value => value + 1)}>Actualizar</button>
      </div>
    </FormLayout>
    <p className="text-sm text-base-content/65">Sin ubicación seleccionada se consulta todo el almacén. El resumen suma cada saldo una sola vez, por producto y unidad; Agrupación no tiene stock propio. Incluye ubicaciones inactivas que conservan existencias. Las previsiones no se incluyen en este resumen físico.</p>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Presentación de la consulta">
      <button type="button" className={`btn btn-sm ${request?.mode !== "detail" ? "btn-primary" : "btn-soft"}`} aria-pressed={request?.mode !== "detail"} disabled={loading} onClick={() => changeMode("summary")}>Resumen</button>
      <button type="button" className={`btn btn-sm ${request?.mode === "detail" ? "btn-primary" : "btn-soft"}`} aria-pressed={request?.mode === "detail"} disabled={loading} onClick={() => changeMode("detail")}>Detalle de ubicaciones</button>
    </div>
    {loading && <p role="status">Consultando existencias…</p>}
    {result && !result.ok && <p role="alert" className="text-error">{result.error}</p>}
    {data && <>
      <p className="text-sm font-medium">{data.warehouse} · {data.location ?? "Almacén completo"}</p>
      <div className="overflow-x-auto rounded-box border border-base-300">
        <table className="table table-sm"><caption className="sr-only">{data.mode === "summary" ? "Resumen por producto de la ubicación y sus descendientes" : "Saldos de cada ubicación exacta"}</caption>
          <thead><tr><th scope="col">Producto</th><th scope="col">UdM</th>{data.mode === "detail" && <th scope="col">Ubicación</th>}{columns.map(([field, label]) => <th scope="col" className="text-right" key={field}>{label}</th>)}</tr></thead>
          <tbody>{data.rows.map((row: StockHierarchyRow) => <tr key={row.id}><td>{row.product}</td><td>{row.unit}</td>{data.mode === "detail" && <td>{row.location}</td>}{columns.map(([field]) => <td key={field} className="text-right tabular-nums"><QuantityText value={row[field]} uomId={row.uomId} /></td>)}</tr>)}
            {!data.rows.length && <tr><td colSpan={data.mode === "detail" ? 7 : 6} className="py-6 text-center text-base-content/60">No hay existencias para estos filtros.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span>{data.total} {data.mode === "summary" ? "productos" : "saldos"} · Página {data.page} de {Math.max(1, Math.ceil(data.total / data.pageSize))}</span>
        <div className="flex gap-2"><button type="button" className="btn btn-soft btn-sm" disabled={loading || data.page <= 1} onClick={() => setRequest(current => current && ({ ...current, page: data.page - 1 }))}>Anterior</button><button type="button" className="btn btn-soft btn-sm" disabled={loading || data.page * data.pageSize >= data.total} onClick={() => setRequest(current => current && ({ ...current, page: data.page + 1 }))}>Siguiente</button></div>
      </div>
    </>}
  </section>;
}
