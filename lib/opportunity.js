// Checks how an opportunity (hackathon, internship, contest...) changes
// the study plan. The planning itself is done by planner.js.
//
// An opportunity looks like:
//   { id, name, type, startDate, endDate, hoursPerDay, priority }
// priority is "must" or "nice". For an all-day event, use hoursPerDay: 24.

import {
  addDays,
  buildPlan,
  countPlannedHours,
  getWarnings,
  sortByExamDate,
  tidyHours,
} from "./planner.js";

const EXTRA_HOURS_STEP = 0.5;
const MAX_EXTRA_HOURS = 4;

// Adds up the busy hours on each date, for example { "2027-01-06": 3 }.
// Give this to buildPlan and missDay so they respect the opportunities.
export function getBusyHours(opportunities) {
  const busyHours = {};
  for (const { startDate, endDate, hoursPerDay } of opportunities) {
    for (let date = startDate; date <= endDate; date = addDays(date, 1)) {
      busyHours[date] = tidyHours((busyHours[date] ?? 0) + hoursPerDay);
    }
  }
  return busyHours;
}

// Adds up the revision hours a plan gives to one subject.
export function countRevisionHours(plan, subjectId) {
  let total = 0;
  for (const day of plan) {
    for (const session of day.sessions) {
      if (session.subjectId === subjectId && session.revision) {
        total += session.hours;
      }
    }
  }
  return tidyHours(total);
}

// Compares two plans. Returns what each subject loses in the second one:
//   { subjectId, name, extraHoursShort, revisionHoursLost }
export function comparePlans(planBefore, planAfter, subjects) {
  return sortByExamDate(subjects).map(({ id, name }) => ({
    subjectId: id,
    name,
    extraHoursShort: tidyHours(
      countPlannedHours(planBefore, id) - countPlannedHours(planAfter, id),
    ),
    revisionHoursLost: tidyHours(
      countRevisionHours(planBefore, id) - countRevisionHours(planAfter, id),
    ),
  }));
}

// Turns the changes from comparePlans into one status.
export function getStatus(changes) {
  if (changes.some((change) => change.extraHoursShort > 0)) {
    return "needs-changes";
  }
  if (changes.some((change) => change.revisionHoursLost > 0)) {
    return "less-revision";
  }
  return "fits";
}

// Builds the plan around these opportunities.
// `situation` is explained above checkOpportunity.
function planAround(situation, opportunities, extraHours = 0) {
  return buildPlan(
    situation.subjects,
    situation.hoursPerDay + extraHours,
    situation.startDate,
    situation.missedDates,
    getBusyHours(opportunities),
  );
}

// Looks for ways to make all study hours fit. Returns:
//   extraHoursPerDay: the smallest number that works, or null
//   canDrop: accepted "nice" opportunities that solve it if one is dropped
//   nothingWorks: true if neither idea helps
function findSuggestions(situation, accepted, opportunity) {
  const everythingFits = (plan) =>
    getWarnings(plan, situation.subjects).length === 0;

  let extraHoursPerDay = null;
  for (
    let extra = EXTRA_HOURS_STEP;
    // A day only has 24 hours.
    extra <= MAX_EXTRA_HOURS && situation.hoursPerDay + extra <= 24;
    extra += EXTRA_HOURS_STEP
  ) {
    if (everythingFits(planAround(situation, [...accepted, opportunity], extra))) {
      extraHoursPerDay = extra;
      break; // Stop at the first one, because it is the smallest.
    }
  }

  const canDrop = accepted
    .filter((item) => item.priority === "nice")
    .filter((item) => {
      const others = accepted.filter((other) => other.id !== item.id);
      return everythingFits(planAround(situation, [...others, opportunity]));
    })
    .map(({ id, name }) => ({ id, name }));

  return {
    extraHoursPerDay,
    canDrop,
    nothingWorks: extraHoursPerDay === null && canDrop.length === 0,
  };
}

// The main function. Checks what happens if the student says yes.
// `situation` holds everything the planner needs:
//   { subjects, hoursPerDay, startDate, missedDates }
//   missedDates can be left out if no day was missed.
// `accepted` is the list of opportunities already said yes to.
// Returns { status, changes, suggestions }.
// suggestions is null unless the status is "needs-changes".
export function checkOpportunity(situation, accepted, opportunity) {
  const planBefore = planAround(situation, accepted);
  const planAfter = planAround(situation, [...accepted, opportunity]);

  const changes = comparePlans(planBefore, planAfter, situation.subjects);
  const status = getStatus(changes);
  const suggestions =
    status === "needs-changes"
      ? findSuggestions(situation, accepted, opportunity)
      : null;

  return { status, changes, suggestions };
}
