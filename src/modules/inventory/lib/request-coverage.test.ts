import assert from "node:assert/strict";
import { test } from "node:test";
import { requestCoverage, requestGap } from "./request-coverage";
const row = { requestedQuantity: "12", authorizedQuantity: "10", closedQuantity: "2", sentQuantity: "3" };
test("coverage distinguishes requested from authorized and excludes sent units", () => {
  assert.equal(requestCoverage("requested", row), 12000000n);
  for (const state of ["approved", "attending"]) assert.equal(requestCoverage(state, row), 5000000n);
  for (const state of ["draft", "completed", "rejected", "cancelled"]) assert.equal(requestCoverage(state, row), 0n);
  assert.deepEqual(requestGap("22", 12000000n), { coveredQuantity: "12.000000", remainingQuantity: "10.000000" });
});
test("fractional coverage stays exact and never suggests a negative request", () => {
  assert.equal(requestCoverage("approved", { ...row, authorizedQuantity: "0.300003", closedQuantity: "0.100001", sentQuantity: "0.100001" }), 100001n);
  assert.deepEqual(requestGap("0.200002", 100001n), { coveredQuantity: "0.100001", remainingQuantity: "0.100001" });
  assert.equal(requestGap("1", 2000000n).remainingQuantity, "0.000000");
  assert.equal(requestCoverage("approved", { ...row, sentQuantity: "20" }), 0n);
});
