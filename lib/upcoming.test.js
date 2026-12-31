import test from "node:test";
import assert from "node:assert/strict";
import { emptyData } from "./storage.js";
import { formatUpcomingDates, getUpcoming } from "./upcoming.js";

const today = "2026-12-31";

const makeExam = (name, examDate) => ({
  id: name,
  name,
  examDate,
  hoursNeeded: 2,
});
const makeActivity = (name, type, startDate, endDate = startDate) => ({
  id: name,
  name,
  type,
  startDate,
  endDate,
  hoursPerDay: type === "practice" ? 1 : 24,
});

// Shows only the name and the number of days, so the tests are easy to read.
const summarize = (changes, count) =>
  getUpcoming({ ...emptyData, ...changes }, today, count).map((item) => [
    item.name,
    item.daysAway,
  ]);

test("mixes exams, opportunities and events, nearest first", () => {
  const data = {
    ...emptyData,
    subjects: [makeExam("DSA", "2027-01-11")],
    opportunities: [makeActivity("Hack", "hackathon", "2027-01-03", "2027-01-04")],
    events: [makeActivity("Wedding", "personal", "2027-01-01")],
  };
  assert.deepEqual(getUpcoming(data, today), [
    {
      id: "Wedding",
      name: "Wedding",
      type: "personal",
      startDate: "2027-01-01",
      endDate: "2027-01-01",
      date: "2027-01-01",
      daysAway: 1,
    },
    {
      id: "Hack",
      name: "Hack",
      type: "hackathon",
      startDate: "2027-01-03",
      endDate: "2027-01-04",
      date: "2027-01-03",
      daysAway: 3,
    },
    {
      id: "DSA",
      name: "DSA",
      type: "exam",
      startDate: "2027-01-11",
      endDate: "2027-01-11",
      date: "2027-01-11",
      daysAway: 11,
    },
  ]);
});

test("shows only the next 5", () => {
  const subjects = [6, 5, 4, 3, 2, 1].map((day) =>
    makeExam(`Exam ${day}`, `2027-01-0${day}`),
  );
  assert.deepEqual(
    summarize({ subjects }).map(([name]) => name),
    ["Exam 1", "Exam 2", "Exam 3", "Exam 4", "Exam 5"],
  );
});

test("leaves out what is over, and keeps what is on today", () => {
  const changes = {
    subjects: [makeExam("Old", "2026-12-30"), makeExam("Now", today)],
    events: [
      makeActivity("Past trip", "personal", "2026-12-20", "2026-12-30"),
      makeActivity("Long trip", "personal", "2026-12-20", "2027-01-05"),
    ],
  };
  assert.deepEqual(summarize(changes), [
    ["Now", 0],
    ["Long trip", 0],
  ]);
});

test("an exam comes before other things on the same day", () => {
  const changes = {
    subjects: [makeExam("DSA", "2027-01-02")],
    events: [makeActivity("Party", "personal", "2027-01-02")],
  };
  assert.deepEqual(summarize(changes), [
    ["DSA", 2],
    ["Party", 2],
  ]);
});

test("daily practice is on exam days too", () => {
  const changes = {
    subjects: [makeExam("DSA", today)],
    opportunities: [makeActivity("Practice", "practice", today, "2027-01-05")],
  };
  assert.deepEqual(summarize(changes), [
    ["DSA", 0],
    ["Practice", 0],
  ]);
});

test("is empty when there is nothing ahead", () => {
  assert.deepEqual(summarize({}), []);
});

test("shows the year only when a date is more than 6 months away", () => {
  const show = (startDate, endDate = startDate) =>
    formatUpcomingDates({ startDate, endDate }, "2026-12-31");
  assert.equal(show("2027-01-03", "2027-01-04"), "3 to 4 January");
  // Exactly 6 months after 31 December is 30 June, the last day of the month.
  assert.equal(show("2027-06-30"), "30 June");
  assert.equal(show("2027-07-01"), "1 July 2027");
  assert.equal(show("2027-12-30"), "30 December 2027");
  // It starts soon, but it ends far away.
  assert.equal(show("2026-12-31", "2027-12-30"), "31 December 2026 to 30 December 2027");
});
