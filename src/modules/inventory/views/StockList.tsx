import ModelCollection from "@/components/modules/ModelCollection";
import type { ModelClientConfig } from "@/lib/modules/config";
export default function StockList({ config }: { config: ModelClientConfig }) {
  return <ModelCollection config={config} view="list" create={false} delete={false} columns={[{ field: "productId" }, { field: "locationId" }, { field: "quantity" }, { field: "incoming" }, { field: "outgoing" }, { field: "forecast" }]} />;
}
