import test from "node:test";
import assert from "node:assert/strict";
import { makeExample, makeExampleData } from "./example.js";
import { checkOpportunity } from "./opportunity.js";
import { countPlannedHours } from "./planner.js";

test("the example needs a small change, which 1 extra hour a day fixes", () => {
  const today = "2026-12-30";
  const { subject, hoursPerDay, opportunity } = makeExample(today);
  assert.equal(subject.examDate, "2027-01-05");

  const result = checkOpportunity(
    { subjects: [{ id: "1", ...subject }], hoursPerDay, startDate: today },
    [],
    { ...opportunity, id: "2", type: "hackathon", hoursPerDay: 24 },
  );
  assert.equal(result.status, "needs-changes");
  assert.equal(result.changes[0].extraHoursShort, 2);
  assert.equal(result.suggestions.extraHoursPerDay, 1);
});

test("the example data has a plan with all its study hours", () => {
  const { data, opportunity } = makeExampleData("2026-12-30");
  assert.equal(data.subjects[0].name, "Physics");
  assert.equal(data.plan[0].date, "2026-12-30");
  assert.equal(countPlannedHours(data.plan, "example"), 6);
  // The hackathon is not accepted. It only fills the form.
  assert.deepEqual(data.opportunities, []);
  assert.equal(opportunity.name, "Hackathon");
});
