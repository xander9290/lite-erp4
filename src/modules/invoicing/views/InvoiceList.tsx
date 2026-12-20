import ModelCollection from "@/components/modules/ModelCollection";
import type { ModelClientConfig } from "@/lib/modules/config";
import type { ModelColumn } from "@/lib/modules/collection";

const columns = [
  { field: "name" },
  { field: "state", widget: "badge", colors: { draft: "neutral", confirmed: "primary", cancelled: "error" } },
  { field: "supplierId" }, { field: "supplierFolio" }, { field: "orderId" }, { field: "invoiceDate" }, { field: "dueDate" }, { field: "supplierTotal" },
  { field: "paymentState", widget: "badge", colors: { pending: "warning", partial: "info", paid: "success" } },
] as const satisfies readonly ModelColumn[];

export default function InvoiceList({ config }: { config: ModelClientConfig }) {
  return <ModelCollection config={config} view="list" delete={false} columns={columns} />;
}
