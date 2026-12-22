import ModelCollection from "@/components/modules/ModelCollection";
import type { ModelClientConfig } from "@/lib/modules/config";
import type { ModelColumn } from "@/lib/modules/collection";

const columns = [
  { field: "name" },
  { field: "state", widget: "badge", colors: { draft: "neutral", submitted: "warning", confirmed: "primary", partial: "info", delivered: "success", cancelled: "error" } },
  { field: "customerId" }, { field: "warehouseId" }, { field: "paymentMode" }, { field: "expectedDate" }, { field: "total" },
] as const satisfies readonly ModelColumn[];

export default function OrderList({ config }: { config: ModelClientConfig }) {
  return <ModelCollection config={config} view="list" delete={false} columns={columns} />;
}
