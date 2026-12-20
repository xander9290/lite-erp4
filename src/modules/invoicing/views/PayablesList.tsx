import ModelCollection from "@/components/modules/ModelCollection";
import type { ModelClientConfig } from "@/lib/modules/config";
import type { ModelColumn } from "@/lib/modules/collection";

/** Confirmed invoices with something left to pay; sort by «Vence» to see what comes first. */
const columns = [
  { field: "supplierId" }, { field: "name" }, { field: "supplierFolio" }, { field: "invoiceDate" }, { field: "dueDate" },
  { field: "supplierTotal" }, { field: "paidAmount" }, { field: "balance" },
  { field: "paymentState", widget: "badge", colors: { pending: "warning", partial: "info", paid: "success" } },
] as const satisfies readonly ModelColumn[];

export default function PayablesList({ config }: { config: ModelClientConfig }) {
  return <ModelCollection config={config} view="list" create={false} delete={false} columns={columns} />;
}
