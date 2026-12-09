import ModelCollection from "@/components/modules/ModelCollection";
import type { ModelClientConfig } from "@/lib/modules/config";
export default function OperationList({ config }: { config: ModelClientConfig }) {
  return <ModelCollection config={config} view="list" delete={false} columns={[
    { field: "name" }, { field: "state", widget: "badge", colors: { draft: "neutral", scheduled: "info", confirmed: "success", cancelled: "error" } },
    { field: "type" }, { field: "operationTypeId" }, { field: "warehouseId" }, { field: "scheduledDate" }, { field: "confirmedAt" },
    { field: "reference" }, { field: "backorderOfId" }, { field: "branchTransferName" },
  ]} />;
}
