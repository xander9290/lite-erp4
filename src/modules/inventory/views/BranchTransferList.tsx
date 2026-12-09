import ModelCollection from "@/components/modules/ModelCollection";
import type { ModelClientConfig } from "@/lib/modules/config";
export default function BranchTransferList({ config }: { config: ModelClientConfig }) {
  return <ModelCollection config={config} view="list" delete={false} columns={[
    { field: "name" }, { field: "state" }, { field: "originName" }, { field: "destinationName" }, { field: "scheduledDate" }, { field: "arrivalDate" }, { field: "reference" },
  ]} />;
}
