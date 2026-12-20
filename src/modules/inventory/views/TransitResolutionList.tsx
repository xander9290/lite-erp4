"use client";
import ModelCollection from "@/components/modules/ModelCollection";
import { quantityColumns } from "@/modules/product/components/FieldQuantity";
import type { ModelClientConfig } from "@/lib/modules/config";

/* Stable reference: the list does not rebuild its cells on each render. */
const quantities = quantityColumns("quantity", "returnedQuantity", "pendingQuantity");

export default function TransitResolutionList({ config }: { config: ModelClientConfig }) {
  return <ModelCollection config={config} view="list" renderCell={quantities} delete={false} columns={[
    { field: "name" }, { field: "type" }, { field: "state", widget: "badge", colors: { draft: "neutral", scheduled: "warning", confirmed: "success", cancelled: "error" } },
    { field: "transferId" }, { field: "productId" }, { field: "quantity" }, { field: "scheduledDate" },
    { field: "returnedQuantity" }, { field: "pendingQuantity" }, { field: "reason" },
  ]} />;
}
