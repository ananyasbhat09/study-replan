// Works out the "Upcoming" list. There is no screen code in this file.

import { addMonths } from "./calendar.js";
import { formatRange, formatRangeWithYear } from "./format.js";
import { getOpportunitiesByDate } from "./opportunity.js";

const DAY_IN_MS = 24 * 60 * 60 * 1000;

// How many days from one date to another, for example 3.
function countDaysBetween(first, last) {
  return Math.round((Date.parse(last) - Date.parse(first)) / DAY_IN_MS);
}

// Lists the next exams, opportunities and personal events, nearest first.
// Each item looks like: { id, name, type, startDate, endDate, date, daysAway }
//   type: "exam", "personal" or a type from OPPORTUNITY_TYPES
//   date: its next day. If it has already started, this can be today.
export function getUpcoming(data, today, count = 5) {
  const { subjects, opportunities, events } = data;
  const activities = [...opportunities, ...events];
  const byDate = getOpportunitiesByDate(activities, subjects);
  const datesAhead = Object.keys(byDate)
    .filter((date) => date >= today)
    .sort();

  const exams = subjects
    .filter((subject) => subject.examDate >= today)
    .map(({ id, name, examDate }) => ({
      id,
      name,
      type: "exam",
      startDate: examDate,
      endDate: examDate,
      date: examDate,
    }));

  const others = activities
    .map((activity) => ({
      id: activity.id,
      name: activity.name,
      type: activity.type,
      startDate: activity.startDate,
      endDate: activity.endDate,
      date: datesAhead.find((date) => byDate[date].includes(activity)),
    }))
    // Without a next day, it is already over.
    .filter((item) => item.date !== undefined);

  // Sorting keeps the order of items on the same date, so exams come first.
  return [...exams, ...others]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, count)
    .map((item) => ({ ...item, daysAway: countDaysBetween(today, item.date) }));
}

// The dates of an item as text, for example "3 to 4 January". More than 6 months
// away, the year is there too: "30 December 2027".
export function formatUpcomingDates({ startDate, endDate }, today) {
  const isFarAway = endDate > addMonths(today, 6);
  return isFarAway
    ? formatRangeWithYear(startDate, endDate)
    : formatRange(startDate, endDate);
}
