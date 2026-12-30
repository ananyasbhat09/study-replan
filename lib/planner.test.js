import test from "node:test";
import assert from "node:assert/strict";
import { addDays, buildPlan } from "./planner.js";

// Small helper so the tests are short to write.
function makeSubject(name, examDate, hoursNeeded) {
  return { id: name, name, examDate, hoursNeeded };
}

// Turns a plan into short text, for example "2027-01-04: Maths 2".
function describePlan(plan) {
  return plan.map((day) => {
    const sessions = day.sessions.map((s) => `${s.name} ${s.hours}`);
    return `${day.date}: ${sessions.join(", ") || "free"}`;
  });
}

test("plans Maths, then Physics, then a free day", () => {
  const subjects = [
    makeSubject("Maths", "2027-01-07", 4),
    makeSubject("Physics", "2027-01-09", 4),
  ];

  assert.deepEqual(describePlan(buildPlan(subjects, 2, "2027-01-04")), [
    "2027-01-04: Maths 2", // Monday
    "2027-01-05: Maths 2", // Tuesday
    "2027-01-06: Physics 2", // Wednesday
    "2027-01-07: Physics 2", // Thursday
    "2027-01-08: free", // Friday
  ]);
});

test("puts the nearest exam first, even if it was added last", () => {
  const subjects = [
    makeSubject("Physics", "2027-01-06", 2),
    makeSubject("Maths", "2027-01-05", 2),
  ];

  assert.deepEqual(describePlan(buildPlan(subjects, 2, "2027-01-04")), [
    "2027-01-04: Maths 2",
    "2027-01-05: Physics 2",
  ]);
});

test("plans the subject added first when exams are on the same date", () => {
  const subjects = [
    makeSubject("Physics", "2027-01-06", 2),
    makeSubject("Maths", "2027-01-06", 2),
  ];

  assert.deepEqual(describePlan(buildPlan(subjects, 2, "2027-01-04")), [
    "2027-01-04: Physics 2",
    "2027-01-05: Maths 2",
  ]);
});

test("gives leftover hours in a day to the next subject", () => {
  const subjects = [
    makeSubject("Maths", "2027-01-05", 1),
    makeSubject("Physics", "2027-01-06", 3),
  ];

  assert.deepEqual(describePlan(buildPlan(subjects, 3, "2027-01-04")), [
    "2027-01-04: Maths 1, Physics 2",
    "2027-01-05: Physics 1",
  ]);
});

test("never plans a subject on or after its exam date", () => {
  const subjects = [
    makeSubject("Maths", "2027-01-05", 10),
    makeSubject("Physics", "2027-01-07", 2),
  ];

  // Maths still needs hours, but its exam has arrived, so it must stop.
  assert.deepEqual(describePlan(buildPlan(subjects, 2, "2027-01-04")), [
    "2027-01-04: Maths 2",
    "2027-01-05: Physics 2",
    "2027-01-06: free",
  ]);
});

test("returns an empty plan when there are no subjects", () => {
  assert.deepEqual(buildPlan([], 2, "2027-01-04"), []);
});

test("does not change the original subjects", () => {
  const subjects = [makeSubject("Maths", "2027-01-07", 4)];
  buildPlan(subjects, 2, "2027-01-04");
  assert.deepEqual(subjects, [makeSubject("Maths", "2027-01-07", 4)]);
});

test("addDays moves across months, years and leap days", () => {
  assert.equal(addDays("2027-01-31", 1), "2027-02-01");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
  // Clocks change on this date in New York.
  assert.equal(addDays("2027-03-14", 1), "2027-03-15");
});
