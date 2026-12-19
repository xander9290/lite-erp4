"use client";
import ModelCollection from "@/components/modules/ModelCollection";
import ReplenishmentRequestCell from "./ReplenishmentRequestCell";
import type { ModelClientConfig } from "@/lib/modules/config";
export default function ReplenishmentList({ config }: { config: ModelClientConfig }) {
  return <div className="space-y-3">
    <p className="text-sm text-base-content/70">Revisa la sugerencia y su cobertura antes de crear una solicitud. La acción prepara un borrador por el faltante y permite continuar los existentes; no envía solicitudes ni mueve inventario.</p>
    <ModelCollection config={config} view="list" create={false} delete={false} renderCell={(record, column) => column.field === "suggestedQuantity" ? <ReplenishmentRequestCell id={record.id} quantity={String(record.suggestedQuantity ?? "")} /> : undefined} columns={[{ field: "warehouseId" }, { field: "productId" }, { field: "minimumQuantity" }, { field: "maximumQuantity" }, { field: "availableQuantity" }, { field: "incomingQuantity" }, { field: "suggestedQuantity" }, { field: "suggestionStatus" }, { field: "supplyMethod" }, { field: "sourceWarehouseId" }]} />
  </div>;
}
