import assert from "node:assert/strict";
import test from "node:test";
import { addDays, addMonths, calendarDays, calendarPosition, calendarYears, clampDate, hourLabel, localNow, minuteOptions, outsideBounds } from "./calendar";

test("months always show six weeks starting on Sunday", () => {
  const days = calendarDays("2026-12-18");
  assert.equal(days.length, 42);
  assert.deepEqual([days[0], days[2], days[41]], ["2026-11-29", "2026-12-01", "2027-01-09"]);
  assert.equal(calendarDays("2026-02-10")[0], "2026-02-01");
  assert.equal(calendarDays("0001-01-01").filter(Boolean)[0], "0001-01-01");
});

test("moving keeps valid days across months, leap years and calendar limits", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addMonths("2026-01-31", 1), "2026-02-28");
  assert.equal(addMonths("2024-02-29", 12), "2025-02-28");
  assert.equal(addMonths("2026-01-15", -1), "2025-12-15");
  assert.equal(addDays("9999-12-31", 1), "9999-12-31");
  assert.deepEqual([calendarYears(2026)[0], calendarYears(2026).length], [2016, 12]);
});

test("limits compare days, months and years with date or datetime bounds", () => {
  assert.equal(outsideBounds("2026-12-18", "2026-12-18T10:00"), false);
  assert.equal(outsideBounds("2026-12-17", "2026-12-18"), true);
  assert.equal(outsideBounds("2026-12", "2026-12-18", "2026-12-20"), false);
  assert.equal(outsideBounds("2027", undefined, "2026-12-20"), true);
  assert.equal(clampDate("2026-12-18T08:00", "2026-12-18T10:00"), "2026-12-18T10:00");
});

test("time labels and captured minutes are preserved", () => {
  assert.deepEqual([0, 9, 12, 23].map(hourLabel), ["12 a. m.", "9 a. m.", "12 p. m.", "11 p. m."]);
  assert.deepEqual(minuteOptions("07").slice(0, 3), ["00", "05", "07"]);
  assert.equal(minuteOptions("10").length, 12);
  assert.deepEqual(localNow(new Date(2026, 11, 18, 9, 5)), { day: "2026-12-18", time: "09:05" });
});

test("the panel flips above and stays inside the window", () => {
  const panel = { width: 280, height: 320 }, viewport = { width: 800, height: 600 };
  assert.deepEqual(calendarPosition({ left: 100, top: 60, bottom: 100 }, panel, viewport), { left: 100, top: 104 });
  assert.deepEqual(calendarPosition({ left: 700, top: 500, bottom: 540 }, panel, viewport), { left: 512, top: 176 });
  assert.equal(calendarPosition({ left: 0, top: 200, bottom: 240 }, panel, { width: 800, height: 400 }).top, 72);
});
