import assert from "node:assert/strict";
import test from "node:test";
import { priceOptions } from "./price-options";

const unit = (name: string, price: string, isDefault = false) => ({ name, price, isDefault, packagingId: null });
const rows = [unit("Mayoreo", "90"), unit("Público", "100", true), { name: "público", price: "1100", isDefault: true, packagingId: "box" }, { name: "Otro", price: "5", isDefault: true, packagingId: "bag" }];

test("unit prices: the default goes first", () => {
  assert.deepEqual(priceOptions(rows, null, "1").map(option => [option.name, option.price, option.isDefault]), [["Público", "100", true], ["Mayoreo", "90", false]]);
});
test("a packaging uses its own price and completes the missing names from the unit", () => {
  assert.deepEqual(priceOptions(rows, "box", "12").map(option => [option.name, option.price, option.isDefault, option.calculated]), [["público", "1100", true, false], ["Mayoreo", "1080.000000", false, true]]);
});
test("without a default the first name is proposed; without prices, nothing", () => {
  assert.equal(priceOptions([unit("B", "2"), unit("A", "1")], null, "1").find(option => option.isDefault)?.name, "A");
  assert.deepEqual(priceOptions([], null, "1"), []);
});
