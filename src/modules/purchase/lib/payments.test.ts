import assert from "node:assert/strict";
import test from "node:test";
import { addDays, paymentPlan } from "./payments";

const options = [{ name: "Pago puntual", days: 0, discount: "8", notes: null }, { name: "A 30 días", days: 30, discount: "0", notes: null }];

test("each option covers the whole total, with its own date and discount", () => {
  assert.deepEqual(paymentPlan(options, "1392.00", "2026-12-18").map(({ dueDate, saving, amount }) => [dueDate, saving, amount]),
    [["2026-12-18", "111.36", "1280.64"], ["2027-01-17", "0.00", "1392.00"]]);
});
test("another base date moves the dates only; a draft has amounts without dates", () => {
  assert.deepEqual(paymentPlan(options, "1392.00", "2027-01-05").map(option => option.dueDate), ["2027-01-05", "2027-02-04"]);
  assert.deepEqual(paymentPlan(options, "0.05", null).map(({ dueDate, saving, amount }) => [dueDate, saving, amount]), [[null, "0.00", "0.05"], [null, "0.00", "0.05"]]);
});
test("calendar days cross leap years", () => assert.equal(addDays("2028-02-28", 2), "2028-03-01"));
