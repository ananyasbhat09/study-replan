import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { EXAM, getDemo, HACKATHON } from "./demo.js";
import { openApp, saveChange } from "./start.js";
import { emptyData, saveData, STORAGE_KEY } from "./storage.js";

const today = "2027-01-04";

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

const ownPlan = {
  ...emptyData,
  subjects: [
    { id: "1", name: "Maths", examDate: "2027-01-14", hoursNeeded: 4 },
  ],
};
const emptyApp = {
  data: emptyData,
  problem: null,
  isExample: false,
  opportunity: null,
};

test("the app starts empty for a new visitor", () => {
  assert.deepEqual(openApp("", today), emptyApp);
  assert.deepEqual(openApp("?other", today), emptyApp);
});

test("only ?example opens the example, and it is not saved", () => {
  const { data, isExample, opportunity } = openApp("?example", today);
  assert.equal(isExample, true);
  assert.equal(data.subjects[0].name, "Physics");
  assert.equal(opportunity.name, "Hackathon");
  assert.equal(saved.size, 0);
});

test("changes in the example are never saved", () => {
  const { data, isExample } = openApp("?example", today);
  assert.equal(saveChange({ ...data, hoursPerDay: 5 }, isExample), null);
  assert.equal(saved.size, 0);
  // So the next normal visit starts empty.
  assert.deepEqual(openApp("", today), emptyApp);
});

test("a saved plan is opened, not the example", () => {
  saveData(ownPlan);
  const text = saved.get(STORAGE_KEY);
  const { data, isExample } = openApp("?example", today);
  assert.equal(isExample, false);
  assert.deepEqual(data, ownPlan);
  assert.equal(saved.get(STORAGE_KEY), text);
});

test("the example does not replace a plan saved in another tab", () => {
  const { data, isExample } = openApp("?example", today);
  saveData(ownPlan);
  saveChange(data, isExample);
  assert.deepEqual(openApp("", today).data, ownPlan);
});

test("a plan that can't be read is not hidden by the example", () => {
  saved.set(STORAGE_KEY, "not JSON");
  const { problem, isExample } = openApp("?example", today);
  assert.equal(problem, "broken");
  assert.equal(isExample, false);
  assert.equal(saved.get(STORAGE_KEY), "not JSON");
});

test("the student's own changes are saved", () => {
  assert.equal(saveChange(ownPlan, false), null);
  assert.deepEqual(openApp("", today).data, ownPlan);

  window.localStorage.setItem = () => {
    throw new Error("Full");
  };
  assert.equal(saveChange(ownPlan, false), "blocked");
});

test("playing with the demo saves nothing", () => {
  const { result } = getDemo(EXAM.last, HACKATHON.last);
  assert.equal(result.changes[0].name, "Your exam");
  assert.equal(saved.size, 0);
  assert.deepEqual(openApp("", today), emptyApp);
});
