"use client";
import ModelCollection from "@/components/modules/ModelCollection";
import type { ModelClientConfig } from "@/lib/modules/config";
export default function StockReturnList({ config }: { config: ModelClientConfig }) {
  return <ModelCollection config={config} view="list" delete={false} columns={[
    { field: "name" }, { field: "state", widget: "badge" }, { field: "type" },
    { field: "originalMovementId" }, { field: "productId" }, { field: "quantity" }, { field: "warehouseId" }, { field: "reason" },
  ]} />;
}
