// Turns dates and hours into text for the screen.

import { addDays } from "./planner.js";

// `options` says which parts of the date to show.
// Using UTC on both sides means time zones can't shift the day.
function format(date, options) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    ...options,
    timeZone: "UTC",
  });
}

// For example, "7 January 2027".
export function formatDate(date) {
  return format(date, { day: "numeric", month: "long", year: "numeric" });
}

// For example, "Thursday, 7 January 2027".
export function formatDay(date) {
  return format(date, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// For example, "January 2027".
export function formatMonth(date) {
  return format(date, { month: "long", year: "numeric" });
}

// For example, "1 to 11 January", "30 January to 2 February" or "7 January".
export function formatRange(first, last) {
  const dayAndMonth = { day: "numeric", month: "long" };
  const end = format(last, dayAndMonth);
  if (first === last) return end;
  const sameMonth = first.slice(0, 7) === last.slice(0, 7);
  return `${format(first, sameMonth ? { day: "numeric" } : dayAndMonth)} to ${end}`;
}

// The same with the year. For example, "2 to 5 February 2027" or
// "30 December 2026 to 2 January 2027".
export function formatRangeWithYear(first, last) {
  const sameYear = first.slice(0, 4) === last.slice(0, 4);
  if (sameYear) return `${formatRange(first, last)} ${last.slice(0, 4)}`;
  return `${formatDate(first)} to ${formatDate(last)}`;
}

// For example, "today", "tomorrow" or "in 3 days".
export function formatDaysAway(days) {
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  return `in ${days} days`;
}

// For example, "1 hour" or "2.5 hours". `kind` can add a word: "2 study hours".
export function formatHours(hours, kind = "") {
  const word = hours === 1 ? "hour" : "hours";
  return kind ? `${hours} ${kind} ${word}` : `${hours} ${word}`;
}

// Turns a loss from comparePlans into text, for example
// "2 study hours and 1 revision hour".
export function formatLoss({ extraHoursShort, revisionHoursLost }) {
  const parts = [];
  if (extraHoursShort > 0) parts.push(formatHours(extraHoursShort, "study"));
  if (revisionHoursLost > 0) {
    parts.push(formatHours(revisionHoursLost, "revision"));
  }
  return parts.join(" and ");
}

// For example, "Hackathon", "Hackathon and Wedding" or "A, B and C".
function formatList(items) {
  if (items.length === 1) return items[0];
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

// Turns sorted dates into text, with days in a row together. For example,
// "10 to 11 January and 13 January".
export function formatDates(dates) {
  const ranges = [];
  for (const date of dates) {
    const range = ranges.at(-1);
    if (range && addDays(range.last, 1) === date) range.last = date;
    else ranges.push({ first: date, last: date });
  }
  return formatList(ranges.map(({ first, last }) => formatRange(first, last)));
}

// These two turn a clash from getClashes into a sentence.
export function formatExamClash({ name, examDate, activities }) {
  const names = formatList(activities.map((activity) => activity.name));
  return `Your ${name} exam is on ${formatDate(examDate)}, the same day as ${names}.`;
}

export function formatTimeClash({ activities, dates }) {
  const names = formatList(activities.map((activity) => activity.name));
  return `${names} overlap on ${formatDates(dates)}.`;
}
