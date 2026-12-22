import ModelCollection from "@/components/modules/ModelCollection";
import type { ModelClientConfig } from "@/lib/modules/config";
import type { ModelColumn } from "@/lib/modules/collection";

/** Confirmed invoices with something left to collect; sort by «Vence» to see what comes first. */
const columns = [
  { field: "customerId" }, { field: "name" }, { field: "orderId" }, { field: "invoiceDate" }, { field: "dueDate" },
  { field: "total" }, { field: "paidAmount" }, { field: "balance" },
  { field: "paymentState", widget: "badge", colors: { pending: "warning", partial: "info", paid: "success" } },
] as const satisfies readonly ModelColumn[];

export default function ReceivablesList({ config }: { config: ModelClientConfig }) {
  return <ModelCollection config={config} view="list" create={false} delete={false} columns={columns} />;
}
