import test from "node:test";
import assert from "node:assert/strict";
import { missDate } from "./days.js";
import { addEvent, getEventReport, removeEvent } from "./events.js";
import { checkOpportunity, getSituation, replanAll } from "./opportunity.js";
import { countPlannedHours } from "./planner.js";
import { emptyData } from "./storage.js";

const monday = "2027-01-04";

// 2 free hours a day from Monday. Physics needs 6 hours, exam on Saturday 9.
function makeData(changes = {}) {
  const data = {
    ...emptyData,
    hoursPerDay: 2,
    subjects: [
      { id: "p", name: "Physics", examDate: "2027-01-09", hoursNeeded: 6 },
    ],
    ...changes,
  };
  return { ...data, plan: replanAll(data, monday) };
}

function makeEvent(startDate, endDate, hoursPerDay = 24) {
  const name = "Family function";
  return { id: "e", name, type: "personal", startDate, endDate, hoursPerDay };
}

// The study hours on each day of the plan.
const studyEachDay = (data) =>
  data.plan.map((day) => countPlannedHours([day], "p"));

test("the plan is rebuilt around an event", () => {
  const event = makeEvent("2027-01-05", "2027-01-05", 1);
  const data = makeData(addEvent(emptyData, event));
  assert.deepEqual(studyEachDay(data), [2, 1, 2, 1, 0]);

  // Removing it brings the old plan back.
  assert.deepEqual(makeData(removeEvent(data, "e")), makeData());
});

test("reports when an event changes nothing", () => {
  // With 3 hours a day, study ends on Tuesday and Wednesday is free.
  const data = makeData({ hoursPerDay: 3 });
  const event = makeEvent("2027-01-06", "2027-01-06");
  assert.deepEqual(getEventReport(data, event, monday), {
    changedDays: 0,
    losses: [],
    clashes: { exams: [], times: [] },
  });
});

test("reports study and revision that no longer fits", () => {
  // Only Monday and Friday are left, so 4 of the 6 hours fit.
  const event = makeEvent("2027-01-05", "2027-01-07");
  assert.deepEqual(getEventReport(makeData(), event, monday), {
    changedDays: 4,
    losses: [
      {
        subjectId: "p",
        name: "Physics",
        extraHoursShort: 2,
        revisionHoursLost: 4,
      },
    ],
    clashes: { exams: [], times: [] },
  });
});

test("reports an exam on a day of the event", () => {
  const event = makeEvent("2027-01-09", "2027-01-10");
  const clash = {
    subjectId: "p",
    name: "Physics",
    examDate: "2027-01-09",
    activities: [{ id: "e", name: "Family function" }],
  };
  const clashes = { exams: [clash], times: [] };
  assert.deepEqual(getEventReport(makeData(), event, monday).clashes, clashes);

  // This also works before the free hours are filled in.
  const noHours = { ...makeData(), hoursPerDay: null };
  assert.deepEqual(getEventReport(noHours, event, monday), {
    changedDays: 0,
    losses: [],
    clashes,
  });
});

test("the checker counts events but never suggests dropping one", () => {
  const contest = {
    ...makeEvent("2027-01-08", "2027-01-08"),
    id: "contest",
    type: "contest",
    priority: "must",
  };
  const check = (data) =>
    checkOpportunity(getSituation(data, monday), [], contest);

  assert.equal(check(makeData()).status, "less-revision");

  // Dropping this event would solve it, but only extra hours are suggested.
  const event = makeEvent("2027-01-06", "2027-01-07");
  const result = check(makeData({ events: [event] }));
  assert.equal(result.status, "needs-changes");
  assert.deepEqual(result.suggestions, {
    extraHoursPerDay: 1,
    canDrop: [],
    nothingWorks: false,
  });
});

test("events stay in the plan after a missed day", () => {
  const event = makeEvent("2027-01-05", "2027-01-05", 1);
  const data = makeData({ events: [event] });
  const missed = makeData({ ...data, ...missDate(data, monday) });
  assert.deepEqual(studyEachDay(missed), [0, 1, 2, 2, 1]);
});
