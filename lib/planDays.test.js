import test from "node:test";
import assert from "node:assert/strict";
import { missDate, setDateHours } from "./days.js";
import { replanAll } from "./opportunity.js";
import { getDaysAhead } from "./planDays.js";
import { groupFreeDays } from "./planner.js";
import { emptyData } from "./storage.js";

const today = "2027-01-04";

const makeSubject = (name, examDate, hoursNeeded) => ({
  id: name,
  name,
  examDate,
  hoursNeeded,
});

// 4 free hours a day. `changes` can replace any part of the data.
function makeData(subjects, changes = {}) {
  const data = { ...emptyData, hoursPerDay: 4, subjects, ...changes };
  return { ...data, plan: replanAll(data, today) };
}

const getDay = (data, date) =>
  getDaysAhead(data, today).find((day) => day.date === date);

test("shows the last exam, which is after the last day of the plan", () => {
  const data = makeData([
    makeSubject("Maths", "2027-01-06", 4),
    makeSubject("DDCO", "2027-01-08", 4),
  ]);
  assert.equal(data.plan.at(-1).date, "2027-01-07");

  const days = getDaysAhead(data, today);
  assert.deepEqual(
    days.map((day) => day.date),
    ["2027-01-05", "2027-01-06", "2027-01-07", "2027-01-08"],
  );
  assert.deepEqual(days.at(-1), {
    date: "2027-01-08",
    missed: false,
    sessions: [],
    hasExam: true,
    examOnly: true,
  });
});

test("two last exams on the same date make one day", () => {
  const data = makeData([
    makeSubject("Maths", "2027-01-06", 2),
    makeSubject("DDCO", "2027-01-06", 2),
  ]);
  assert.deepEqual(
    getDaysAhead(data, today).map((day) => day.date),
    ["2027-01-05", "2027-01-06"],
  );
});

test("an exam tomorrow is shown, but today and past exams are not", () => {
  const data = makeData([
    makeSubject("Java", "2027-01-02", 2),
    makeSubject("Maths", today, 2),
    makeSubject("DDCO", "2027-01-05", 2),
  ]);
  assert.deepEqual(
    getDaysAhead(data, today).map((day) => day.date),
    ["2027-01-05"],
  );
});

test("an exam day with study is not an exam-only day", () => {
  // DDCO needs every free hour, so there is also study on 6 January.
  const data = makeData([
    makeSubject("Maths", "2027-01-06", 4),
    makeSubject("DDCO", "2027-01-08", 12),
  ]);
  const day = getDay(data, "2027-01-06");
  assert.ok(day.sessions.length > 0);
  assert.equal(day.hasExam, true);
  assert.equal(day.examOnly, false);
});

// Both subjects are finished early, so there is no study on 8 January.
const quietExam = "2027-01-08";
const quietSubjects = [
  makeSubject("Maths", quietExam, 1),
  makeSubject("DDCO", "2027-01-20", 1),
];

test("an exam is never hidden in a group of free days", () => {
  const data = makeData(quietSubjects);
  assert.equal(getDay(data, quietExam).examOnly, true);

  const groups = groupFreeDays(getDaysAhead(data, today));
  const group = groups.find((days) => days.some((d) => d.date === quietExam));
  assert.equal(group.length, 1);
  // The normal free days after it are still in one group.
  assert.ok(groups.some((days) => days.length > 1));
});

test("an exam day the student changed keeps its buttons", () => {
  const data = makeData(quietSubjects);
  const missed = { ...data, ...missDate(data, quietExam) };
  assert.equal(getDay(missed, quietExam).examOnly, false);

  const otherHours = { ...data, ...setDateHours(data, quietExam, 2) };
  assert.equal(getDay(otherHours, quietExam).examOnly, false);
  assert.equal(getDay(otherHours, quietExam).hasExam, true);
});

test("does not change the plan", () => {
  const data = makeData(quietSubjects);
  const before = structuredClone(data);
  getDaysAhead(data, today);
  assert.deepEqual(data, before);
});
