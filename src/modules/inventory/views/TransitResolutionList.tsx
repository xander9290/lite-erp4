"use client";
import ModelCollection from "@/components/modules/ModelCollection";
import type { ModelClientConfig } from "@/lib/modules/config";

export default function TransitResolutionList({ config }: { config: ModelClientConfig }) {
  return <ModelCollection config={config} view="list" delete={false} columns={[
    { field: "name" }, { field: "type" }, { field: "state", widget: "badge", colors: { draft: "neutral", scheduled: "warning", confirmed: "success", cancelled: "error" } },
    { field: "transferId" }, { field: "productId" }, { field: "quantity" }, { field: "scheduledDate" },
    { field: "returnedQuantity" }, { field: "pendingQuantity" }, { field: "reason" },
  ]} />;
}
