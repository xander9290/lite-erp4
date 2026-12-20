"use client";
import { useState } from "react";
import StockHierarchySummary from "./StockHierarchySummary";
import ModelCollection from "@/components/modules/ModelCollection";
import { quantityColumns } from "@/modules/product/components/FieldQuantity";
import type { ModelClientConfig } from "@/lib/modules/config";

/* Stable reference: the list does not rebuild its cells on each render. */
const quantities = quantityColumns("quantity", "availableQuantity", "receivingQuantity", "quarantineQuantity", "incoming", "outgoing", "forecast", "availableForecast");

export default function StockList({ config }: { config: ModelClientConfig }) {
  const [summary, setSummary] = useState(false);
  return <div className="min-w-0 space-y-3">
    <div className="flex flex-wrap gap-2" role="group" aria-label="Consulta de existencias">
      <button type="button" className={`btn btn-sm ${!summary ? "btn-primary" : "btn-soft"}`} aria-pressed={!summary} onClick={() => setSummary(false)}>Por ubicación</button>
      <button type="button" className={`btn btn-sm ${summary ? "btn-primary" : "btn-soft"}`} aria-pressed={summary} onClick={() => setSummary(true)}>Por agrupación</button>
    </div>
    {summary ? <StockHierarchySummary /> : <ModelCollection config={config} view="list" renderCell={quantities} create={false} delete={false} columns={[{ field: "productId" }, { field: "locationId" }, { field: "quantity" }, { field: "availableQuantity" }, { field: "receivingQuantity" }, { field: "quarantineQuantity" }, { field: "incoming" }, { field: "outgoing" }, { field: "forecast" }, { field: "availableForecast" }]} />}
  </div>;
}
