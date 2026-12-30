import test from "node:test";
import assert from "node:assert/strict";
import {
  addMonths,
  getMarksByDate,
  getMonthWeeks,
  getWeekday,
} from "./calendar.js";
import { replanAll } from "./opportunity.js";
import { emptyData } from "./storage.js";

test("weeks start on Monday", () => {
  assert.equal(getWeekday("2027-01-04"), 0); // Monday
  assert.equal(getWeekday("2027-01-10"), 6); // Sunday
});

test("lists the weeks of a month", () => {
  // 1 January 2027 is a Friday, and 31 January is a Sunday.
  const weeks = getMonthWeeks("2027-01-15");
  assert.equal(weeks.length, 5);
  assert.deepEqual(weeks[0], [
    null,
    null,
    null,
    null,
    "2027-01-01",
    "2027-01-02",
    "2027-01-03",
  ]);
  assert.equal(weeks[4][6], "2027-01-31");

  // February 2027 starts on a Monday and has exactly 4 weeks.
  const february = getMonthWeeks("2027-02-01");
  assert.equal(february.length, 4);
  assert.equal(february.flat().includes(null), false);

  // February 2028 has a leap day.
  assert.equal(getMonthWeeks("2028-02-01").flat().filter(Boolean).length, 29);
});

test("moves to another month", () => {
  assert.equal(addMonths("2026-12-30", 1), "2027-01-30");
  assert.equal(addMonths("2027-01-15", -1), "2026-12-15");
  assert.equal(addMonths("2027-01-31", 1), "2027-02-28");
  assert.equal(addMonths("2027-03-31", -1), "2027-02-28");
});

test("marks everything that happens on a day", () => {
  const today = "2027-01-04";
  const time = { startDate: "2027-01-06", endDate: "2027-01-07" };
  const data = {
    ...emptyData,
    hoursPerDay: 2,
    subjects: [
      { id: "m", name: "Maths", examDate: "2027-01-08", hoursNeeded: 3 },
    ],
    missedDates: ["2027-01-05"],
    opportunities: [
      {
        ...time,
        id: "o",
        name: "Contest",
        type: "contest",
        priority: "must",
        hoursPerDay: 0.5,
      },
    ],
    events: [
      {
        id: "e",
        name: "Party",
        type: "personal",
        startDate: "2027-01-08",
        endDate: "2027-01-08",
        hoursPerDay: 24,
      },
    ],
  };
  data.plan = replanAll(data, today);
  data.completedDates = [today];

  assert.deepEqual(getMarksByDate(data), {
    "2027-01-04": ["completed", "study"],
    "2027-01-05": ["missed"],
    "2027-01-06": ["study", "revision", "opportunity"],
    "2027-01-07": ["revision", "opportunity"],
    "2027-01-08": ["exam", "event"],
  });
});
