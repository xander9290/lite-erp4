"use client";
import ModelCollection from "@/components/modules/ModelCollection";
import { quantityColumns } from "@/modules/product/components/FieldQuantity";
import type { ModelClientConfig } from "@/lib/modules/config";

/* Stable reference: the list does not rebuild its cells on each render. */
const quantities = quantityColumns("quantity");

export default function MovementList({ config }: { config: ModelClientConfig }) {
  return <ModelCollection config={config} view="list" renderCell={quantities} create={false} delete={false} columns={[
    { field: "operationId" }, { field: "productId" }, { field: "type" }, { field: "sourceName" }, { field: "destinationName" },
    { field: "quantity" }, { field: "unitCost", format: "number", decimals: 2 }, { field: "value", format: "currency", decimals: 2 }, { field: "confirmedAt" },
  ]} />;
}
