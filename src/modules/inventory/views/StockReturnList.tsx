"use client";
import ModelCollection from "@/components/modules/ModelCollection";
import { quantityColumns } from "@/modules/product/components/FieldQuantity";
import type { ModelClientConfig } from "@/lib/modules/config";

/* Stable reference: the list does not rebuild its cells on each render. */
const quantities = quantityColumns("quantity");

export default function StockReturnList({ config }: { config: ModelClientConfig }) {
  return <ModelCollection config={config} view="list" renderCell={quantities} delete={false} columns={[
    { field: "name" }, { field: "state", widget: "badge" }, { field: "type" },
    { field: "originalMovementId" }, { field: "productId" }, { field: "quantity" }, { field: "warehouseId" }, { field: "reason" },
  ]} />;
}
