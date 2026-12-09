import ModelCollection from "@/components/modules/ModelCollection";
import type { ModelClientConfig } from "@/lib/modules/config";
export default function MovementList({ config }: { config: ModelClientConfig }) {
  return <ModelCollection config={config} view="list" create={false} delete={false} columns={[
    { field: "operationId" }, { field: "productId" }, { field: "type" }, { field: "sourceLocationId" }, { field: "destinationLocationId" },
    { field: "quantity" }, { field: "unitCost", format: "number", decimals: 6 }, { field: "value", format: "currency", decimals: 2 }, { field: "confirmedAt" },
  ]} />;
}
