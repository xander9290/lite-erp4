import assert from "node:assert/strict";
import test from "node:test";
import { countDifference } from "./count-values";

test("a count is an exact absolute balance; omitted, zero, surplus and shortage remain distinct", () => {
  assert.equal(countDifference("10", null), null);
  assert.equal(countDifference("10", ""), null);
  assert.equal(countDifference(null, "0"), null);
  assert.equal(countDifference("10", "0"), "-10.000000");
  assert.equal(countDifference("10", "10"), "0.000000");
  assert.equal(countDifference("10", "12.001"), "2.001000");
  assert.equal(countDifference("9007199254740993.000001", "9007199254740993.000002"), "0.000001");
  assert.throws(() => countDifference("1", "1.0000001"));
});
