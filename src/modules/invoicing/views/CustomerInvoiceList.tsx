import ModelCollection from "@/components/modules/ModelCollection";
import type { ModelClientConfig } from "@/lib/modules/config";
import type { ModelColumn } from "@/lib/modules/collection";

const columns = [
  { field: "name" },
  { field: "state", widget: "badge", colors: { draft: "neutral", confirmed: "primary", cancelled: "error" } },
  { field: "customerId" }, { field: "orderId" }, { field: "invoiceDate" }, { field: "dueDate" }, { field: "total" },
  { field: "paymentState", widget: "badge", colors: { pending: "warning", partial: "info", paid: "success" } },
  { field: "stampState", widget: "badge", colors: { none: "neutral", pending: "warning", stamped: "success", cancelling: "warning", cancelled: "neutral" } },
] as const satisfies readonly ModelColumn[];

export default function CustomerInvoiceList({ config }: { config: ModelClientConfig }) {
  return <ModelCollection config={config} view="list" delete={false} columns={columns} />;
}
