import assert from "node:assert/strict";
import test from "node:test";
import { closedAmount, creditAvailable, exceedsCredit } from "./credit-values";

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
test("what was closed without delivering is not owed", () => {
  assert.equal(closedAmount([{ total: "100.00", baseQuantity: "3", closedQuantity: "1" }, { total: "50.00", baseQuantity: "2", closedQuantity: "2" }]), "83.33");
  assert.equal(closedAmount([]), "0.00");
});
