import assert from "node:assert/strict";
import test from "node:test";
import { hasSeveralVat, taxDefinitionError } from "./taxes";

const vat = { kind: "iva", nature: "transfer", factor: "rate", amount: "16.000000" };
test("tax definitions accept the usual VAT, IEPS and withholdings", () => {
  for (const tax of [vat, { ...vat, amount: "0.000000" }, { ...vat, factor: "exempt", amount: "0.000000" }, { ...vat, kind: "ieps", amount: "160.000000" }, { ...vat, kind: "isr", nature: "withholding", amount: "1.250000" }]) assert.equal(taxDefinitionError(tax), null);
});
test("tax definitions point at the inconsistent field", () => {
  assert.equal(taxDefinitionError({ ...vat, kind: "isr" })?.field, "nature");
  assert.equal(taxDefinitionError({ ...vat, nature: "withholding", factor: "exempt" })?.field, "factor");
  assert.equal(taxDefinitionError({ ...vat, nature: "withholding", amount: "0" })?.field, "amount");
  assert.equal(taxDefinitionError({ ...vat, factor: "fixed", amount: "0" })?.field, "amount");
  assert.equal(taxDefinitionError({ ...vat, amount: "1600" })?.field, "amount");
});
test("only one transferred VAT fits a product; withholdings and IEPS are independent", () => {
  assert.equal(hasSeveralVat([vat, { kind: "iva", nature: "withholding" }, { kind: "ieps", nature: "transfer" }]), false);
  assert.equal(hasSeveralVat([vat, vat]), true);
});
