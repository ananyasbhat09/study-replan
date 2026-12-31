import test from "node:test";
import assert from "node:assert/strict";
import { emptyData } from "./storage.js";
import { getFirstViewId, getViewId, VIEWS } from "./views.js";

test("every view has its own address", () => {
  for (const { id } of VIEWS) assert.equal(getViewId(`#${id}`, "x"), id);
  assert.equal(new Set(VIEWS.map((view) => view.id)).size, 4);
});

test("an address without a real view uses the first view", () => {
  assert.equal(getViewId("", "dashboard"), "dashboard");
  assert.equal(getViewId("#", "dashboard"), "dashboard");
  assert.equal(getViewId("#party", "subjects"), "subjects");
});

test("opens Subjects first when there are none", () => {
  assert.equal(getFirstViewId(emptyData, false), "subjects");
  const data = { ...emptyData, subjects: [{ id: "a" }] };
  assert.equal(getFirstViewId(data, false), "dashboard");
  assert.equal(getFirstViewId(data, true), "check");
});
