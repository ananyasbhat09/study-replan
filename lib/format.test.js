import test from "node:test";
import assert from "node:assert/strict";
import {
  formatDate,
  formatDates,
  formatDay,
  formatDaysAway,
  formatExamClash,
  formatHours,
  formatLoss,
  formatMonth,
  formatRange,
  formatRangeWithYear,
  formatTimeClash,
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

test("formats date ranges with the year", () => {
  assert.equal(
    formatRangeWithYear("2027-02-02", "2027-02-05"),
    "2 to 5 February 2027",
  );
  assert.equal(
    formatRangeWithYear("2027-02-02", "2027-02-02"),
    "2 February 2027",
  );
  assert.equal(
    formatRangeWithYear("2026-12-30", "2027-01-02"),
    "30 December 2026 to 2 January 2027",
  );
});

test("formats how far away a day is", () => {
  assert.equal(formatDaysAway(0), "today");
  assert.equal(formatDaysAway(1), "tomorrow");
  assert.equal(formatDaysAway(3), "in 3 days");
});

test("formats hours", () => {
  assert.equal(formatHours(0), "0 hours");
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

test("formats dates that are not all in a row", () => {
  assert.equal(
    formatDates(["2027-01-10", "2027-01-11", "2027-01-13"]),
    "10 to 11 January and 13 January",
  );
});

test("formats clashes", () => {
  const activities = [
    { id: "h", name: "Hackathon" },
    { id: "w", name: "Wedding" },
  ];
  assert.equal(
    formatTimeClash({ activities, dates: ["2027-01-10", "2027-01-11"] }),
    "Hackathon and Wedding overlap on 10 to 11 January.",
  );
  assert.equal(
    formatExamClash({ name: "DSA", examDate: "2027-01-11", activities }),
    "Your DSA exam is on 11 January 2027, the same day as Hackathon and Wedding.",
  );
});
