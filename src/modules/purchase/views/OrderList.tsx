import ModelCollection from "@/components/modules/ModelCollection";
import type { ModelClientConfig } from "@/lib/modules/config";
import type { ModelColumn } from "@/lib/modules/collection";

const columns = [
  { field: "name" },
  { field: "state", widget: "badge", colors: { draft: "neutral", submitted: "warning", confirmed: "primary", partial: "info", received: "success", cancelled: "error" } },
  { field: "supplierId" }, { field: "warehouseId" }, { field: "expectedDate" }, { field: "total" },
] as const satisfies readonly ModelColumn[];

export default function OrderList({ config }: { config: ModelClientConfig }) {
  return <ModelCollection config={config} view="list" delete={false} columns={columns} />;
}
