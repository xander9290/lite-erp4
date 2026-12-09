import ModelCollection from "@/components/modules/ModelCollection";
import type { ModelClientConfig } from "@/lib/modules/config";
export default function ValuationList({ config }: { config: ModelClientConfig }) {
  return <ModelCollection config={config} view="list" create={false} delete={false} columns={[{ field: "productId" }, { field: "matrixId" }, { field: "averageCost", format: "number", decimals: 6 }]} />;
}
