import assert from "node:assert/strict";
import test from "node:test";
import { adjustedValue } from "./value-adjustments";
import { quantity, units } from "./arithmetic";

test("a value correction preserves quantity and recalculates exact AVCO without touching past movements", () => {
  const previous = { quantity: quantity("3"), value: units("100", 12), average: units("33.333333333333", 12) };
  const result = adjustedValue(previous, units("1", 12));
  assert.equal(result.next.quantity, previous.quantity);
  assert.equal(result.next.average, units("33.666666666667", 12));
  assert.equal(result.inventoryDelta, units("1", 12)); assert.equal(result.outsideInventoryDelta, 0n);
  assert.equal(previous.value, units("100", 12));
  assert.equal(adjustedValue(previous, -previous.value).next.average, 0n);
  assert.throws(() => adjustedValue(previous, -previous.value - 1n));
  assert.throws(() => adjustedValue(previous, 0n));
});

test("exhausted inventory records signed corrections outside inventory and never creates phantom value", () => {
  const empty = { quantity: 0n, value: 0n, average: 0n };
  for (const delta of [units("37.25", 12), -units("37.25", 12)]) {
    const result = adjustedValue(empty, delta);
    assert.deepEqual(result.next, empty); assert.equal(result.inventoryDelta, 0n); assert.equal(result.outsideInventoryDelta, delta);
  }
});
