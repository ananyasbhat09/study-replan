import test from "node:test";
import assert from "node:assert/strict";
import { makeExample } from "./example.js";
import { checkOpportunity } from "./opportunity.js";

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
