"use client";
import ModelCollection from "@/components/modules/ModelCollection";
import { quantityColumns } from "@/modules/product/components/FieldQuantity";
import ReplenishmentRequestCell from "./ReplenishmentRequestCell";
import type { ModelClientConfig } from "@/lib/modules/config";

/* Stable reference: the list does not rebuild its cells on each render. */
const quantities = quantityColumns("minimumQuantity", "maximumQuantity", "availableQuantity", "incomingQuantity");

export default function ReplenishmentList({ config }: { config: ModelClientConfig }) {
  return <div className="space-y-3">
    <p className="text-sm text-base-content/70">Revisa la sugerencia y lo ya cubierto por solicitudes y compras antes de reponer. Cada acción prepara un borrador por el faltante o continúa el existente; no envía documentos ni mueve inventario.</p>
    <ModelCollection config={config} view="list" create={false} delete={false} renderCell={(record, column) => column.field === "suggestedQuantity" ? <ReplenishmentRequestCell id={record.id} quantity={record.suggestedQuantity} productId={record.productId} /> : quantities(record, column)} columns={[{ field: "warehouseId" }, { field: "productId" }, { field: "minimumQuantity" }, { field: "maximumQuantity" }, { field: "availableQuantity" }, { field: "incomingQuantity" }, { field: "suggestedQuantity" }, { field: "suggestionStatus" }, { field: "supplyMethod" }, { field: "sourceWarehouseId" }]} />
  </div>;
}
