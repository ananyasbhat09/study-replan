// Saves the app's data in the browser with localStorage.
// localStorage can only keep text, so we use JSON to turn data into text.
// Reading or writing can fail (for example, if the browser blocks storage),
// so every function uses try/catch and the app keeps working.

import { OPPORTUNITY_TYPES, updateOldPlan } from "./opportunity.js";
import { addDays, isValidHours, PLANNER_RULES_VERSION } from "./planner.js";

export const STORAGE_KEY = "study-replan";

// Everything the app remembers, before the student adds anything.
export const emptyData = {
  subjects: [],
  hoursPerDay: null, // the usual number. null means "no valid number yet"
  hoursByDate: {}, // dates with other free hours, like { "2027-01-05": 5 }
  missedDates: [],
  completedDates: [],
  opportunities: [], // the ones the student has accepted
  events: [], // personal events
  plan: [],
  rulesVersion: PLANNER_RULES_VERSION, // the rules that made the plan
};

// These small checks make sure that saved data is what we expect.
const isText = (value) => typeof value === "string";
const isHours = (value) => Number.isFinite(value) && value > 0;
const isDate = (value) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) && addDays(value, 0) === value;

const isSubject = (item) =>
  isText(item.id) &&
  isText(item.name) &&
  isDate(item.examDate) &&
  isHours(item.hoursNeeded);

// The parts that opportunities and personal events both have.
const hasTime = (item) =>
  isText(item.id) &&
  isText(item.name) &&
  isDate(item.startDate) &&
  isDate(item.endDate) &&
  isValidHours(item.hoursPerDay);

const isEvent = (item) => hasTime(item) && item.type === "personal";

const isOpportunity = (item) =>
  hasTime(item) &&
  Object.hasOwn(OPPORTUNITY_TYPES, item.type) &&
  ["must", "nice"].includes(item.priority) &&
  // extraHours is 0 or missing when no extra hours were agreed.
  (!item.extraHours || isValidHours(item.extraHours));

const isSession = (item) =>
  isText(item.subjectId) &&
  isText(item.name) &&
  isHours(item.hours) &&
  typeof item.revision === "boolean";

const isDay = (item) =>
  isDate(item.date) &&
  typeof item.missed === "boolean" &&
  item.sessions.every(isSession);

function isValidData(data) {
  return (
    data.subjects.every(isSubject) &&
    (data.hoursPerDay === null || isValidHours(data.hoursPerDay)) &&
    Object.entries(data.hoursByDate).every(
      ([date, hours]) => isDate(date) && isValidHours(hours),
    ) &&
    data.missedDates.every(isDate) &&
    data.completedDates.every(isDate) &&
    data.opportunities.every(isOpportunity) &&
    data.events.every(isEvent) &&
    data.plan.every(isDay)
  );
}

// Loads the saved data. Always returns data that is safe to use:
//   { data, problem }
// problem is null, "blocked" (storage can't be used) or "broken" (the saved
// data can't be understood).
export function loadData() {
  let text;
  try {
    text = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return { data: emptyData, problem: "blocked" };
  }

  // Nothing is saved yet.
  if (text === null) return { data: emptyData, problem: null };

  try {
    // Older versions of the app did not save these parts. Version 0 is older
    // than any other, so the plan is made again.
    const data = {
      hoursByDate: {},
      completedDates: [],
      events: [],
      rulesVersion: 0,
      ...JSON.parse(text),
    };
    if (isValidData(data)) return { data, problem: null };
  } catch {
    // The text is not JSON, or a part is missing. Handled just below.
  }
  return { data: emptyData, problem: "broken" };
}

// Loads the saved data when the app opens. A plan made with older rules is made
// again and saved, so this happens only once. Returns the same as loadData.
export function openData(today) {
  const { data, problem } = loadData();
  const newData = updateOldPlan(data, today);
  if (newData === data) return { data, problem };
  return { data: newData, problem: saveData(newData) ? null : "blocked" };
}

// Says if the student has not added anything yet.
export function isEmpty(data) {
  return Object.keys(emptyData).every(
    (part) =>
      part === "rulesVersion" ||
      JSON.stringify(data[part]) === JSON.stringify(emptyData[part]),
  );
}

// Says if the student has a plan to continue. Data that can't be understood
// counts too, so the example never takes its place.
export function hasSavedData() {
  const { data, problem } = loadData();
  if (problem !== null) return problem === "broken";
  return !isEmpty(data);
}

// Saves the data. Returns true if it worked.
export function saveData(data) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

// Deletes the saved data. Returns true if it worked.
export function clearData() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
