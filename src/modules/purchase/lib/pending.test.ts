import assert from "node:assert/strict";
import test from "node:test";
import { addQuantity, exceedsOrder, orderCoverage, packagesFor, pendingQuantity, progressState } from "./pending";

test("what is neither received nor closed stays pending, exactly", () => {
  assert.equal(pendingQuantity({ baseQuantity: "120.000000", receivedQuantity: "48", closedQuantity: "0" }), "72.000000");
  assert.equal(pendingQuantity({ baseQuantity: "0.3", receivedQuantity: "0.1", closedQuantity: "0.2" }), "0.000000");
  assert.equal(pendingQuantity({ baseQuantity: "1.5" }), "1.500000");
  assert.equal(addQuantity("0.1", "0.2"), "0.300000");
});

test("an order never receives more than it asked for", () => {
  assert.equal(exceedsOrder({ baseQuantity: "10", receivedQuantity: "8", closedQuantity: "2" }), false);
  assert.equal(exceedsOrder({ baseQuantity: "10", receivedQuantity: "8", closedQuantity: "2.000001" }), true);
});

test("the order is complete only when every line is", () => {
  const complete = { baseQuantity: "5", receivedQuantity: "5" };
  assert.equal(progressState([complete, { baseQuantity: "5", receivedQuantity: "4" }]), "partial");
  assert.equal(progressState([complete, { baseQuantity: "5", receivedQuantity: "4", closedQuantity: "1" }]), "received");
});

test("only orders waiting for authorization or goods cover replenishment", () => {
  const line = { baseQuantity: "120", receivedQuantity: "48", closedQuantity: "2" };
  assert.deepEqual(["submitted", "confirmed", "partial"].map(state => orderCoverage(state, line)), ["70.000000", "70.000000", "70.000000"]);
  assert.deepEqual(["draft", "received", "cancelled"].map(state => orderCoverage(state, line)), ["0.000000", "0.000000", "0.000000"]);
});

test("a shortage is ordered in whole packages", () => {
  assert.equal(packagesFor("100", "12"), "9.000000");
  assert.equal(packagesFor("96", "12"), "8.000000");
  assert.equal(packagesFor("0.5", "0.25"), "2.000000");
  assert.throws(() => packagesFor("10", "0"));
});
