import test from "node:test";
import assert from "node:assert/strict";
import { EXAM, getDemo, HACKATHON } from "./demo.js";

const FRIDAY = 4;
const SATURDAY = 5;

test("starts with a hackathon that needs a small change", () => {
  const { result } = getDemo(EXAM.start, HACKATHON.start);
  assert.equal(result.status, "needs-changes");
  assert.equal(result.suggestions.extraHoursPerDay, 1);
});

test("the answer changes when something is moved", () => {
  assert.equal(getDemo(FRIDAY, 3).result.status, "exam-clash");
  assert.equal(getDemo(FRIDAY, SATURDAY).result.status, "fits");
  assert.equal(getDemo(SATURDAY, 0).result.status, "less-revision");
});

test("there is always a way to make the demo fit", () => {
  for (let exam = EXAM.first; exam <= EXAM.last; exam++) {
    for (let start = HACKATHON.first; start <= HACKATHON.last; start++) {
      const { suggestions } = getDemo(exam, start).result;
      assert.ok(!suggestions?.nothingWorks, `exam ${exam}, start ${start}`);
    }
  }
});

test("shows buds on study days, but not during the hackathon", () => {
  const { days } = getDemo(FRIDAY, 1);
  assert.deepEqual(
    days.map((day) => day?.plant ?? null),
    ["bud", null, null, "bud", null, null, null],
  );
});
