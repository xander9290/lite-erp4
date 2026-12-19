import assert from "node:assert/strict";
import test from "node:test";
import { decimal, quantity, units } from "./arithmetic";
import { recoveredCost, transitProjection, transitRemainders } from "./transit-values";

test("receipts, rejections, returns and losses own disjoint remainders without doubling physical transit", () => {
  const line = { plannedQuantity: "10", cancelledQuantity: "0", sentQuantity: "10", receivedQuantity: "6", rejectedQuantity: "2", returnedQuantity: "1", lostQuantity: "1", recoveredQuantity: "0.5", returnLostQuantity: "0.5", returnRecoveredQuantity: "0.25" };
  assert.deepEqual(transitRemainders(line), { receivable: quantity("1.5"), returning: quantity("0.75"), physical: quantity("2.25") });
  assert.deepEqual(transitProjection(line, "transit"), { incomingQuantity: "1.500000", returnQuantity: "0.750000", transitQuantity: "2.250000" });
  assert.throws(() => transitRemainders({ ...line, receivedQuantity: "8" }));
  assert.throws(() => transitRemainders({ ...line, returnedQuantity: "2" }));
  assert.throws(() => transitRemainders({ ...line, recoveredQuantity: "2" }));
});

test("partial recoveries restore the original loss value and consume every residual decimal on the last recovery", () => {
  const originalValue = units("1", 12), originalCost = units("0.333333333333", 12);
  let cost = { quantity: quantity("8"), value: units("800", 12), average: units("100", 12) };
  let remainingQuantity = quantity("3"), remainingValue = originalValue;
  const values: bigint[] = [];
  for (let index = 0; index < 3; index++) {
    const result = recoveredCost(cost, quantity("1"), remainingQuantity, remainingValue, originalCost);
    values.push(result.value); remainingQuantity -= quantity("1"); remainingValue -= result.value; cost = result.next;
  }
  assert.deepEqual(values.map(value => decimal(value, 12)), ["0.333333333333", "0.333333333333", "0.333333333334"]);
  assert.equal(cost.value, units("801", 12)); assert.equal(remainingValue, 0n);
  assert.throws(() => recoveredCost(cost, quantity("1"), 0n, 0n, originalCost));
  assert.equal(recoveredCost(cost, quantity("1"), quantity("1"), 0n, 0n).value, 0n);
  const large = recoveredCost({ quantity: 0n, value: 0n, average: 0n }, quantity("9007199254740993.000001"), quantity("9007199254740993.000001"), units("123456789012345678901.000000000001", 12), 0n);
  assert.equal(large.next.value, units("123456789012345678901.000000000001", 12));
});
