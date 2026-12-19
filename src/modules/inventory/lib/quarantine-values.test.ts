import assert from "node:assert/strict";
import test from "node:test";
import { stockAvailability } from "./quarantine-values";

test("physical quarantine and transit never become available or promise future deliveries", () => {
  assert.deepEqual(stockAvailability("internal", "8", "6"), { availableQuantity: "8.000000", receivingQuantity: "0.000000", quarantineQuantity: "0.000000", availableForecast: "6.000000" });
  assert.deepEqual(stockAvailability("quarantine", "2", "5"), { availableQuantity: "0.000000", receivingQuantity: "0.000000", quarantineQuantity: "2.000000", availableForecast: "0.000000" });
  assert.deepEqual(stockAvailability("transit", "10", "10"), { availableQuantity: "0.000000", receivingQuantity: "0.000000", quarantineQuantity: "0.000000", availableForecast: "0.000000" });
  assert.deepEqual(stockAvailability("receiving", "3", "9"), { availableQuantity: "0.000000", receivingQuantity: "3.000000", quarantineQuantity: "0.000000", availableForecast: "0.000000" });
  assert.equal(stockAvailability("internal", "9007199254740993.000001", "-0.000001").availableQuantity, "9,007,199,254,740,993.000001");
  assert.equal(stockAvailability("internal", "1", "-0.000001").availableForecast, "-0.000001");
});
