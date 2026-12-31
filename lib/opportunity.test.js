import test from "node:test";
import assert from "node:assert/strict";
import {
  buildPlan,
  countPlannedHours,
  countRevisionHours,
  getWarnings,
  missDay,
} from "./planner.js";
import {
  checkOpportunity,
  findOpportunityErrors,
  getBusyHours,
  getHoursOn,
  getOpportunitiesByDate,
  getSituation,
  getStudyHours,
  replanAll,
} from "./opportunity.js";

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

const noClashes = { exams: [], times: [] };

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
    clashes: noClashes,
    changes: physicsLoses(0, 4),
    suggestions: null,
  });
});

test("hackathon 5 to 7 Jan: 2 hours short, 1 extra hour a day fixes it", () => {
  const hackathon = makeOpportunity("2027-01-05", "2027-01-07");

  assert.deepEqual(checkOpportunity(situation, [], hackathon), {
    status: "needs-changes",
    clashes: noClashes,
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
    clashes: noClashes,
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
    clashes: noClashes,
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
  activities: [{ id: "hackathon", name: "Hackathon" }],
};

test("reports a clash when the opportunity is on an exam day", () => {
  const contest = makeOpportunity("2027-01-09", "2027-01-09");

  assert.deepEqual(checkOpportunity(situation, [], contest), {
    status: "exam-clash",
    clashes: { exams: [physicsClash], times: [] },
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
    clashes: { exams: [physicsClash], times: [] },
    changes: physicsLoses(4, 4),
    suggestions: null,
  });
});

test("the day before or after an exam is not a clash", () => {
  const dayBefore = makeOpportunity("2027-01-08", "2027-01-08");
  const dayAfter = makeOpportunity("2027-01-10", "2027-01-10");

  assert.deepEqual(checkOpportunity(situation, [], dayBefore).clashes, noClashes);
  assert.deepEqual(checkOpportunity(situation, [], dayAfter).clashes, noClashes);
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

  assert.deepEqual(checkOpportunity(threeExams, [], hackathon).clashes.exams, [
    physicsClash,
    {
      subjectId: "maths",
      name: "Maths",
      examDate: "2027-01-10",
      activities: [{ id: "hackathon", name: "Hackathon" }],
    },
  ]);
});

test("an exam that is already over does not clash", () => {
  const afterExam = { ...situation, startDate: "2027-01-10" };
  const internship = makeOpportunity("2027-01-05", "2027-01-15");

  assert.deepEqual(checkOpportunity(afterExam, [], internship).clashes, noClashes);
});

test("daily practice is shorter near an exam and never clashes", () => {
  const practice = makeOpportunity("2027-01-06", "2027-01-10", {
    type: "practice",
    hoursPerDay: 1,
  });

  // The Physics exam is on 9 January.
  assert.deepEqual(getBusyHours([practice], situation.subjects), {
    "2027-01-06": 1, // A normal day.
    "2027-01-07": 0.5, // 2 days before the exam.
    "2027-01-08": 0.5,
    "2027-01-09": 0.5, // The exam day.
    "2027-01-10": 1, // Normal again.
  });

  const result = checkOpportunity(situation, [], practice);
  assert.equal(result.status, "less-revision");
  assert.deepEqual(result.clashes, noClashes);
});

// Everything the app remembers, before any opportunity is accepted.
const data = {
  subjects: situation.subjects,
  hoursPerDay: 2,
  missedDates: [],
  opportunities: [],
  plan: buildPlan(situation.subjects, 2, "2027-01-04"),
};

test("accepting extra hours makes it fit, and removing takes them away", () => {
  const hackathon = makeOpportunity("2027-01-05", "2027-01-07");
  const { suggestions } = checkOpportunity(situation, [], hackathon);
  const accepted = { ...hackathon, extraHours: suggestions.extraHoursPerDay };
  assert.equal(getStudyHours(2, [accepted]), 3);

  const withIt = { ...data, opportunities: [accepted] };
  withIt.plan = replanAll(withIt, "2027-01-04");
  assert.deepEqual(getWarnings(withIt.plan, data.subjects), []);

  const removed = { ...withIt, opportunities: [] };
  assert.deepEqual(replanAll(removed, "2027-01-04"), data.plan);
});

test("replanning keeps past days, missed days and opportunities", () => {
  const changed = {
    ...data,
    missedDates: ["2027-01-06"],
    opportunities: [
      makeOpportunity("2027-01-07", "2027-01-07", { hoursPerDay: 1 }),
    ],
  };
  const plan = replanAll(changed, "2027-01-05");

  // Monday is in the past. Thursday has 1 hour left after the opportunity.
  const hoursEachDay = plan.map((day) => countPlannedHours([day], "physics"));
  assert.deepEqual(hoursEachDay, [2, 2, 0, 1, 1]);
  assert.equal(plan[2].missed, true);
});

test("the check only counts the study that is still left", () => {
  // It is Wednesday, and 4 of the 6 hours are done.
  const today = "2027-01-06";
  const hackathon = makeOpportunity(today, "2027-01-07");

  // The last 2 hours fit on Friday, so only revision is lost.
  const result = checkOpportunity(getSituation(data, today), [], hackathon);
  assert.equal(result.status, "less-revision");
});

test("an exam that is over does not block the suggestions", () => {
  const oldExam = {
    id: "art",
    name: "Art",
    examDate: "2027-01-03",
    hoursNeeded: 5,
  };
  const withOldExam = {
    ...situation,
    subjects: [oldExam, ...situation.subjects],
  };
  const hackathon = makeOpportunity("2027-01-05", "2027-01-07");

  const { suggestions } = checkOpportunity(withOldExam, [], hackathon);
  assert.equal(suggestions.extraHoursPerDay, 1);
});

test("dropping an opportunity also drops its extra hours", () => {
  const contest = makeOpportunity("2027-01-08", "2027-01-08", {
    id: "contest",
    priority: "nice",
    extraHours: 1,
  });
  const hackathon = makeOpportunity("2027-01-05", "2027-01-07");

  // Without the contest there are only 2 hours on 4 and 8 January.
  const { suggestions } = checkOpportunity(situation, [contest], hackathon);
  assert.deepEqual(suggestions.canDrop, []);
});

test("short practice keeps its usual time near an exam", () => {
  const practice = { type: "practice", hoursPerDay: 0.25 };
  assert.equal(getHoursOn("2027-01-09", practice, situation.subjects), 0.25);
});

test("only daily practice gets shorter near an exam", () => {
  for (const type of ["contest", "personal"]) {
    const activity = { type, hoursPerDay: 1 };
    assert.equal(getHoursOn("2027-01-08", activity, situation.subjects), 1);
  }
});

test("the checker counts the shorter practice", () => {
  // There are 1.5 free hours on 7 and 8 January, and Physics needs 2 in all.
  // Practice takes 0.5 hours on both days, not 2, so the study still fits.
  const twoDays = { ...situation, hoursPerDay: 1.5, startDate: "2027-01-07" };
  const subjects = [{ ...situation.subjects[0], hoursNeeded: 2 }];
  const practice = makeOpportunity("2027-01-07", "2027-01-08", {
    type: "practice",
    hoursPerDay: 2,
  });
  const result = checkOpportunity({ ...twoDays, subjects }, [], practice);
  assert.equal(result.status, "less-revision");
  assert.deepEqual(result.changes, physicsLoses(0, 1));
});

test("the checker leaves the day before an exam to that exam", () => {
  // Maths can wait, so a contest that takes 2 of the 4 hours changes nothing.
  const maths = {
    id: "maths",
    name: "Maths",
    examDate: "2027-01-20",
    hoursNeeded: 6,
  };
  const eve = {
    subjects: [{ ...situation.subjects[0], hoursNeeded: 0.5 }, maths],
    hoursPerDay: 4.5,
    startDate: "2027-01-08",
  };
  const contest = makeOpportunity("2027-01-08", "2027-01-08", {
    hoursPerDay: 2,
  });
  assert.equal(checkOpportunity(eve, [], contest).status, "fits");
});

test("lists opportunities by date, with practice on exam days too", () => {
  const practice = makeOpportunity("2027-01-08", "2027-01-10", {
    type: "practice",
  });
  const byDate = getOpportunitiesByDate([practice]);
  assert.deepEqual(Object.keys(byDate), [
    "2027-01-08",
    "2027-01-09",
    "2027-01-10",
  ]);
  assert.deepEqual(byDate["2027-01-08"], [practice]);
});

test("finds mistakes in the opportunity form", () => {
  const check = (values) =>
    Object.keys(
      findOpportunityErrors(
        {
          name: "Hackathon",
          startDate: "2027-01-06",
          endDate: "2027-01-07",
          hoursPerDay: 24,
          ...values,
        },
        "2027-01-04",
        "2028-01-04",
      ),
    );

  assert.deepEqual(check({}), []);
  assert.deepEqual(check({ name: "  " }), ["name"]);
  assert.deepEqual(check({ startDate: "", endDate: "" }), [
    "startDate",
    "endDate",
  ]);
  assert.deepEqual(check({ startDate: "2027-01-03" }), ["startDate"]);
  assert.deepEqual(check({ endDate: "2027-01-05" }), ["endDate"]);
  assert.deepEqual(check({ endDate: "2028-01-05" }), ["endDate"]);
  assert.deepEqual(check({ hoursPerDay: 0 }), ["hoursPerDay"]);
  assert.deepEqual(check({ hoursPerDay: 25 }), ["hoursPerDay"]);
});
