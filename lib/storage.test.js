import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { replanAll } from "./opportunity.js";
import { PLANNER_RULES_VERSION } from "./planner.js";
import {
  clearData,
  emptyData,
  hasSavedData,
  loadData,
  openData,
  saveData,
  STORAGE_KEY,
} from "./storage.js";

// Tests run without a browser, so this is a small pretend localStorage.
let saved;
beforeEach(() => {
  saved = new Map();
  globalThis.window = {
    localStorage: {
      getItem: (key) => saved.get(key) ?? null,
      setItem: (key, text) => saved.set(key, text),
      removeItem: (key) => saved.delete(key),
    },
  };
});

// Data with something in every part. Tuesday 5 January was missed.
function makeData() {
  const data = {
    subjects: [
      { id: "1", name: "Maths", examDate: "2027-01-14", hoursNeeded: 16 },
    ],
    hoursPerDay: 2,
    hoursByDate: { "2027-01-07": 4 },
    missedDates: ["2027-01-05"],
    completedDates: ["2027-01-04"],
    opportunities: [
      {
        id: "2",
        name: "Hack Fest",
        type: "hackathon",
        startDate: "2027-01-08",
        endDate: "2027-01-09",
        hoursPerDay: 24,
        priority: "must",
        extraHours: 1,
      },
    ],
    events: [
      {
        id: "3",
        name: "Wedding",
        type: "personal",
        startDate: "2027-01-06",
        endDate: "2027-01-06",
        hoursPerDay: 1,
      },
    ],
    plan: [],
    rulesVersion: PLANNER_RULES_VERSION,
  };
  // Planned on Monday, before it was completed.
  const plan = replanAll({ ...data, completedDates: [] }, "2027-01-04");
  return { ...data, plan };
}

test("loads exactly what was saved", () => {
  const data = makeData();
  assert.equal(saveData(data), true);
  assert.deepEqual(loadData(), { data, problem: null });
});

test("starts empty when nothing is saved, and does not save anything", () => {
  assert.deepEqual(loadData(), { data: emptyData, problem: null });
  assert.equal(saved.size, 0);
});

test("the empty data can be saved and loaded", () => {
  saveData(emptyData);
  assert.deepEqual(loadData(), { data: emptyData, problem: null });
});

test("starts empty when the saved data is broken", () => {
  const good = makeData();
  const brokenTexts = [
    "",
    "not json",
    "null",
    "[]",
    "{}",
    '{"subjects":',
    JSON.stringify({ ...good, subjects: [null] }),
    JSON.stringify({ ...good, subjects: "Maths" }),
    JSON.stringify({ ...good, hoursPerDay: "2" }),
    JSON.stringify({ ...good, hoursPerDay: 25 }),
    JSON.stringify({ ...good, missedDates: ["2027-02-31"] }),
    JSON.stringify({ ...good, completedDates: "2027-01-04" }),
    JSON.stringify({ ...good, hoursByDate: null }),
    JSON.stringify({ ...good, events: [{ name: "Wedding" }] }),
    JSON.stringify({ ...good, events: good.opportunities }),
    JSON.stringify({ ...good, hoursByDate: { "2027-01-07": 25 } }),
    JSON.stringify({ ...good, hoursByDate: { tomorrow: 3 } }),
    JSON.stringify({ ...good, plan: [{ date: "2027-01-04" }] }),
    JSON.stringify({
      ...good,
      opportunities: [{ ...good.opportunities[0], type: "holiday" }],
    }),
  ];

  for (const text of brokenTexts) {
    saved.set(STORAGE_KEY, text);
    assert.deepEqual(loadData(), { data: emptyData, problem: "broken" }, text);
    // Loading must not change what is saved.
    assert.equal(saved.get(STORAGE_KEY), text);
  }
});

test("still works when storage is blocked", () => {
  globalThis.window = {
    get localStorage() {
      throw new Error("Blocked");
    },
  };

  assert.deepEqual(loadData(), { data: emptyData, problem: "blocked" });
  assert.equal(saveData(makeData()), false);
  assert.equal(clearData(), false);
});

test("says when saving fails because storage is full", () => {
  window.localStorage.setItem = () => {
    throw new Error("Full");
  };
  assert.equal(saveData(makeData()), false);
});

test("clears the saved data", () => {
  saveData(makeData());
  assert.equal(clearData(), true);
  assert.deepEqual(loadData(), { data: emptyData, problem: null });
});

test("opening on a later day keeps past days and missed days", () => {
  const monday = makeData();
  saveData(monday);

  // The app is opened on Thursday. Nothing has changed.
  const { data } = loadData();
  assert.deepEqual(data.plan, monday.plan);

  // The first change on Thursday only plans Thursday and later again.
  const thursday = "2027-01-07";
  const changed = replanAll({ ...data, hoursPerDay: 1 }, thursday);
  const isPast = (day) => day.date < thursday;
  assert.deepEqual(changed.filter(isPast), monday.plan.filter(isPast));
  assert.equal(changed[1].missed, true);
  assert.notDeepEqual(changed, monday.plan);
});

test("data saved by the version before events still loads", () => {
  const { events, rulesVersion, ...old } = makeData();
  assert.equal(events.length, 1);
  assert.equal(rulesVersion, PLANNER_RULES_VERSION);
  saved.set(STORAGE_KEY, JSON.stringify(old));

  assert.deepEqual(loadData(), {
    data: { ...old, events: [], rulesVersion: 0 },
    problem: null,
  });
});

test("data saved by the oldest version still loads", () => {
  // That version did not have hoursByDate, completedDates and events.
  const old = {
    subjects: [
      { id: "1", name: "Maths", examDate: "2027-01-07", hoursNeeded: 2 },
    ],
    hoursPerDay: 2,
    missedDates: [],
    opportunities: [],
    plan: [
      {
        date: "2027-01-04",
        missed: false,
        sessions: [
          { subjectId: "1", name: "Maths", hours: 2, revision: false },
        ],
      },
    ],
  };
  saved.set(STORAGE_KEY, JSON.stringify(old));

  assert.deepEqual(loadData(), {
    data: {
      ...old,
      hoursByDate: {},
      completedDates: [],
      events: [],
      rulesVersion: 0,
    },
    problem: null,
  });
});

test("knows if there is a plan to continue", () => {
  assert.equal(hasSavedData(), false);

  saveData(makeData());
  assert.equal(hasSavedData(), true);
  clearData();
  assert.equal(hasSavedData(), false);

  // For example, after adding one subject and deleting it again.
  saveData(emptyData);
  assert.equal(hasSavedData(), false);
  saveData({ ...emptyData, hoursPerDay: 2 });
  assert.equal(hasSavedData(), true);
});

test("saved data that is broken still counts as saved", () => {
  saved.set(STORAGE_KEY, "not JSON");
  assert.equal(hasSavedData(), true);
});

test("there is no plan to continue when storage is blocked", () => {
  globalThis.window = {};
  assert.equal(hasSavedData(), false);
});

// A plan made with the old rules, without a version. The Maths exam is on
// Wednesday, and the old rules put Physics on Tuesday, although it can wait.
const makeSession = (name, hours, revision = false) => ({
  subjectId: name,
  name,
  hours,
  revision,
});
const tuesday = "2027-01-05";
const oldData = {
  subjects: [
    { id: "Maths", name: "Maths", examDate: "2027-01-06", hoursNeeded: 2 },
    { id: "Physics", name: "Physics", examDate: "2027-01-08", hoursNeeded: 4 },
  ],
  hoursPerDay: 4,
  hoursByDate: {},
  missedDates: [],
  completedDates: [],
  opportunities: [],
  events: [],
  plan: [
    {
      date: "2027-01-04",
      missed: false,
      sessions: [makeSession("Maths", 2), makeSession("Maths", 2, true)],
    },
    {
      date: tuesday,
      missed: false,
      sessions: [makeSession("Maths", 2, true), makeSession("Physics", 2)],
    },
    {
      date: "2027-01-06",
      missed: false,
      sessions: [makeSession("Physics", 2), makeSession("Physics", 2, true)],
    },
    {
      date: "2027-01-07",
      missed: false,
      sessions: [makeSession("Physics", 2, true)],
    },
  ],
};
const saveText = (data) => saved.set(STORAGE_KEY, JSON.stringify(data));

test("a plan without a version is made again from today, and saved", () => {
  saveText(oldData);
  const { data, problem } = openData(tuesday);

  assert.equal(problem, null);
  assert.deepEqual(data.plan[0], oldData.plan[0]);
  assert.deepEqual(data.plan[1].sessions, [makeSession("Maths", 2, true)]);
  assert.deepEqual(data.plan[2].sessions, [makeSession("Physics", 4)]);

  // It is saved with the new version, and only the plan has changed.
  assert.deepEqual(loadData().data, data);
  assert.deepEqual(data, {
    ...oldData,
    plan: data.plan,
    rulesVersion: PLANNER_RULES_VERSION,
  });
});

test("a plan with an older version is made again too", () => {
  saveText({ ...oldData, rulesVersion: PLANNER_RULES_VERSION - 1 });
  const { data } = openData(tuesday);
  assert.deepEqual(data.plan[1].sessions, [makeSession("Maths", 2, true)]);
  assert.equal(data.rulesVersion, PLANNER_RULES_VERSION);
});

test("a completed today stays the same when the plan is made again", () => {
  saveText({ ...oldData, completedDates: [tuesday] });
  const { data } = openData(tuesday);

  assert.deepEqual(data.completedDates, [tuesday]);
  assert.deepEqual(data.plan.slice(0, 2), oldData.plan.slice(0, 2));
  // 2 hours of Physics are done, so only 2 more are planned.
  assert.deepEqual(data.plan[2].sessions, [
    makeSession("Physics", 2),
    makeSession("Physics", 2, true),
  ]);
});

test("making the plan again keeps everything else", () => {
  const { rulesVersion, ...old } = makeData();
  saveText(old);
  const thursday = "2027-01-07";
  const { data } = openData(thursday);

  // Past days, also the missed one, and all the other parts.
  const isPast = (day) => day.date < thursday;
  assert.deepEqual(data.plan.filter(isPast), old.plan.filter(isPast));
  assert.equal(data.plan[1].missed, true);
  assert.deepEqual({ ...data, plan: old.plan }, { ...old, rulesVersion });
});

test("a missed today stays missed when the plan is made again", () => {
  const plan = oldData.plan.map((day) =>
    day.date === tuesday ? { ...day, missed: true, sessions: [] } : day,
  );
  saveText({ ...oldData, plan, missedDates: [tuesday] });
  const { data } = openData(tuesday);
  assert.deepEqual(data.plan[1], plan[1]);
  assert.deepEqual(data.missedDates, [tuesday]);
});

test("the plan is made again only once", () => {
  saveText(oldData);
  openData(tuesday);
  const text = saved.get(STORAGE_KEY);

  // The next day, nothing is planned or saved again.
  window.localStorage.setItem = () => assert.fail("It must not save.");
  const { data } = openData("2027-01-06");
  assert.equal(JSON.stringify(data), text);
});

test("without free hours, the old plan waits", () => {
  saveText({ ...oldData, hoursPerDay: null });
  const { data, problem } = openData(tuesday);
  assert.equal(problem, null);
  assert.deepEqual(data.plan, oldData.plan);
});

test("opening saves nothing when there is nothing to make again", () => {
  assert.deepEqual(openData(tuesday), { data: emptyData, problem: null });
  assert.equal(saved.size, 0);

  saved.set(STORAGE_KEY, "not JSON");
  assert.deepEqual(openData(tuesday), { data: emptyData, problem: "broken" });
  assert.equal(saved.get(STORAGE_KEY), "not JSON");
});

test("shows the new plan even if it can't be saved", () => {
  saveText(oldData);
  window.localStorage.setItem = () => {
    throw new Error("Full");
  };
  const { data, problem } = openData(tuesday);
  assert.equal(problem, "blocked");
  assert.deepEqual(data.plan[1].sessions, [makeSession("Maths", 2, true)]);
});

test("an old save without any plans does not count as a plan", () => {
  const { rulesVersion, ...oldEmpty } = emptyData;
  assert.equal(rulesVersion, PLANNER_RULES_VERSION);
  saveText(oldEmpty);
  assert.equal(hasSavedData(), false);
});
