// Checks how an opportunity (hackathon, internship, contest...) changes
// the study plan. The planning itself is done by planner.js.
//
// An opportunity looks like:
//   { id, name, type, startDate, endDate, hoursPerDay, priority, extraHours }
// extraHours is optional: the extra study hours per day the student agreed to
// when accepting it. They count on every day while it is accepted.
// priority is "must" or "nice". For an all-day event, use hoursPerDay: 24.
// The type "practice" is special: daily practice gets shorter near an exam
// (see getHoursOn).

import { getPlanStart } from "./days.js";
import {
  addDays,
  buildPlan,
  countPlannedHours,
  countRevisionHours,
  getRemainingSubjects,
  getWarnings,
  PLANNER_RULES_VERSION,
  replan,
  sortByExamDate,
  tidyHours,
} from "./planner.js";

const EXTRA_HOURS_STEP = 0.5;
export const MAX_EXTRA_HOURS = 4;
export const ALL_DAY_HOURS = 24;

// Daily practice is shorter on an exam day and on the days just before it:
// enough to keep a streak.
export const SHORT_PRACTICE_DAYS = 2;
export const SHORT_PRACTICE_HOURS = 0.5;

// The types a student can choose, with the names shown on the screen.
export const OPPORTUNITY_TYPES = {
  hackathon: "Hackathon",
  internship: "Internship",
  contest: "Contest",
  practice: "Daily practice",
};

// Checks the opportunity form. Returns one message for each problem.
// Dates must be from `today` to `latestDate`.
export function findOpportunityErrors(values, today, latestDate) {
  const { name, startDate, endDate, hoursPerDay } = values;
  const errors = {};
  if (name.trim() === "") {
    errors.name = "Enter a name.";
  }

  if (startDate === "") {
    errors.startDate = "Choose a start date.";
  } else if (startDate < today) {
    errors.startDate = "The start date can't be in the past.";
  } else if (startDate > latestDate) {
    errors.startDate = "The start date can't be more than 1 year away.";
  }

  if (endDate === "") {
    errors.endDate = "Choose an end date.";
  } else if (endDate < startDate) {
    errors.endDate = "The end date can't be before the start date.";
  } else if (endDate > latestDate) {
    errors.endDate = "The end date can't be more than 1 year away.";
  }

  if (!(hoursPerDay > 0 && hoursPerDay <= 24)) {
    errors.hoursPerDay = "Hours per day must be more than 0 and at most 24.";
  }
  return errors;
}

// Is this date an exam day, or one of the days just before it?
function isNearExam(date, subjects) {
  return subjects.some(
    ({ examDate }) =>
      date >= addDays(examDate, -SHORT_PRACTICE_DAYS) && date <= examDate,
  );
}

// How many hours an opportunity or personal event takes on one of its dates.
// It is always hoursPerDay, except for daily practice near an exam.
export function getHoursOn(date, { type, hoursPerDay }, subjects) {
  if (type === "practice" && isNearExam(date, subjects)) {
    return Math.min(hoursPerDay, SHORT_PRACTICE_HOURS);
  }
  return hoursPerDay;
}

// Lists the opportunities on each date: { "2027-01-06": [opportunity] }.
export function getOpportunitiesByDate(opportunities) {
  const byDate = {};
  for (const opportunity of opportunities) {
    const { startDate, endDate } = opportunity;
    for (let date = startDate; date <= endDate; date = addDays(date, 1)) {
      byDate[date] = [...(byDate[date] ?? []), opportunity];
    }
  }
  return byDate;
}

// Adds up the busy hours on each date, for example { "2027-01-06": 3 }.
// Give this to buildPlan and missDay so they respect the opportunities.
// Personal events have the same dates and hours, so they can be in the list.
// `subjects` is needed to know when practice is shorter.
export function getBusyHours(opportunities, subjects) {
  const byDate = getOpportunitiesByDate(opportunities);
  const busyHours = {};
  for (const [date, items] of Object.entries(byDate)) {
    const total = items.reduce(
      (sum, item) => sum + getHoursOn(date, item, subjects),
      0,
    );
    busyHours[date] = tidyHours(total);
  }
  return busyHours;
}

// The student's free hours plus the extra hours agreed for opportunities.
// `moreHours` can add some more, to try out a suggestion.
export function getStudyHours(freeHours, opportunities, moreHours = 0) {
  const extra = opportunities.reduce(
    (sum, item) => sum + (item.extraHours ?? 0),
    moreHours,
  );
  // A day only has 24 hours.
  return Math.min(24, tidyHours(freeHours + extra));
}

// Does the same for the dates that have their own free hours.
export function getStudyHoursByDate(
  hoursByDate = {},
  opportunities,
  moreHours = 0,
) {
  return Object.fromEntries(
    Object.entries(hoursByDate).map(([date, freeHours]) => [
      date,
      getStudyHours(freeHours, opportunities, moreHours),
    ]),
  );
}

// Plans again from today, around accepted opportunities and personal events.
// If today is completed, it stays the same and planning starts tomorrow.
// `data` is everything the app remembers (see emptyData in storage.js).
export function replanAll(data, today) {
  return replan(
    data.plan,
    data.subjects,
    getStudyHours(data.hoursPerDay, data.opportunities),
    getPlanStart(data, today),
    data.missedDates,
    getBusyHours([...data.opportunities, ...(data.events ?? [])], data.subjects),
    getStudyHoursByDate(data.hoursByDate, data.opportunities),
  );
}

// Makes the plan again if it was made with older planning rules. Only the plan
// from today changes. A completed today and all other data stay the same.
export function updateOldPlan(data, today) {
  if (data.rulesVersion >= PLANNER_RULES_VERSION) return data;
  return {
    ...data,
    // Without valid free hours, the plan is made when the student enters them.
    plan: data.hoursPerDay === null ? data.plan : replanAll(data, today),
    rulesVersion: PLANNER_RULES_VERSION,
  };
}

// Turns the app's data into the `situation` that checkOpportunity needs.
// Hours that are already done are taken away first.
export function getSituation(data, today) {
  const startDate = getPlanStart(data, today);
  return {
    subjects: getRemainingSubjects(data.plan, data.subjects, startDate),
    hoursPerDay: data.hoursPerDay,
    hoursByDate: data.hoursByDate,
    startDate,
    today,
    missedDates: data.missedDates,
    events: data.events,
  };
}

// Finds every clash between activities (opportunities and personal events
// together) and exams. Dates before `today` are over, so they can't clash.
// Daily practice is short on exam days, so it never clashes with an exam.
// Returns:
//   exams: [{ subjectId, name, examDate, activities }]
//     with every activity on the day of that exam
//   times: [{ activities, dates }]
//     with two activities that share these dates, if one of them is all day
// Each activity in a clash looks like: { id, name }
export function getClashes(activities, subjects, today) {
  const byDate = getOpportunitiesByDate(activities);
  const shorten = ({ id, name }) => ({ id, name });

  const exams = sortByExamDate(subjects)
    .filter(({ examDate }) => examDate >= today)
    .map(({ id, name, examDate }) => ({
      subjectId: id,
      name,
      examDate,
      activities: (byDate[examDate] ?? [])
        .filter(({ type }) => type !== "practice")
        .map(shorten),
    }))
    .filter((clash) => clash.activities.length > 0);

  // Compare each activity with the ones after it, so each pair comes once.
  const times = [];
  activities.forEach((first, index) => {
    for (const second of activities.slice(index + 1)) {
      const isAllDay = [first, second].some(
        (activity) => activity.hoursPerDay === ALL_DAY_HOURS,
      );
      const dates = Object.keys(byDate)
        .filter(
          (date) =>
            date >= today &&
            byDate[date].includes(first) &&
            byDate[date].includes(second),
        )
        .sort();
      if (isAllDay && dates.length > 0) {
        times.push({ activities: [shorten(first), shorten(second)], dates });
      }
    }
  });
  return { exams, times };
}

// The clashes of one activity with everything else.
export function getClashesOf(activity, others, subjects, today) {
  const all = [...others.filter((item) => item.id !== activity.id), activity];
  const { exams, times } = getClashes(all, subjects, today);
  const isInvolved = (clash) =>
    clash.activities.some((item) => item.id === activity.id);
  return { exams: exams.filter(isInvolved), times: times.filter(isInvolved) };
}

// The clashes to show in the details of one date: activities that overlap on
// it, and exams that clash with something that takes place on it.
// If `alsoId` is given, it adds every clash of that activity.
export function getClashesOn(date, activities, subjects, today, alsoId) {
  const { exams, times } = getClashes(activities, subjects, today);
  const onDate = getOpportunitiesByDate(activities)[date] ?? [];
  const ids = [...onDate.map((activity) => activity.id), alsoId];
  return {
    exams: exams.filter((clash) =>
      clash.activities.some((item) => ids.includes(item.id)),
    ),
    times: times.filter(
      (clash) =>
        clash.dates.includes(date) ||
        clash.activities.some((item) => item.id === alsoId),
    ),
  };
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

// Turns the clashes and changes into one status, most serious first.
// Overlapping activities are a warning. They do not change the status.
export function getStatus(clashes, changes) {
  if (clashes.exams.length > 0) {
    return "exam-clash";
  }
  if (changes.some((change) => change.extraHoursShort > 0)) {
    return "needs-changes";
  }
  if (changes.some((change) => change.revisionHoursLost > 0)) {
    return "less-revision";
  }
  return "fits";
}

// Builds the plan around these opportunities. Personal events always stay.
// `situation` is explained above checkOpportunity.
function planAround(situation, opportunities, extraHours = 0) {
  return buildPlan(
    situation.subjects,
    getStudyHours(situation.hoursPerDay, opportunities, extraHours),
    situation.startDate,
    situation.missedDates,
    getBusyHours(
      [...opportunities, ...(situation.events ?? [])],
      situation.subjects,
    ),
    getStudyHoursByDate(situation.hoursByDate, opportunities, extraHours),
  );
}

// Looks for ways to make all study hours fit. Returns:
//   extraHoursPerDay: the smallest number that works, or null
//   canDrop: accepted "nice" opportunities that solve it if one is dropped
//   nothingWorks: true if neither idea helps
function findSuggestions(situation, accepted, opportunity) {
  // Exams with no day left before them can't be helped by planning any more.
  const upcoming = situation.subjects.filter(
    (subject) => subject.examDate > situation.startDate,
  );
  const everythingFits = (plan) => getWarnings(plan, upcoming).length === 0;

  let extraHoursPerDay = null;
  for (
    let extra = EXTRA_HOURS_STEP;
    extra <= MAX_EXTRA_HOURS;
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
//   { subjects, hoursPerDay, hoursByDate, startDate, today, missedDates,
//     events }
//   hoursPerDay and hoursByDate are without the extra hours of accepted
//   opportunities. startDate is the first day that can still be planned.
//   hoursByDate, missedDates and events can be left out if empty, and today
//   can be left out if it is the same as startDate.
// `accepted` is the list of opportunities already said yes to.
// Returns { status, clashes, changes, suggestions }.
// clashes comes from getClashesOf, and also counts personal events.
// suggestions is null unless the status is "needs-changes". An exam clash has
// no suggestions, because extra study hours can't move an exam.
export function checkOpportunity(situation, accepted, opportunity) {
  const planBefore = planAround(situation, accepted);
  const planAfter = planAround(situation, [...accepted, opportunity]);

  const changes = comparePlans(planBefore, planAfter, situation.subjects);
  const clashes = getClashesOf(
    opportunity,
    [...accepted, ...(situation.events ?? [])],
    situation.subjects,
    situation.today ?? situation.startDate,
  );
  const status = getStatus(clashes, changes);
  const suggestions =
    status === "needs-changes"
      ? findSuggestions(situation, accepted, opportunity)
      : null;

  return { status, clashes, changes, suggestions };
}
