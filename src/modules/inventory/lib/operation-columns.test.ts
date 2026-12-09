import assert from "node:assert/strict";
import test from "node:test";
import inventory from "../manifest";
import { modelCollection } from "@/lib/modules/collection";
import type { ModelClientConfig } from "@/lib/modules/config";
import { operationColumns } from "./operation-columns";

test("Operations renders its backorder and transfer columns under the actual server publication policy", () => {
  const entry = inventory.models.find(model => model.key === "operation")!;
  const config: ModelClientConfig = {
    id: entry.id, module: "inventory", moduleName: "Inventario", key: entry.key,
    name: entry.contract.name, label: entry.label, route: entry.route,
    fields: entry.metadata, preview: {}, related: [], reactionRules: [], lookups: {}, actions: [],
    list: { fields: entry.list.fields, searchFields: entry.list.searchFields, sortable: entry.list.sortable ?? [], filterable: entry.list.filterable ?? [], groupable: entry.list.groupable ?? [] },
    view: "list",
  };
  const result = modelCollection(config, operationColumns);
  assert.ok(result.columns.some(column => column.field === "backorderOfId"));
  assert.ok(result.columns.some(column => column.field === "branchTransferName"));
  assert.ok(result.queryColumns.some(column => column.field === "sourceLocationId"));
  assert.ok(result.queryColumns.some(column => column.field === "destinationLocationId"));
  assert.ok(config.list.fields.length <= 12);
  assert.throws(() => modelCollection(config, [{ field: "openingReason" }]), /no está publicada/);
});
