import test from "node:test";
import assert from "node:assert/strict";
import {
  buildPlan,
  countPlannedHours,
  countRevisionHours,
  getWarnings,
  missDay,
} from "./planner.js";
import { checkOpportunity, getBusyHours } from "./opportunity.js";

// 2 free hours a day from Monday 2027-01-04. Physics needs 6 hours.
const situation = {
  subjects: [
    { id: "physics", name: "Physics", examDate: "2027-01-09", hoursNeeded: 6 },
  ],
  hoursPerDay: 2,
  startDate: "2027-01-04",
};

// Makes an all-day "must" hackathon. `changes` can replace any part of it.
function makeOpportunity(startDate, endDate, changes = {}) {
  return {
    id: "hackathon",
    name: "Hackathon",
    type: "hackathon",
    startDate,
    endDate,
    hoursPerDay: 24,
    priority: "must",
    ...changes,
  };
}

// What Physics loses, in the shape checkOpportunity returns.
function physicsLoses(extraHoursShort, revisionHoursLost) {
  return [
    { subjectId: "physics", name: "Physics", extraHoursShort, revisionHoursLost },
  ];
}

test("no opportunity: everything fits, with 4 hours of revision", () => {
  const plan = buildPlan(situation.subjects, 2, "2027-01-04");

  assert.deepEqual(getWarnings(plan, situation.subjects), []);
  assert.equal(countRevisionHours(plan, "physics"), 4);
});

test("hackathon 6 to 7 Jan: only revision is lost", () => {
  const hackathon = makeOpportunity("2027-01-06", "2027-01-07");

  assert.deepEqual(checkOpportunity(situation, [], hackathon), {
    status: "less-revision",
    clashes: [],
    changes: physicsLoses(0, 4),
    suggestions: null,
  });
});

test("hackathon 5 to 7 Jan: 2 hours short, 1 extra hour a day fixes it", () => {
  const hackathon = makeOpportunity("2027-01-05", "2027-01-07");

  assert.deepEqual(checkOpportunity(situation, [], hackathon), {
    status: "needs-changes",
    clashes: [],
    changes: physicsLoses(2, 4),
    suggestions: { extraHoursPerDay: 1, canDrop: [], nothingWorks: false },
  });
});

test("fits when the opportunity takes no study or revision time", () => {
  // With 3 free hours a day, Physics is finished on 5 January
  // and revision starts on 7 January. So 6 January is a free day.
  const moreTime = { ...situation, hoursPerDay: 3 };
  const contest = makeOpportunity("2027-01-06", "2027-01-06");

  assert.deepEqual(checkOpportunity(moreTime, [], contest), {
    status: "fits",
    clashes: [],
    changes: physicsLoses(0, 0),
    suggestions: null,
  });
});

test("suggests dropping a nice opportunity, but never a must", () => {
  const hackathon = makeOpportunity("2027-01-06", "2027-01-07");
  const contest = makeOpportunity("2027-01-08", "2027-01-08", {
    id: "contest",
    name: "Contest",
    priority: "nice",
  });

  const nice = checkOpportunity(situation, [contest], hackathon);
  assert.equal(nice.status, "needs-changes");
  assert.deepEqual(nice.suggestions.canDrop, [
    { id: "contest", name: "Contest" },
  ]);

  const mustContest = { ...contest, priority: "must" };
  const must = checkOpportunity(situation, [mustContest], hackathon);
  assert.deepEqual(must.suggestions.canDrop, []);
});

test("says so when nothing works", () => {
  const internship = makeOpportunity("2027-01-04", "2027-01-08");

  assert.deepEqual(checkOpportunity(situation, [], internship), {
    status: "needs-changes",
    clashes: [],
    changes: physicsLoses(6, 4),
    suggestions: { extraHoursPerDay: null, canDrop: [], nothingWorks: true },
  });
});

test("does not blame the opportunity for hours that were already short", () => {
  const tooMuch = {
    ...situation,
    subjects: [{ ...situation.subjects[0], hoursNeeded: 20 }],
  };
  // This is after the exam, so it changes nothing.
  const later = makeOpportunity("2027-01-10", "2027-01-11");

  assert.equal(checkOpportunity(tooMuch, [], later).status, "fits");
});

test("adds up busy hours when opportunities share a day", () => {
  const practice = makeOpportunity("2027-01-04", "2027-01-06", {
    hoursPerDay: 0.5,
  });
  const contest = makeOpportunity("2027-01-05", "2027-01-05", {
    hoursPerDay: 1,
  });

  assert.deepEqual(getBusyHours([practice, contest], []), {
    "2027-01-04": 0.5,
    "2027-01-05": 1.5,
    "2027-01-06": 0.5,
  });
});

test("rebuilding after a missed day respects the busy hours", () => {
  const { subjects, hoursPerDay, startDate } = situation;
  // Daily practice takes 1 of the 2 free hours on 6 and 7 January.
  const practice = makeOpportunity("2027-01-06", "2027-01-07", {
    hoursPerDay: 1,
  });
  const busyHours = getBusyHours([practice], subjects);
  const plan = buildPlan(subjects, hoursPerDay, startDate, [], busyHours);
  const newPlan = missDay(plan, subjects, hoursPerDay, startDate, busyHours);

  const hoursEachDay = newPlan.map((day) => countPlannedHours([day], "physics"));
  assert.deepEqual(hoursEachDay, [0, 2, 1, 1, 2]);
  assert.equal(newPlan[0].missed, true);
});

test("the check also respects days that were already missed", () => {
  const missedMonday = { ...situation, missedDates: ["2027-01-04"] };
  const hackathon = makeOpportunity("2027-01-06", "2027-01-07");

  // Only 5 and 8 January are left, so 4 of the 6 hours fit.
  const result = checkOpportunity(missedMonday, [], hackathon);
  assert.equal(result.status, "needs-changes");
  assert.equal(result.changes[0].extraHoursShort, 2);
  assert.equal(result.suggestions.extraHoursPerDay, 1);
});

const physicsClash = {
  subjectId: "physics",
  name: "Physics",
  examDate: "2027-01-09",
};

test("reports a clash when the opportunity is on an exam day", () => {
  const contest = makeOpportunity("2027-01-09", "2027-01-09");

  assert.deepEqual(checkOpportunity(situation, [], contest), {
    status: "exam-clash",
    clashes: [physicsClash],
    changes: physicsLoses(0, 0),
    suggestions: null,
  });
});

test("a clash comes before short study hours, with no suggestions", () => {
  // Ending the day before the exam, extra study hours can fix it.
  const noClash = makeOpportunity("2027-01-05", "2027-01-08");
  const result = checkOpportunity(situation, [], noClash);
  assert.equal(result.suggestions.extraHoursPerDay, 4);

  // One day longer includes the exam, so there is no fix to suggest.
  const clash = makeOpportunity("2027-01-05", "2027-01-09");
  assert.deepEqual(checkOpportunity(situation, [], clash), {
    status: "exam-clash",
    clashes: [physicsClash],
    changes: physicsLoses(4, 4),
    suggestions: null,
  });
});

test("the day before or after an exam is not a clash", () => {
  const dayBefore = makeOpportunity("2027-01-08", "2027-01-08");
  const dayAfter = makeOpportunity("2027-01-10", "2027-01-10");

  assert.deepEqual(checkOpportunity(situation, [], dayBefore).clashes, []);
  assert.deepEqual(checkOpportunity(situation, [], dayAfter).clashes, []);
});

test("lists every exam that clashes, nearest first", () => {
  const threeExams = {
    ...situation,
    subjects: [
      { id: "art", name: "Art", examDate: "2027-01-20", hoursNeeded: 1 },
      { id: "maths", name: "Maths", examDate: "2027-01-10", hoursNeeded: 1 },
      ...situation.subjects,
    ],
  };
  const hackathon = makeOpportunity("2027-01-09", "2027-01-10");

  assert.deepEqual(checkOpportunity(threeExams, [], hackathon).clashes, [
    physicsClash,
    { subjectId: "maths", name: "Maths", examDate: "2027-01-10" },
  ]);
});

test("an exam that is already over does not clash", () => {
  const afterExam = { ...situation, startDate: "2027-01-10" };
  const internship = makeOpportunity("2027-01-05", "2027-01-15");

  assert.deepEqual(checkOpportunity(afterExam, [], internship).clashes, []);
});

test("daily practice pauses on exam days and never clashes", () => {
  const practice = makeOpportunity("2027-01-08", "2027-01-10", {
    type: "practice",
    hoursPerDay: 1,
  });

  // Nothing on 9 January, the day of the Physics exam.
  assert.deepEqual(getBusyHours([practice], situation.subjects), {
    "2027-01-08": 1,
    "2027-01-10": 1,
  });

  const result = checkOpportunity(situation, [], practice);
  assert.equal(result.status, "less-revision");
  assert.deepEqual(result.clashes, []);
});
