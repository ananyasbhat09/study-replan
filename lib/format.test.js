import test from "node:test";
import assert from "node:assert/strict";
import {
  formatDate,
  formatDay,
  formatHours,
  formatLoss,
  formatMonth,
  formatRange,
} from "./format.js";

test("formats dates", () => {
  assert.equal(formatDate("2027-01-07"), "7 January 2027");
  assert.equal(formatMonth("2027-01-07"), "January 2027");
  assert.match(formatDay("2027-01-07"), /^Thursday,? 7 January 2027$/);
});

test("formats date ranges", () => {
  assert.equal(formatRange("2027-01-01", "2027-01-11"), "1 to 11 January");
  assert.equal(
    formatRange("2027-01-30", "2027-02-02"),
    "30 January to 2 February",
  );
  assert.equal(formatRange("2027-01-07", "2027-01-07"), "7 January");
});

test("formats hours", () => {
  assert.equal(formatHours(1), "1 hour");
  assert.equal(formatHours(2.5), "2.5 hours");
  assert.equal(formatHours(1, "study"), "1 study hour");
});

test("formats lost hours", () => {
  assert.equal(
    formatLoss({ extraHoursShort: 2, revisionHoursLost: 1 }),
    "2 study hours and 1 revision hour",
  );
  assert.equal(
    formatLoss({ extraHoursShort: 0, revisionHoursLost: 4 }),
    "4 revision hours",
  );
});
