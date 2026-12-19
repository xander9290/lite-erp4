import ModelCollection from "@/components/modules/ModelCollection";
import type { ModelClientConfig } from "@/lib/modules/config";
export default function TransferRequestList({ config }: { config: ModelClientConfig }) { return <ModelCollection config={config} view="list" delete={false} columns={[{ field: "name" }, { field: "state" }, { field: "requesterName" }, { field: "supplierName" }, { field: "requiredDate" }, { field: "reference" }]} />; }
