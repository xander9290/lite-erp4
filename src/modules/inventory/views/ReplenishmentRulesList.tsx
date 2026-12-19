import ModelCollection from "@/components/modules/ModelCollection";
import type { ModelClientConfig } from "@/lib/modules/config";
export default function ReplenishmentRulesList({ config }: { config: ModelClientConfig }) {
  return <ModelCollection config={config} view="list" columns={[{ field: "warehouseId" }, { field: "productId" }, { field: "minimumQuantity" }, { field: "maximumQuantity" }, { field: "supplyMethod" }, { field: "sourceWarehouseId" }, { field: "active" }]} />;
}
