import assert from "node:assert/strict";
import test from "node:test";
import { creditAvailable, exceedsCredit } from "./credit-values";

test("available credit is exact and may be negative", () => {
  assert.equal(creditAvailable("1000", "250.10"), "749.90");
  assert.equal(creditAvailable("100", "100.05"), "-0.05");
  assert.equal(creditAvailable("0", "0"), "0.00");
});
test("the whole limit can be used, not one cent more", () => {
  assert.equal(exceedsCredit("749.90", "1000", "250.10"), false);
  assert.equal(exceedsCredit("749.91", "1000", "250.10"), true);
  assert.equal(exceedsCredit("0.01", "0", "0"), true);
});
