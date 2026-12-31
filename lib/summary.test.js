import test from "node:test";
import assert from "node:assert/strict";
import { completeDay } from "./days.js";
import { replanAll } from "./opportunity.js";
import { emptyData } from "./storage.js";
import { getSummary } from "./summary.js";

const today = "2027-01-04";

function makeData() {
  const data = {
    ...emptyData,
    hoursPerDay: 2.5,
    subjects: [
      { id: "a", name: "Art", examDate: "2027-01-20", hoursNeeded: 2 },
      { id: "m", name: "Maths", examDate: "2027-01-08", hoursNeeded: 4.5 },
    ],
  };
  return { ...data, plan: replanAll(data, today) };
}

test("an empty app has only zeros", () => {
  assert.deepEqual(getSummary(emptyData, today), {
    nextExam: null,
    hoursDone: 0,
    hoursNeeded: 0,
    daysBloomed: 0,
    opportunities: 0,
  });
});

test("finds the nearest exam and adds up the hours", () => {
  const summary = getSummary(makeData(), today);
  assert.equal(summary.nextExam.name, "Maths");
  assert.equal(summary.nextExam.daysAway, 4);
  assert.equal(summary.hoursNeeded, 6.5);
  assert.equal(summary.hoursDone, 0);
});

test("completing today adds its hours and one bloomed day", () => {
  const data = makeData();
  const summary = getSummary({ ...data, ...completeDay(data, today) }, today);
  assert.equal(summary.hoursDone, 2.5);
  assert.equal(summary.daysBloomed, 1);
});

test("counts opportunities but not personal events", () => {
  const time = { startDate: today, endDate: today, hoursPerDay: 1 };
  const data = {
    ...makeData(),
    opportunities: [{ id: "h", name: "Hack", type: "hackathon", ...time }],
    events: [{ id: "e", name: "Party", type: "personal", ...time }],
  };
  assert.equal(getSummary(data, today).opportunities, 1);
});

test("has no next exam when all exams are over", () => {
  assert.equal(getSummary(makeData(), "2027-02-01").nextExam, null);
});
