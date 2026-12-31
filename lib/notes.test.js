import test from "node:test";
import assert from "node:assert/strict";
import { getDayNotes } from "./notes.js";
import { replanAll } from "./opportunity.js";
import { emptyData } from "./storage.js";

// Today is Wednesday 6 January, and the DSA exam is on Friday.
const today = "2027-01-06";
const dayBefore = "2027-01-07";
const noNotes = { cantWait: {}, moreRevision: [] };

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

const dsa = makeSubject("DSA", "2027-01-08", 3);
const mathsNote =
  "Can't wait: Maths would be short of time before its exam on 10 January.";
const revisionNote =
  "Want more DSA revision? Add free hours on an earlier day.";

test("explains a subject that can't wait, and the missing revision", () => {
  // Maths needs all 12 hours from 7 to 9 January.
  const data = makeData([dsa, makeSubject("Maths", "2027-01-10", 12)]);
  assert.deepEqual(getDayNotes(dayBefore, data, today), {
    cantWait: { Maths: mathsNote },
    moreRevision: [revisionNote],
  });
});

test("says nothing about revision when there are 2 hours of it", () => {
  const data = makeData([dsa, makeSubject("Maths", "2027-01-10", 10)]);
  assert.deepEqual(getDayNotes(dayBefore, data, today), {
    cantWait: { Maths: mathsNote },
    moreRevision: [],
  });
});

test("names the other exam that would be short", () => {
  // Maths could wait until 8 January, but Art needs all the days after it.
  const data = makeData([
    makeSubject("DSA", "2027-01-08", 4),
    makeSubject("Maths", "2027-01-10", 4),
    makeSubject("Art", "2027-01-12", 16),
  ]);
  assert.deepEqual(getDayNotes(dayBefore, data, today).cantWait, {
    Maths:
      "Can't wait: otherwise Art would be short of time before its exam on 12 January.",
  });
});

test("has a revision note for each of two exams on the next day", () => {
  const data = makeData([
    dsa,
    makeSubject("Art", "2027-01-08", 1),
    makeSubject("Maths", "2027-01-10", 12),
  ]);
  assert.deepEqual(getDayNotes(dayBefore, data, today).moreRevision, [
    revisionNote,
    "Want more Art revision? Add free hours on an earlier day.",
  ]);
});

test("adding free hours on an earlier day really gives more revision", () => {
  const data = makeData([dsa, makeSubject("Maths", "2027-01-10", 12)], {
    hoursByDate: { [today]: 8 },
  });
  assert.deepEqual(getDayNotes(dayBefore, data, today).moreRevision, []);
});

test("has no notes when the other subject waits", () => {
  const data = makeData([dsa, makeSubject("Maths", "2027-01-20", 6)]);
  assert.deepEqual(getDayNotes(dayBefore, data, today), noNotes);
});

test("does not say that a subject can't wait when it can", () => {
  // As if this day was planned with other rules.
  const data = makeData([dsa, makeSubject("Maths", "2027-01-20", 6)]);
  const maths = { subjectId: "Maths", name: "Maths", hours: 1, revision: false };
  const plan = data.plan.map((day) =>
    day.date === dayBefore
      ? { ...day, sessions: [...day.sessions, maths] }
      : day,
  );
  assert.deepEqual(getDayNotes(dayBefore, { ...data, plan }, today), noNotes);
});

test("has no notes on other days, or without a plan", () => {
  const data = makeData([dsa, makeSubject("Maths", "2027-01-10", 12)]);
  assert.deepEqual(getDayNotes(today, data, today), noNotes);
  assert.deepEqual(getDayNotes("2027-01-08", data, today), noNotes);
  assert.deepEqual(getDayNotes("2027-03-01", data, today), noNotes);
  const noHours = { ...data, hoursPerDay: null };
  assert.deepEqual(getDayNotes(dayBefore, noHours, today), noNotes);
});

test("on the day itself, does not suggest an earlier day", () => {
  const data = makeData([dsa, makeSubject("Maths", "2027-01-10", 12)]);
  assert.deepEqual(getDayNotes(dayBefore, data, dayBefore), {
    cantWait: { Maths: mathsNote },
    moreRevision: [],
  });
});

test("a completed, missed or past day has no notes", () => {
  const subjects = [dsa, makeSubject("Maths", "2027-01-10", 12)];
  const data = makeData(subjects);
  const completed = { ...data, completedDates: [dayBefore] };
  assert.deepEqual(getDayNotes(dayBefore, completed, dayBefore), noNotes);
  assert.deepEqual(getDayNotes(dayBefore, data, "2027-01-08"), noNotes);
  const missed = makeData(subjects, { missedDates: [dayBefore] });
  assert.deepEqual(getDayNotes(dayBefore, missed, today), noNotes);
});
