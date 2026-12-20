"use client";
import ModelCollection from "@/components/modules/ModelCollection";
import { quantityColumns } from "@/modules/product/components/FieldQuantity";
import type { ModelClientConfig } from "@/lib/modules/config";

/* Stable reference: the list does not rebuild its cells on each render. */
const quantities = quantityColumns("minimumQuantity", "maximumQuantity");

export default function ReplenishmentRulesList({ config }: { config: ModelClientConfig }) {
  return <ModelCollection config={config} view="list" renderCell={quantities} columns={[{ field: "warehouseId" }, { field: "productId" }, { field: "minimumQuantity" }, { field: "maximumQuantity" }, { field: "supplyMethod" }, { field: "sourceWarehouseId" }, { field: "active" }]} />;
}
