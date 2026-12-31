// Counts the numbers for the four cards at the top of the page.

import { getHoursDone } from "./days.js";
import { tidyHours } from "./planner.js";
import { getUpcoming } from "./upcoming.js";

// Returns:
//   nextExam: { id, name, date, daysAway, ... } or null (see getUpcoming)
//   hoursDone and hoursNeeded: study hours of all subjects together
//   daysBloomed: days that the student marked as completed
//   opportunities: how many are accepted
export function getSummary(data, today) {
  const { subjects, opportunities, completedDates } = data;
  const onlyExams = { subjects, opportunities: [], events: [] };
  const addUp = (numbers) =>
    tidyHours(numbers.reduce((sum, number) => sum + number, 0));

  return {
    nextExam: getUpcoming(onlyExams, today, 1)[0] ?? null,
    hoursDone: addUp(subjects.map(({ id }) => getHoursDone(data, today, id))),
    hoursNeeded: addUp(subjects.map(({ hoursNeeded }) => hoursNeeded)),
    daysBloomed: completedDates.length,
    opportunities: opportunities.length,
  };
}
