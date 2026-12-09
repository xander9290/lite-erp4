import type { ModelColumn } from "@/lib/modules/collection";

/** Shared by the server publication policy and the editable list presentation. */
export const operationColumns = [
  { field: "name" },
  { field: "state", widget: "badge", colors: { draft: "neutral", scheduled: "info", confirmed: "success", cancelled: "error" } },
  { field: "type" }, { field: "operationTypeId" }, { field: "warehouseId" },
  { field: "scheduledDate" }, { field: "confirmedAt" }, { field: "reference" },
  { field: "backorderOfId" }, { field: "branchTransferName" },
] as const satisfies readonly ModelColumn[];
