import test from "node:test";
import assert from "node:assert/strict";
import { getEventReport } from "./events.js";
import {
  checkOpportunity,
  getClashes,
  getClashesOf,
  getClashesOn,
  getSituation,
  replanAll,
} from "./opportunity.js";
import { emptyData } from "./storage.js";

const today = "2027-01-01";
const dsa = {
  id: "dsa",
  name: "DSA",
  examDate: "2027-01-11",
  hoursNeeded: 2,
};
const maths = { ...dsa, id: "maths", name: "Maths", examDate: "2027-01-20" };

const hackathon = {
  id: "h",
  name: "Hackathon",
  type: "hackathon",
  priority: "must",
  startDate: "2027-01-10",
  endDate: "2027-01-11",
  hoursPerDay: 24,
};
const wedding = {
  id: "w",
  name: "Wedding",
  type: "personal",
  startDate: "2027-01-10",
  endDate: "2027-01-13",
  hoursPerDay: 24,
};
const practice = {
  ...hackathon,
  id: "p",
  name: "DSA practice",
  type: "practice",
  startDate: "2027-01-09",
  endDate: "2027-01-14",
  hoursPerDay: 1,
};

const sharedDates = ["2027-01-10", "2027-01-11"];
const noClashes = { exams: [], times: [] };

function makeData(changes) {
  const data = { ...emptyData, subjects: [maths], hoursPerDay: 2, ...changes };
  return { ...data, plan: replanAll(data, today) };
}

// The names in a clash, always in the same order.
const getNames = (clash) => clash.activities.map((item) => item.name).sort();

// Checks that the only clash is the hackathon and the wedding.
function assertOverlap({ exams, times }) {
  assert.deepEqual(exams, []);
  assert.equal(times.length, 1);
  assert.deepEqual(getNames(times[0]), ["Hackathon", "Wedding"]);
  assert.deepEqual(times[0].dates, sharedDates);
}

test("bug 1: an event overlaps with an accepted hackathon", () => {
  const data = makeData({ opportunities: [hackathon] });
  assertOverlap(getEventReport(data, wedding, today).clashes);
});

test("bug 1: a hackathon overlaps with an event, before accepting", () => {
  const data = makeData({ events: [wedding] });
  const situation = getSituation(data, today);
  const result = checkOpportunity(situation, [], hackathon);
  assertOverlap(result.clashes);
  // It is a warning only, so the student can still accept it.
  assert.equal(result.status, "fits");
});

test("two opportunities or two events can overlap too", () => {
  const contest = { ...hackathon, id: "c", name: "Contest", hoursPerDay: 2 };
  const situation = getSituation(makeData(), today);
  const { clashes } = checkOpportunity(situation, [contest], hackathon);
  assert.deepEqual(getNames(clashes.times[0]), ["Contest", "Hackathon"]);

  const party = { ...wedding, id: "party", name: "Party" };
  const data = makeData({ events: [wedding] });
  const report = getEventReport(data, party, today);
  assert.deepEqual(getNames(report.clashes.times[0]), ["Party", "Wedding"]);
  assert.equal(report.clashes.times[0].dates.length, 4);
});

test("bug 2: an exam warning names everything on that date", () => {
  // The order must not matter.
  for (const list of [
    [hackathon, wedding],
    [wedding, hackathon],
  ]) {
    const { exams } = getClashes(list, [maths, dsa], today);
    assert.equal(exams.length, 1);
    assert.equal(exams[0].name, "DSA");
    assert.equal(exams[0].examDate, "2027-01-11");
    assert.deepEqual(getNames(exams[0]), ["Hackathon", "Wedding"]);
  }

  // Also when the exam and the wedding were there before the hackathon.
  const data = makeData({ subjects: [dsa], events: [wedding] });
  const result = checkOpportunity(getSituation(data, today), [], hackathon);
  assert.equal(result.status, "exam-clash");
  assert.deepEqual(getNames(result.clashes.exams[0]), ["Hackathon", "Wedding"]);
});

test("practice pauses on exam days, so it is not part of the clash", () => {
  const { exams, times } = getClashes([practice, hackathon], [dsa], today);
  assert.deepEqual(getNames(exams[0]), ["Hackathon"]);
  // It is still in the way of the all-day hackathon on the other day.
  assert.deepEqual(times[0].dates, ["2027-01-10"]);

  assert.deepEqual(getClashes([practice], [dsa], today), noClashes);
});

test("does not warn without a real clash", () => {
  // Neither is all day.
  const short = [hackathon, wedding].map((item) => ({ ...item, hoursPerDay: 2 }));
  assert.deepEqual(getClashes(short, [maths], today), noClashes);

  // One starts on the day after the other ends.
  const later = { ...wedding, startDate: "2027-01-12" };
  assert.deepEqual(getClashes([hackathon, later], [maths], today), noClashes);

  // It is already over.
  const after = "2027-01-12";
  assert.deepEqual(
    getClashes([hackathon, wedding], [dsa], after),
    noClashes,
  );
});

test("shows a clash on its days until it is gone", () => {
  const both = [hackathon, wedding];
  const on = (date, list, alsoId) =>
    getClashesOn(date, list, [maths, dsa], today, alsoId);

  assert.equal(on("2027-01-10", both).times.length, 1);
  assert.equal(on("2027-01-11", both).times.length, 1);
  // The wedding continues, but the hackathon is over.
  assert.equal(on("2027-01-13", both).times.length, 0);
  // Right after adding the wedding, all its clashes are shown, but only once.
  assert.equal(on("2027-01-13", both, "w").times.length, 1);
  assert.equal(on("2027-01-10", both, "w").times.length, 1);
  assert.equal(on("2027-01-10", both, "w").exams.length, 1);
  // Nothing takes place on this day.
  assert.deepEqual(on("2027-01-15", both), noClashes);

  // After removing the hackathon, only the wedding is on the exam day.
  const left = on("2027-01-10", [wedding]);
  assert.deepEqual(left.times, []);
  assert.deepEqual(getNames(left.exams[0]), ["Wedding"]);
});

test("the clashes of one activity leave out the others", () => {
  const party = {
    ...wedding,
    id: "party",
    name: "Party",
    startDate: "2027-01-13",
  };
  const all = [hackathon, wedding, party];
  assertOverlap(getClashesOf(hackathon, all, [maths], today));
  assert.equal(getClashesOf(wedding, all, [maths], today).times.length, 2);
});
