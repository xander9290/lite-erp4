import assert from "node:assert/strict";
import test from "node:test";
import { takeFrom } from "./delivery-sources";

test("a delivery empties the first locations before using the next ones", () => {
  const sources = [{ id: "a", quantity: 7n }, { id: "b", quantity: 0n }, { id: "c", quantity: 4n }];
  assert.deepEqual(takeFrom(9n, sources)?.map(part => [part.source.id, part.quantity]), [["a", 7n], ["c", 2n]]);
  assert.deepEqual(takeFrom(2n, sources)?.map(part => [part.source.id, part.quantity]), [["c", 2n]], "what was taken is not used twice");
  assert.equal(takeFrom(1n, sources), null);
});
