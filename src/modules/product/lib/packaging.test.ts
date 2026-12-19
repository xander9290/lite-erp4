import assert from "node:assert/strict";
import test from "node:test";
import { compactBarcode, isStepMultiple, repeatedPackagingName } from "./packaging";

test("packaging quantities are exact positive multiples of the unit step", () => {
  assert.ok(isStepMultiple("12", "1"));
  assert.ok(isStepMultiple("0.75", "0.25"));
  assert.ok(isStepMultiple("999999999999999999", "0.000001"));
  for (const [quantity, step] of [["12.5", "1"], ["0.3", "0.25"], ["0", "1"], ["-12", "1"]]) assert.equal(isStepMultiple(quantity, step), false);
});
test("packaging names repeat regardless of case and outer spaces", () => {
  assert.equal(repeatedPackagingName([{ name: "Caja" }, { name: "Tarima" }]), -1);
  assert.equal(repeatedPackagingName([{ name: "Caja" }, { name: " CAJA " }]), 1);
});
test("barcodes drop printed spaces and keep leading zeros", () => {
  assert.equal(compactBarcode(" 0750 1234 "), "07501234");
  assert.equal(compactBarcode(null), null);
});
