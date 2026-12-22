import assert from "node:assert/strict";
import test from "node:test";
import { priceChoices, type PriceRow } from "./price-options";

const row = (name: string, minQuantity: string, price: string): PriceRow => ({ pricelistId: name, name, isDefault: name === "Público", minQuantity, price });
const rows = [row("Mayoreo", "50", "80"), row("Público", "1", "100"), row("Mayoreo", "10", "90")];
const proposal = (list: string | null, quantity: string, contents = "1") => priceChoices(rows, list, quantity, contents)?.proposal;

test("the customer's list is proposed by quantity; below its minimum, the default one", () => {
  assert.equal(proposal(null, "100"), "100.000000");
  assert.equal(proposal("Mayoreo", "9"), "100.000000");
  assert.equal(proposal("Mayoreo", "10"), "90.000000");
  assert.equal(proposal("Mayoreo", "50.0"), "80.000000");
  assert.equal(proposal("Otra", "1"), "100.000000");
});
test("a packaging counts its units and multiplies the unit price", () => {
  assert.equal(proposal("Mayoreo", "1", "12"), "1080.000000");
});
test("every list is offered, also the ones not reached yet", () => {
  assert.deepEqual(priceChoices(rows, null, "1", "1")?.choices, [
    { pricelistId: "Público", name: "Público", from: "1", price: "100.000000" }, { pricelistId: "Mayoreo", name: "Mayoreo", from: "10", price: null },
  ]);
});
test("nothing is proposed without a price or with an incomplete quantity", () => {
  assert.equal(priceChoices([rows[0]], null, "100", "1")?.proposal, null);
  for (const quantity of ["", "0", "x"]) assert.equal(priceChoices(rows, null, quantity, "1"), null);
});
