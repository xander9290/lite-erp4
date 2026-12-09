import { test } from "node:test";
import assert from "node:assert/strict";
import { relatedHref, relatedPath } from "./related-links";

test("related paths accept only persisted owner/relation and optional child, without a supplied domain", () => {
  assert.deepEqual(relatedPath(["owner", "related", "movementIds"]), { parentId: "owner", field: "movementIds" });
  assert.deepEqual(relatedPath(["owner", "related", "movementIds", "child"]), { parentId: "owner", field: "movementIds", recordId: "child" });
  for (const path of [[], ["owner"], ["nuevo", "related", "movementIds"], ["owner", "related", "bad.field"], ["owner", "other", "movementIds"], ["owner", "related", "movementIds", "nuevo"], ["owner", "related", "movementIds", "child", "extra"]]) assert.equal(relatedPath(path), null);
  assert.equal(relatedHref("/erp/inventory/operation", "a/b", "movementIds", "x?y"), "/erp/inventory/operation/a%2Fb/related/movementIds/x%3Fy");
});
