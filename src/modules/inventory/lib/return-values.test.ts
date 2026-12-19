import assert from "node:assert/strict";
import test from "node:test";
import { quantity, units } from "./arithmetic";
import { customerReturnCost } from "./return-values";

test("customer partial returns restore original value despite a changed AVCO and consume the final residue", () => {
  let state = { quantity: quantity("10"), value: units("950", 12), average: units("95", 12) };
  let remaining = quantity("3"), value = units("1", 12);
  const restored = [];
  for (let index = 0; index < 3; index++) {
    const result = customerReturnCost(state, quantity("1"), remaining, value, units("0.333333333333", 12));
    restored.push(result.value); state = result.next; remaining -= quantity("1"); value -= result.value;
  }
  assert.deepEqual(restored, [333333333333n, 333333333333n, 333333333334n]);
  assert.equal(state.value, units("951", 12)); assert.equal(state.quantity, quantity("13"));
  assert.equal(value, 0n);
  assert.throws(() => customerReturnCost(state, quantity("1"), remaining, value, 0n));
});

test("returns preserve zero historical cost and never recreate more than the original recorded value", () => {
  const empty = { quantity: 0n, value: 0n, average: 0n };
  assert.deepEqual(customerReturnCost(empty, quantity("1"), quantity("1"), 0n, 0n).next, { quantity: quantity("1"), value: 0n, average: 0n });
  assert.equal(customerReturnCost(empty, quantity("0.5"), quantity("1"), 1n, units("100", 12)).value, 1n);
  assert.throws(() => customerReturnCost(empty, quantity("2"), quantity("1"), 0n, 0n));
});
