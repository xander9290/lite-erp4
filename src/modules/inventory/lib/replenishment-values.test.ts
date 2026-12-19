import test from "node:test";
import assert from "node:assert/strict";
import { replenishmentAmounts } from "./replenishment-values";
test("Reabastecimiento: mínimo inclusivo, cobertura en camino y máximo objetivo", () => {
  assert.equal(replenishmentAmounts("10", "30", "8", "0", "1").suggestedQuantity, "22.000000");
  assert.equal(replenishmentAmounts("10", "30", "8", "12", "1").suggestedQuantity, "0.000000");
  assert.equal(replenishmentAmounts("10", "30", "10", "0", "1").suggestedQuantity, "20.000000");
  assert.equal(replenishmentAmounts("0", "30", "0", "0", "1").suggestedQuantity, "30.000000");
  assert.equal(replenishmentAmounts("10", "30", "40", "0", "1").suggestedQuantity, "0.000000");
});
test("Reabastecimiento: decimales exactos, pasos y rangos inválidos", () => {
  assert.deepEqual(replenishmentAmounts("0.5", "1.5", "0.1", "0.2", "0.1"), { consideredQuantity: "0.300000", suggestedQuantity: "1.200000" });
  assert.equal(replenishmentAmounts("10", "30", "8.1", "0", "1").suggestedQuantity, "22.000000");
  assert.equal(replenishmentAmounts("9007199254740992", "9007199254740994", "9007199254740991", "0", "1").suggestedQuantity, "3.000000");
  assert.throws(() => replenishmentAmounts("2", "2", "0", "0", "1"));
  assert.throws(() => replenishmentAmounts("-1", "2", "0", "0", "1"));
  assert.throws(() => replenishmentAmounts("0.5", "2", "0", "0", "1"));
});
