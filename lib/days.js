// What the student says about single days: missed, completed or other hours.
// `data` is everything the app remembers (see emptyData in storage.js).
// The functions that change something return only the parts that changed.

import { addDays, countPlannedHours, markDayMissed } from "./planner.js";

// The first day that can still be planned. Usually this is today. When today's
// work is completed it must not change any more, so planning starts tomorrow.
export function getPlanStart({ completedDates = [] }, today) {
  return completedDates.includes(today) ? addDays(today, 1) : today;
}

// Marks a day as completed. A missed day can't be completed.
export function completeDay({ missedDates, completedDates }, date) {
  if (missedDates.includes(date) || completedDates.includes(date)) return {};
  return { completedDates: [...completedDates, date] };
}

export function undoCompleted({ completedDates }, date) {
  return { completedDates: completedDates.filter((item) => item !== date) };
}

// Marks a day as missed. A completed day can't be missed.
export function missDate({ missedDates, completedDates, plan }, date) {
  if (missedDates.includes(date) || completedDates.includes(date)) return {};
  return {
    missedDates: [...missedDates, date],
    plan: markDayMissed(plan, date),
  };
}

export function undoMissed({ missedDates }, date) {
  return { missedDates: missedDates.filter((item) => item !== date) };
}

// Sets the free hours for one date only.
export function setDateHours({ hoursByDate }, date, hours) {
  return { hoursByDate: { ...hoursByDate, [date]: hours } };
}

// Goes back to the usual free hours on one date.
export function resetDateHours({ hoursByDate }, date) {
  const others = Object.entries(hoursByDate).filter(([key]) => key !== date);
  return { hoursByDate: Object.fromEntries(others) };
}

// Adds up the study hours that are done for one subject. Past days count
// unless they were missed. Today counts once it is completed.
export function getHoursDone(data, today, subjectId) {
  const start = getPlanStart(data, today);
  const doneDays = data.plan.filter((day) => day.date < start);
  return countPlannedHours(doneDays, subjectId);
}
