import assert from "node:assert/strict";
import test from "node:test";
import { decimal, quantity, units, divide, receive, deliver, surplus, assertStep, type CostState } from "./arithmetic";
import { formatDecimal } from "@/lib/orm/decimal";

test("receipts calculate exact weighted AVCO; issues retain average and consume the last residue", () => {
  let cost: CostState = { quantity: 0n, value: 0n, average: 0n };
  cost = receive(cost, quantity("10"), quantity("10"));
  cost = receive(cost, quantity("10"), quantity("20"));
  assert.equal(decimal(cost.average, 12), "15.000000000000");
  const issued = deliver(cost, quantity("3"));
  assert.equal(decimal(issued.value, 12), "45.000000000000");
  assert.equal(issued.next.average, cost.average);
  const final = deliver(issued.next, quantity("17"));
  assert.deepEqual(final.next, { quantity: 0n, value: 0n, average: 0n });
  assert.equal(decimal(final.value, 12), "255.000000000000");
  assert.throws(() => deliver(cost, quantity("21")));
});

test("fractional receipts/partial issues conserve every value unit and genuinely free receipts lower AVCO", () => {
  let cost = receive({ quantity: 0n, value: 0n, average: 0n }, quantity("0.003"), quantity("0.333333"));
  const initial = cost.value;
  const first = deliver(cost, quantity("0.001")); cost = first.next;
  const last = deliver(cost, quantity("0.002"));
  assert.equal(first.value + last.value, initial); assert.equal(last.next.value, 0n);
  cost = receive({ quantity: quantity("10"), value: units("100", 12), average: units("10", 12) }, quantity("10"), 0n);
  assert.equal(decimal(cost.average, 12), "5.000000000000");
  assert.equal(divide(5n, 2n), 3n); assert.equal(divide(-5n, 2n), -3n);
});

test("quantity steps and storage limits are checked with integers", () => {
  assertStep("0.003", "0.001"); assertStep("0", "1");
  assert.throws(() => assertStep("0.0001", "0.001"));
  assert.throws(() => decimal(10n ** 24n, 6, 24));
  assert.equal(decimal(quantity("9007199254740993.000001"), 6, 24), "9007199254740993.000001");
});

test("monetary display rounds exactly without converting large values to Number", () => {
  assert.equal(formatDecimal("9007199254740993.125", 2), "9,007,199,254,740,993.13");
  assert.equal(formatDecimal("-0.005", 2), "-0.01");
  assert.equal(formatDecimal("-0.0001", 2), "0.00");
  assert.equal(formatDecimal("1.9999995", 6), "2.000000");
  assert.match(formatDecimal("12.345", 2, "MXN"), /12\.35/);
});

test("count surpluses use the full current average, including zero; only an empty matrix needs input cost", () => {
  const state = { quantity: quantity("3"), value: units("1", 12), average: units("0.333333333333", 12) };
  const result = surplus(state, quantity("0.001"), quantity("99"));
  assert.equal(result.unitCost, state.average); assert.equal(result.next.average, state.average);
  assert.equal(decimal(result.value, 12), "0.000333333333");
  assert.equal(result.next.value, state.value + result.value);
  const free = surplus({ quantity: quantity("1"), value: 0n, average: 0n }, quantity("1"));
  assert.equal(free.value, 0n); assert.equal(free.next.quantity, quantity("2"));
  const empty = { quantity: 0n, value: 0n, average: 0n };
  assert.throws(() => surplus(empty, quantity("1")), /explícito/);
  assert.equal(surplus(empty, quantity("2"), quantity("7.123456")).next.average, units("7.123456", 12));
  assert.equal(surplus(empty, quantity("1"), 0n).value, 0n);
});
