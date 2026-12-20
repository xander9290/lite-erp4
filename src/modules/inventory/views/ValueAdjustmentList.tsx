"use client";
import ModelCollection from "@/components/modules/ModelCollection";
import type { ModelClientConfig } from "@/lib/modules/config";
export default function ValueAdjustmentList({ config }: { config: ModelClientConfig }) {
  return <ModelCollection config={config} view="list" delete={false} columns={[
    { field: "name" }, { field: "state", widget: "badge" }, { field: "originalMovementId" },
    { field: "productId" }, { field: "delta" }, { field: "inventoryDelta", format: "number", decimals: 2 }, { field: "outsideInventoryDelta", format: "number", decimals: 2 }, { field: "reason" },
  ]} />;
}
