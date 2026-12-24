import ModelCollection from "@/components/modules/ModelCollection";
import type { ModelClientConfig } from "@/lib/modules/config";
import type { ModelColumn } from "@/lib/modules/collection";

const columns = [
  { field: "name" },
  { field: "state", widget: "badge", colors: { draft: "neutral", confirmed: "success", cancelled: "error" } },
  { field: "customerId" }, { field: "paymentDate" }, { field: "method" }, { field: "reference" }, { field: "amount" },
  { field: "stampState", widget: "badge", colors: { none: "warning", unneeded: "neutral", pending: "warning", stamped: "success", cancelling: "warning", cancelled: "error" } },
] as const satisfies readonly ModelColumn[];

export default function CustomerPaymentList({ config }: { config: ModelClientConfig }) {
  return <ModelCollection config={config} view="list" delete={false} columns={columns} />;
}
