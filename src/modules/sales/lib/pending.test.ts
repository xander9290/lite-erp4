import assert from "node:assert/strict";
import test from "node:test";
import { exceedsOrder, pendingQuantity, progressState } from "./pending";

const line = (deliveredQuantity: string, closedQuantity = "0") => ({ baseQuantity: "10", deliveredQuantity, closedQuantity });
test("a line waits for what was neither delivered nor closed", () => {
  assert.equal(pendingQuantity(line("2.5")), "7.500000");
  assert.equal(pendingQuantity(line("2.5", "7.5")), "0.000000");
  assert.deepEqual([exceedsOrder(line("10")), exceedsOrder(line("10", "0.000001"))], [false, true]);
});
test("the order ends when nothing is pending", () => {
  assert.equal(progressState([line("10"), line("9")]), "partial");
  assert.equal(progressState([line("10"), line("9", "1")]), "delivered");
});
