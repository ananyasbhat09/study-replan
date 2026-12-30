// Works out what the calendar shows. There is no screen code in this file.

import { getOpportunitiesByDate } from "./opportunity.js";
import { addDays } from "./planner.js";

// Which day of the week is it? Monday is 0 and Sunday is 6.
export function getWeekday(date) {
  const sundayFirst = new Date(`${date}T00:00:00Z`).getUTCDay();
  return (sundayFirst + 6) % 7;
}

// The same day in another month. If that month is too short, it uses its last
// day, so 1 month after 31 January is 28 February.
export function addMonths(date, months) {
  const [year, month, day] = date.split("-").map(Number);
  const firstDay = new Date(Date.UTC(year, month - 1 + months, 1));
  const first = firstDay.toISOString().slice(0, 10);
  const sameDay = addDays(first, day - 1);
  if (sameDay.slice(0, 7) === first.slice(0, 7)) return sameDay;
  return addDays(addMonths(first, 1), -1);
}

// Returns the weeks of the month that `date` is in. Each week has 7 places,
// Monday first. Places outside the month are null.
export function getMonthWeeks(date) {
  const month = date.slice(0, 7);
  const first = `${month}-01`;
  const places = Array(getWeekday(first)).fill(null);
  for (let day = first; day.startsWith(month); day = addDays(day, 1)) {
    places.push(day);
  }
  while (places.length % 7 !== 0) places.push(null);

  const weeks = [];
  for (let i = 0; i < places.length; i += 7) {
    weeks.push(places.slice(i, i + 7));
  }
  return weeks;
}

// Lists what each date has, for example { "2027-01-06": ["exam", "study"] }.
// The order is always the same, with exams first.
export function getMarksByDate(data) {
  const { subjects, plan, completedDates, opportunities, events } = data;
  const marks = {};
  function mark(date, name) {
    marks[date] ??= [];
    if (!marks[date].includes(name)) marks[date].push(name);
  }

  for (const subject of subjects) mark(subject.examDate, "exam");
  for (const day of plan) if (day.missed) mark(day.date, "missed");
  for (const date of completedDates) mark(date, "completed");
  for (const day of plan) {
    if (day.sessions.some((s) => !s.revision)) mark(day.date, "study");
    if (day.sessions.some((s) => s.revision)) mark(day.date, "revision");
  }
  const opportunityDates = getOpportunitiesByDate(opportunities, subjects);
  for (const date of Object.keys(opportunityDates)) mark(date, "opportunity");
  const eventDates = getOpportunitiesByDate(events, subjects);
  for (const date of Object.keys(eventDates)) mark(date, "event");
  return marks;
}
