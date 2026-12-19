import assert from "node:assert/strict";
import { test } from "node:test";
import { parseReceiptItems } from "./receipt-items";

test("arrival transport preserves explicit zero and normalizes exact quantities up to 50 products", () => {
  const rows = Array.from({ length: 50 }, (_, index) => ({ productId: `p${index}`, quantity: index ? "0" : "1.123456" }));
  const parsed = parseReceiptItems(JSON.stringify(rows));
  assert.equal(parsed.length, 50);
  assert.equal(parsed[0].quantity, "1.123456");
  assert.equal(parsed[1].quantity, "0.000000");
});

test("arrival transport rejects malformed, duplicate, oversized, imprecise and forged rows", () => {
  const valid = { productId: "p", quantity: "1" };
  for (const input of ["bad", "null", "{}", "[]", JSON.stringify([valid, valid]), JSON.stringify(Array.from({ length: 51 }, (_, index) => ({ ...valid, productId: `p${index}` }))),
    JSON.stringify([{ ...valid, quantity: "0.0000001" }]), JSON.stringify([{ ...valid, quantity: 1 }]),
    JSON.stringify([{ ...valid, uomId: "forged" }]), JSON.stringify([{ ...valid, quantity: "Infinity" }])]) {
    assert.throws(() => parseReceiptItems(input));
  }
});
