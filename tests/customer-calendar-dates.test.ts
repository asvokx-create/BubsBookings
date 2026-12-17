import assert from "node:assert/strict";
import test from "node:test";
import { calendarDay, calendarMonthGrid, calendarRange, dayOffset, moveCalendarPeriod } from "../lib/customer-calendar-dates.ts";

const utc = (year: number, month: number, day: number) => Date.UTC(year, month - 1, day);

test("customer calendar uses the display time zone at midnight and after DST", () => {
  assert.equal(calendarDay(new Date("2026-12-17T03:00:00Z"), "America/Los_Angeles"), utc(2026, 12, 16));
  assert.equal(calendarDay(new Date("2027-03-15T06:30:00Z"), "America/Los_Angeles"), utc(2027, 3, 14));
  assert.equal(calendarDay(new Date("2026-12-31T23:30:00Z"), "Asia/Tokyo"), utc(2027, 1, 1));
});

test("month arrows handle short months, leap years, and year boundaries", () => {
  assert.equal(moveCalendarPeriod(utc(2027, 1, 31), "month", 1), utc(2027, 2, 28));
  assert.equal(moveCalendarPeriod(utc(2028, 1, 31), "month", 1), utc(2028, 2, 29));
  assert.equal(moveCalendarPeriod(utc(2027, 1, 1), "month", -1), utc(2026, 12, 1));
});

test("weeks start Sunday and month grids fill every calendar week", () => {
  const day = utc(2026, 12, 16);
  assert.deepEqual(calendarRange(day, "week"), { start: utc(2026, 12, 13), end: utc(2026, 12, 20) });
  assert.deepEqual(calendarRange(day, "day"), { start: day, end: dayOffset(day, 1) });
  const grid = calendarMonthGrid(day);
  assert.equal(grid[0], utc(2026, 11, 29));
  assert.equal(grid.at(-1), utc(2027, 1, 2));
  assert.equal(grid.length, 35);
  assert.equal(calendarMonthGrid(utc(2026, 8, 1)).length, 42);
});
