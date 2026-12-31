import test from "node:test";
import assert from "node:assert/strict";
import {
  completeDay,
  getHoursDone,
  missDate,
  resetDateHours,
  setDateHours,
  undoCompleted,
  undoMissed,
} from "./days.js";
import {
  checkOpportunity,
  getSituation,
  getStudyHours,
  getStudyHoursByDate,
  replanAll,
} from "./opportunity.js";
import { getWarnings } from "./planner.js";
import { emptyData } from "./storage.js";

const monday = "2027-01-04";
const maths = {
  id: "maths",
  name: "Maths",
  examDate: "2027-01-07",
  hoursNeeded: 4,
};
const physics = {
  id: "physics",
  name: "Physics",
  examDate: "2027-01-09",
  hoursNeeded: 4,
};
const hackathon = {
  id: "hackathon",
  name: "Hackathon",
  type: "hackathon",
  startDate: "2027-01-05",
  endDate: "2027-01-07",
  hoursPerDay: 24,
  priority: "must",
};

// Makes the app's data and its plan, with 2 usual hours a day.
function makeData(changes, today = monday) {
  return change({ ...emptyData, hoursPerDay: 2 }, changes, today);
}

// Does what the app does after every change: plan again from today.
function change(data, changes, today = monday) {
  const newData = { ...data, ...changes };
  return { ...newData, plan: replanAll(newData, today) };
}

// Turns a day into short text, for example "maths 2, maths revision 1".
function describeDay(data, date) {
  const day = data.plan.find((item) => item.date === date);
  if (day.missed) return "missed";
  return day.sessions
    .map((s) => `${s.subjectId}${s.revision ? " revision" : ""} ${s.hours}`)
    .join(", ");
}

test("each day uses its own free hours", () => {
  // The exam is 11 days away.
  const subject = { ...maths, examDate: "2027-01-15", hoursNeeded: 8 };
  const data = makeData({
    subjects: [subject],
    hoursByDate: { "2027-01-05": 5, "2027-01-06": 1 },
  });

  assert.equal(describeDay(data, "2027-01-04"), "maths 2");
  assert.equal(describeDay(data, "2027-01-05"), "maths 5");
  assert.equal(describeDay(data, "2027-01-06"), "maths 1");
  assert.equal(describeDay(data, "2027-01-07"), "");
  assert.deepEqual(getWarnings(data.plan, data.subjects), []);
});

test("sets the hours of one date, and goes back to the usual number", () => {
  const data = makeData({ subjects: [maths] });
  const longDay = change(data, setDateHours(data, "2027-01-05", 1));
  assert.equal(describeDay(longDay, "2027-01-05"), "maths 1");
  assert.equal(describeDay(longDay, "2027-01-06"), "maths 1, maths revision 1");

  // Changing the usual number does not change that date.
  const moreHours = change(longDay, { hoursPerDay: 1.5 });
  assert.equal(describeDay(moreHours, "2027-01-05"), "maths 1");

  const reset = change(longDay, resetDateHours(longDay, "2027-01-05"));
  assert.deepEqual(reset, data);
});

test("revision and warnings use the hours of each date", () => {
  const subjects = [maths, physics];
  // With 0.5 hours on Friday, Physics needs 1.5 hours of Wednesday.
  const short = makeData({ subjects, hoursByDate: { "2027-01-08": 0.5 } });
  assert.equal(
    describeDay(short, "2027-01-06"),
    "maths revision 0.5, physics 1.5",
  );
  assert.deepEqual(getWarnings(short.plan, subjects), []);

  const tooShort = makeData({
    subjects,
    hoursByDate: { "2027-01-05": 0.5, "2027-01-06": 0.5 },
  });
  assert.deepEqual(getWarnings(tooShort.plan, subjects), [
    { subjectId: "maths", name: "Maths", hoursShort: 1 },
  ]);
});

test("extra hours are added to each date, up to 24", () => {
  const accepted = [{ ...hackathon, extraHours: 1 }];
  assert.equal(getStudyHours(2, accepted), 3);
  assert.deepEqual(
    getStudyHoursByDate({ "2027-01-04": 5, "2027-01-08": 23.5 }, accepted),
    { "2027-01-04": 6, "2027-01-08": 24 },
  );
});

test("the opportunity checker uses the hours of each date", () => {
  const subjects = [{ ...physics, hoursNeeded: 6 }];
  const check = (hoursByDate) => {
    const data = makeData({ subjects, hoursByDate });
    return checkOpportunity(getSituation(data, monday), [], hackathon);
  };

  // Only Monday and Friday are left for study.
  assert.equal(check({}).status, "needs-changes");
  assert.equal(check({}).suggestions.extraHoursPerDay, 1);
  assert.equal(check({ "2027-01-08": 4 }).status, "less-revision");
  assert.equal(
    check({ "2027-01-08": 3 }).suggestions.extraHoursPerDay,
    0.5,
  );
});

test("later changes do not change completed work", () => {
  const start = makeData({ subjects: [maths, physics] });
  let data = change(start, completeDay(start, monday));
  const today = data.plan[0];

  // More hours, other hours today, a nearer exam, and a deleted subject.
  data = change(data, { hoursPerDay: 5 });
  data = change(data, setDateHours(data, monday, 1));
  data = change(data, {
    subjects: [{ ...maths, id: "art", examDate: "2027-01-06" }, ...data.subjects],
  });
  assert.deepEqual(data.plan[0], today);
  // Monday's 2 hours are done, so only 2 more are planned.
  assert.equal(describeDay(data, "2027-01-05"), "art 4, art revision 1");
  // Physics can wait, so the fifth hour before the Maths exam stays free.
  assert.equal(describeDay(data, "2027-01-06"), "maths 2, maths revision 2");

  data = change(data, { subjects: [physics] });
  assert.deepEqual(data.plan[0], today);
});

test("undoing completed work plans today again", () => {
  const start = makeData({ subjects: [maths] });
  const done = change(start, completeDay(start, monday));
  assert.deepEqual(done.plan, start.plan);

  const moreHours = change(done, { hoursPerDay: 3 });
  assert.equal(describeDay(moreHours, monday), "maths 2");
  const undone = change(moreHours, undoCompleted(moreHours, monday));
  assert.equal(describeDay(undone, monday), "maths 3");
});

test("a day can't be both completed and missed", () => {
  const start = makeData({ subjects: [maths] });

  const done = change(start, completeDay(start, monday));
  assert.deepEqual(missDate(done, monday), {});

  const missed = change(start, missDate(start, monday));
  assert.equal(describeDay(missed, monday), "missed");
  assert.deepEqual(completeDay(missed, monday), {});

  const undone = change(missed, undoMissed(missed, monday));
  assert.deepEqual(undone, start);
});

test("an opportunity takes nothing from completed work", () => {
  const start = makeData({ subjects: [{ ...physics, hoursNeeded: 6 }] });
  const contest = { ...hackathon, startDate: monday, endDate: monday };
  const check = (data) =>
    checkOpportunity(getSituation(data, monday), [], contest).status;

  assert.equal(check(start), "less-revision");
  assert.equal(check(change(start, completeDay(start, monday))), "fits");
});

test("an exam today still clashes when today is completed", () => {
  const start = makeData({ subjects: [{ ...maths, examDate: monday }, physics] });
  const done = change(start, completeDay(start, monday));
  const contest = { ...hackathon, startDate: monday, endDate: monday };

  const result = checkOpportunity(getSituation(done, monday), [], contest);
  assert.equal(result.status, "exam-clash");
});

test("counts the study hours done, without revision or missed days", () => {
  const wednesday = "2027-01-06";
  const start = makeData({ subjects: [maths, physics] });
  // Monday and Tuesday are in the past, so they count as done.
  assert.equal(getHoursDone(start, monday, "maths"), 0);
  assert.equal(getHoursDone(start, wednesday, "maths"), 4);

  // Wednesday is Maths revision, which is not a study hour.
  const done = change(start, completeDay(start, wednesday), wednesday);
  assert.equal(getHoursDone(done, wednesday, "maths"), 4);

  const missed = change(start, missDate(start, monday), wednesday);
  assert.equal(getHoursDone(missed, wednesday, "maths"), 2);

  // Today counts only once it is completed.
  const today = change(start, completeDay(start, monday));
  assert.equal(getHoursDone(today, monday, "maths"), 2);
});
