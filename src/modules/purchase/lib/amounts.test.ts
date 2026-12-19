import assert from "node:assert/strict";
import test from "node:test";
import { computeLine, packagedPrice, parseTaxes, sumLines, type TaxSnapshot } from "./amounts";

const vat: TaxSnapshot = { name: "IVA 16 %", kind: "iva", nature: "transfer", factor: "rate", amount: "16.000000", recoverable: true };
const line = { quantity: "10", packagingQuantity: "12", unitPrice: "120", discount: "0", taxes: [vat], applyTaxes: true };

test("ten boxes of twelve at 120 cost 10 per unit; recoverable VAT stays out of the cost", () => {
  assert.deepEqual(computeLine(line), { baseQuantity: "120.000000", subtotal: "1200.00", taxAmount: "192.00", withheldAmount: "0.00", total: "1392.00", unitCost: "10.000000" });
  assert.equal(computeLine({ ...line, taxes: [{ ...vat, recoverable: false }] }).unitCost, "11.600000");
});
test("discount applies before taxes and taxes can be switched off", () => {
  const discounted = computeLine({ ...line, discount: "10" });
  assert.deepEqual([discounted.subtotal, discounted.taxAmount, discounted.unitCost], ["1080.00", "172.80", "9.000000"]);
  assert.deepEqual([computeLine({ ...line, applyTaxes: false }).total, computeLine({ ...line, discount: "100" }).total], ["1200.00", "0.00"]);
});
test("VAT is charged on IEPS; quotas use base units; withholdings reduce the total only", () => {
  const ieps = { ...vat, name: "IEPS 8 %", kind: "ieps", amount: "8" };
  assert.equal(computeLine({ ...line, taxes: [vat, ieps] }).taxAmount, "303.36");
  assert.equal(computeLine({ ...line, taxes: [{ ...ieps, factor: "fixed", amount: "1.5" }] }).taxAmount, "180.00");
  const withheld = computeLine({ ...line, taxes: [vat, { ...vat, kind: "isr", nature: "withholding", amount: "1.25" }] });
  assert.deepEqual([withheld.withheldAmount, withheld.total, withheld.unitCost], ["15.00", "1377.00", "10.000000"]);
  assert.equal(computeLine({ ...line, taxes: [{ ...vat, factor: "exempt" }] }).taxAmount, "0.00");
});
test("cents round per line and totals add stored cents", () => {
  const thirds = computeLine({ ...line, quantity: "1", unitPrice: "100" });
  assert.equal(thirds.unitCost, "8.333333");
  assert.equal(computeLine({ ...line, quantity: "1", unitPrice: "0.005" }).subtotal, "0.01");
  assert.deepEqual(sumLines([thirds, thirds]), { subtotal: "200.00", taxTotal: "32.00", withheldTotal: "0.00", total: "232.00" });
  assert.equal(sumLines([]).total, "0.00");
});
test("invalid captures are rejected and unreadable snapshots carry no taxes", () => {
  for (const patch of [{ quantity: "0" }, { discount: "100.01" }, { unitPrice: "-1" }, { quantity: "x" }, { quantity: "0.000001", packagingQuantity: "0.5" }]) assert.throws(() => computeLine({ ...line, ...patch }));
  assert.equal(packagedPrice("10.25", "12"), "123.000000");
  assert.deepEqual([parseTaxes("{"), parseTaxes(null), parseTaxes(JSON.stringify([vat]))], [[], [], [vat]]);
});
