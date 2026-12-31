import test from "node:test";
import assert from "node:assert/strict";
import {
  addDays,
  buildPlan,
  countPlannedHours,
  getRevisionNotes,
  getWarnings,
  groupFreeDays,
  markDayMissed,
  missDay,
  replan,
} from "./planner.js";

// Small helper so the tests are short to write.
function makeSubject(name, examDate, hoursNeeded) {
  return { id: name, name, examDate, hoursNeeded };
}

// Turns a plan into short text, for example "2027-01-04: Maths 2"
// or "2027-01-06: Maths revision 2".
function describePlan(plan) {
  return plan.map((day) => {
    if (day.missed) return `${day.date}: missed`;
    const sessions = day.sessions.map((s) =>
      s.revision ? `${s.name} revision ${s.hours}` : `${s.name} ${s.hours}`,
    );
    return `${day.date}: ${sessions.join(", ") || "free"}`;
  });
}

test("plans Maths, then Physics, with revision before each exam", () => {
  const subjects = [
    makeSubject("Maths", "2027-01-07", 4),
    makeSubject("Physics", "2027-01-09", 4),
  ];

  assert.deepEqual(describePlan(buildPlan(subjects, 2, "2027-01-04")), [
    "2027-01-04: Maths 2", // Monday
    "2027-01-05: Maths 2", // Tuesday
    "2027-01-06: Maths revision 2", // Wednesday
    "2027-01-07: Physics 2", // Thursday
    "2027-01-08: Physics 2", // Friday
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
  const plan = buildPlan(subjects, 2, "2027-01-04");

  assert.deepEqual(describePlan(plan), [
    "2027-01-04: Physics 2",
    "2027-01-05: Maths 2", // No spare hours, so no revision.
  ]);
  assert.deepEqual(getWarnings(plan, subjects), []);
});

test("gives leftover hours in a day to the next subject", () => {
  const subjects = [
    makeSubject("Maths", "2027-01-06", 1),
    makeSubject("Physics", "2027-01-07", 3),
  ];

  assert.deepEqual(describePlan(buildPlan(subjects, 4, "2027-01-04")), [
    "2027-01-04: Maths 1, Maths revision 2, Physics 1",
    "2027-01-05: Maths revision 2", // The day before the Maths exam.
    "2027-01-06: Physics 2, Physics revision 2",
  ]);
});

test("the day before an exam, a subject that can wait gets no time", () => {
  const subjects = [
    makeSubject("Maths", "2027-01-05", 1),
    makeSubject("Physics", "2027-01-07", 6),
  ];

  // 2 of the 5 hours on Monday stay free. Physics fits on the next two days.
  assert.deepEqual(describePlan(buildPlan(subjects, 5, "2027-01-04")), [
    "2027-01-04: Maths 1, Maths revision 2",
    "2027-01-05: Physics 5",
    "2027-01-06: Physics 1, Physics revision 2",
  ]);
});

test("the day before an exam, a subject that can't wait gets what it needs", () => {
  const subjects = [
    makeSubject("Maths", "2027-01-05", 1),
    makeSubject("Physics", "2027-01-06", 6),
  ];
  const plan = buildPlan(subjects, 5, "2027-01-04");

  // Tuesday has room for 5 of the 6 hours, so Physics needs 1 on Monday.
  assert.deepEqual(describePlan(plan), [
    "2027-01-04: Maths 1, Maths revision 2, Physics 1",
    "2027-01-05: Physics 5",
  ]);
  assert.deepEqual(getWarnings(plan, subjects), []);
});

test("the day before an exam, other subjects are not revised", () => {
  const subjects = [
    makeSubject("Maths", "2027-01-05", 1),
    makeSubject("Physics", "2027-01-06", 0),
  ];
  assert.deepEqual(describePlan(buildPlan(subjects, 8, "2027-01-04")), [
    "2027-01-04: Maths 1, Maths revision 2",
    "2027-01-05: Physics revision 2",
  ]);
});

test("two exams on the next day both count as exam subjects", () => {
  const subjects = [
    makeSubject("Maths", "2027-01-05", 1),
    makeSubject("Art", "2027-01-05", 1),
    makeSubject("Physics", "2027-01-20", 6),
  ];
  assert.equal(
    describePlan(buildPlan(subjects, 8, "2027-01-04"))[0],
    "2027-01-04: Maths 1, Maths revision 2, Art 1, Art revision 2",
  );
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
    "2027-01-06: Physics revision 2",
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

// The Maths and Physics example, used by the missed-day tests below.
const exampleSubjects = [
  makeSubject("Maths", "2027-01-07", 4),
  makeSubject("Physics", "2027-01-09", 4),
];

// Builds the example plan, then misses each date in the order given.
function missDates(dates) {
  let plan = buildPlan(exampleSubjects, 2, "2027-01-04");
  for (const date of dates) {
    plan = missDay(plan, exampleSubjects, 2, date);
  }
  return plan;
}

test("miss Tuesday: everything still fits", () => {
  const plan = missDates(["2027-01-05"]);

  assert.deepEqual(describePlan(plan), [
    "2027-01-04: Maths 2",
    "2027-01-05: missed",
    "2027-01-06: Maths 2",
    "2027-01-07: Physics 2",
    "2027-01-08: Physics 2",
  ]);
  assert.deepEqual(plan[1].sessions, []);
  assert.deepEqual(getWarnings(plan, exampleSubjects), []);
});

test("miss Tuesday and Wednesday: Maths is short by 2 hours", () => {
  const plan = missDates(["2027-01-05", "2027-01-06"]);

  assert.deepEqual(describePlan(plan), [
    "2027-01-04: Maths 2",
    "2027-01-05: missed",
    "2027-01-06: missed",
    "2027-01-07: Physics 2",
    "2027-01-08: Physics 2",
  ]);
  assert.deepEqual(getWarnings(plan, exampleSubjects), [
    { subjectId: "Maths", name: "Maths", hoursShort: 2 },
  ]);
});

test("missing days in any order gives the same plan", () => {
  assert.deepEqual(
    missDates(["2027-01-06", "2027-01-05"]),
    missDates(["2027-01-05", "2027-01-06"]),
  );
  // These two days are not next to each other.
  assert.deepEqual(
    missDates(["2027-01-07", "2027-01-04"]),
    missDates(["2027-01-04", "2027-01-07"]),
  );
});

test("missing the same day twice changes nothing more", () => {
  assert.deepEqual(
    missDates(["2027-01-05", "2027-01-05"]),
    missDates(["2027-01-05"]),
  );
});

test("missing the last day warns about the hours that were lost", () => {
  const plan = missDates(["2027-01-05", "2027-01-08"]);

  assert.equal(describePlan(plan).at(-1), "2027-01-08: missed");
  assert.deepEqual(getWarnings(plan, exampleSubjects), [
    { subjectId: "Physics", name: "Physics", hoursShort: 2 },
  ]);
});

test("missing a date outside the plan changes nothing", () => {
  assert.deepEqual(missDates(["2027-02-01"]), missDates([]));
});

test("warns even when no day was missed", () => {
  const subjects = [makeSubject("Maths", "2027-01-05", 5)];
  const plan = buildPlan(subjects, 2, "2027-01-04");

  assert.deepEqual(getWarnings(plan, subjects), [
    { subjectId: "Maths", name: "Maths", hoursShort: 3 },
  ]);
});

test("decimal hours stay tidy", () => {
  const subjects = [
    makeSubject("Maths", "2027-01-07", 3.3),
    makeSubject("Physics", "2027-01-09", 1.5),
  ];
  const plan = buildPlan(subjects, 1.1, "2027-01-04");

  assert.deepEqual(describePlan(plan), [
    "2027-01-04: Maths 1.1",
    "2027-01-05: Maths 1.1",
    "2027-01-06: Maths 1.1",
    "2027-01-07: Physics 1.1",
    "2027-01-08: Physics 0.4, Physics revision 0.7",
  ]);
  assert.deepEqual(getWarnings(plan, subjects), []);
});

// Maths finishes early here, so there are free days before the revision days.
const earlySubjects = [makeSubject("Maths", "2027-01-14", 4)];

test("revises on the last 2 days before the exam", () => {
  const plan = buildPlan(earlySubjects, 2, "2026-12-30");

  assert.deepEqual(describePlan(plan), [
    "2026-12-30: Maths 2",
    "2026-12-31: Maths 2",
    "2027-01-01: free",
    "2027-01-02: free",
    "2027-01-03: free",
    "2027-01-04: free",
    "2027-01-05: free",
    "2027-01-06: free",
    "2027-01-07: free",
    "2027-01-08: free",
    "2027-01-09: free",
    "2027-01-10: free",
    "2027-01-11: free",
    "2027-01-12: Maths revision 2",
    "2027-01-13: Maths revision 2",
  ]);
  assert.deepEqual(getRevisionNotes(plan, earlySubjects), []);
});

test("revision does not count towards the study hours", () => {
  const plan = buildPlan(earlySubjects, 2, "2026-12-30");
  assert.equal(countPlannedHours(plan, "Maths"), 4);
});

test("missing a revision day gives a note, not a warning", () => {
  const plan = buildPlan(earlySubjects, 2, "2026-12-30");
  const newPlan = missDay(plan, earlySubjects, 2, "2027-01-13");

  assert.deepEqual(describePlan(newPlan).slice(-2), [
    "2027-01-12: Maths revision 2",
    "2027-01-13: missed",
  ]);
  assert.deepEqual(getWarnings(newPlan, earlySubjects), []);
  assert.deepEqual(getRevisionNotes(newPlan, earlySubjects), [
    { subjectId: "Maths", name: "Maths", revisionHours: 2, targetHours: 4 },
  ]);
});

test("missing a day after some revision only replans the study hours left", () => {
  // Wednesday had Maths revision, so Physics had not started yet.
  const plan = missDates(["2027-01-07"]);

  assert.deepEqual(describePlan(plan).slice(-3), [
    "2027-01-06: Maths revision 2",
    "2027-01-07: missed",
    "2027-01-08: Physics 2",
  ]);
  assert.deepEqual(getWarnings(plan, exampleSubjects), [
    { subjectId: "Physics", name: "Physics", hoursShort: 2 },
  ]);
});

test("gives notes for subjects with less than 4 hours of revision", () => {
  const plan = missDates([]);

  assert.deepEqual(getRevisionNotes(plan, exampleSubjects), [
    { subjectId: "Maths", name: "Maths", revisionHours: 2, targetHours: 4 },
    { subjectId: "Physics", name: "Physics", revisionHours: 0, targetHours: 4 },
  ]);
});

test("revises when a later exam has plenty of time", () => {
  const subjects = [
    makeSubject("Maths", "2027-01-07", 4),
    makeSubject("Physics", "2027-01-30", 10),
  ];
  const plan = buildPlan(subjects, 2, "2027-01-04");

  assert.equal(describePlan(plan)[2], "2027-01-06: Maths revision 2");
  assert.deepEqual(getWarnings(plan, subjects), []);
});

test("gives revision only part of a day when only part can be spared", () => {
  const subjects = [
    makeSubject("Maths", "2027-01-07", 4),
    makeSubject("Physics", "2027-01-09", 5),
  ];

  // From Wednesday there are 6 free hours and Physics needs 5, so 1 is spare.
  assert.deepEqual(describePlan(buildPlan(subjects, 2, "2027-01-04")), [
    "2027-01-04: Maths 2",
    "2027-01-05: Maths 2",
    "2027-01-06: Maths revision 1, Physics 1",
    "2027-01-07: Physics 2",
    "2027-01-08: Physics 2",
  ]);
});

test("missed days and busy hours are not spare", () => {
  // Without Friday, Physics needs all of Wednesday and Thursday.
  const expected = ["2027-01-06: Physics 2", "2027-01-07: Physics 2"];
  const friday = "2027-01-08";
  const start = "2027-01-04";

  const missed = buildPlan(exampleSubjects, 2, start, [friday]);
  assert.deepEqual(describePlan(missed).slice(2, 4), expected);

  const busy = buildPlan(exampleSubjects, 2, start, [], { [friday]: 2 });
  assert.deepEqual(describePlan(busy).slice(2, 4), expected);
});

test("revision does not make short study hours worse", () => {
  const subjects = [
    makeSubject("Maths", "2027-01-07", 4),
    makeSubject("Physics", "2027-01-09", 10),
  ];
  const plan = buildPlan(subjects, 2, "2027-01-04");

  // Physics gets all 6 hours after Maths is finished.
  assert.equal(countPlannedHours(plan, "Physics"), 6);
  assert.deepEqual(getWarnings(plan, subjects), [
    { subjectId: "Physics", name: "Physics", hoursShort: 4 },
  ]);
});

test("changing free hours keeps past days and missed days", () => {
  const plan = missDates(["2027-01-04", "2027-01-07"]);
  const missed = ["2027-01-04", "2027-01-07"];

  // Today is Wednesday, and there are now 3 free hours a day.
  const newPlan = replan(plan, exampleSubjects, 3, "2027-01-06", missed);
  assert.deepEqual(describePlan(newPlan), [
    "2027-01-04: missed",
    "2027-01-05: Maths 2", // Still 2 hours, because it is in the past.
    "2027-01-06: Maths 2, Physics 1",
    "2027-01-07: missed",
    "2027-01-08: Physics 3",
  ]);
});

test("a new subject is planned from today, not in the past", () => {
  const maths = [exampleSubjects[0]];
  const plan = buildPlan(maths, 2, "2027-01-04");
  const newPlan = replan(plan, exampleSubjects, 2, "2027-01-06");

  assert.deepEqual(newPlan.slice(0, 2), plan.slice(0, 2));
  assert.equal(countPlannedHours(newPlan, "Physics"), 4);
});

test("undoing a missed day brings the old plan back", () => {
  const start = "2027-01-04";
  const missed = missDates(["2027-01-06"]);

  assert.deepEqual(
    replan(missed, exampleSubjects, 2, start, []),
    missDates([]),
  );
});

test("revision gives way when a future day can't be used", () => {
  // Today is Monday. Friday is not possible, so Wednesday becomes study.
  const plan = replan(missDates([]), exampleSubjects, 2, "2027-01-04", [
    "2027-01-08",
  ]);

  assert.equal(describePlan(plan)[2], "2027-01-06: Physics 2");
  assert.deepEqual(getWarnings(plan, exampleSubjects), []);
});

test("planning again respects busy hours", () => {
  const busyHours = { "2027-01-05": 1 };
  const plan = replan([], exampleSubjects, 2, "2027-01-04", [], busyHours);

  assert.deepEqual(describePlan(plan).slice(0, 3), [
    "2027-01-04: Maths 2",
    "2027-01-05: Maths 1",
    "2027-01-06: Maths 1, Maths revision 1",
  ]);
});

test("groups free days in a row, but not missed days", () => {
  const plan = buildPlan(earlySubjects, 2, "2026-12-30", ["2027-01-05"]);
  const groups = groupFreeDays(plan);

  // 2 study days, 1 to 4 Jan, the missed day, 6 to 11 Jan, 2 revision days.
  assert.deepEqual(
    groups.map((group) => group.length),
    [1, 1, 4, 1, 6, 1, 1],
  );
  assert.deepEqual(groups.flat(), plan);
});

test("free days with different labels are not grouped together", () => {
  const plan = buildPlan(earlySubjects, 2, "2026-12-30");
  const getLabel = (day) => (day.date === "2027-01-05" ? "Contest" : "");

  // 2 study days, 1 to 4 Jan, 5 Jan, 6 to 11 Jan, 2 revision days.
  assert.deepEqual(
    groupFreeDays(plan, getLabel).map((group) => group.length),
    [1, 1, 4, 1, 6, 1, 1],
  );
});

test("missing a past day does not change the other past days", () => {
  // Today is Wednesday. There were 2 free hours, but now there are 3.
  const today = "2027-01-06";
  const plan = missDates([]);
  const marked = markDayMissed(plan, "2027-01-04");
  const newPlan = replan(marked, exampleSubjects, 3, today, ["2027-01-04"]);

  assert.deepEqual(describePlan(newPlan), [
    "2027-01-04: missed",
    "2027-01-05: Maths 2", // Still 2 hours, because that is what was studied.
    "2027-01-06: Maths 2, Maths revision 1", // The missed hours move here.
    "2027-01-07: Physics 3",
    "2027-01-08: Physics 1, Physics revision 2",
  ]);
  // The original plan is not changed.
  assert.equal(plan[0].missed, false);
});
