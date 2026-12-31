// All the planning logic lives here. There is no screen code in this file.
// Dates are always text in the form "YYYY-MM-DD", for example "2027-01-04".

// The version of the planning rules, here and in opportunity.js. Add 1 when a
// rule changes. Then saved plans are made again when the app opens.
export const PLANNER_RULES_VERSION = 2;

// The last 2 days before an exam are revision days, with up to 2 hours each.
const REVISION_DAYS = 2;
export const REVISION_HOURS = 2;
const TOTAL_REVISION_HOURS = REVISION_DAYS * REVISION_HOURS;

// Returns the date that is `days` after `date`.
export function addDays(date, days) {
  const [year, month, day] = date.split("-").map(Number);
  // Months count from 0 in JavaScript, so January is 0.
  // We use UTC so that time zones can never shift the day.
  const result = new Date(Date.UTC(year, month - 1, day + days));
  return result.toISOString().slice(0, 10);
}

// Removes tiny decimal errors. In JavaScript, 3.3 - 1.1 gives
// 2.1999999999999997, and this turns it back into 2.2.
export function tidyHours(hours) {
  return Math.round(hours * 1000000) / 1000000;
}

// Free hours must be above 0 and at most 24.
export function isValidHours(hours) {
  return Number.isFinite(hours) && hours > 0 && hours <= 24;
}

// Returns a new list with the nearest exam first.
// If two exams are on the same date, the subject added first stays first.
export function sortByExamDate(subjects) {
  return [...subjects].sort((a, b) => {
    if (a.examDate < b.examDate) return -1;
    if (a.examDate > b.examDate) return 1;
    return 0;
  });
}

// Is this date one of the last days before the exam?
function isRevisionDay(date, examDate) {
  return date >= addDays(examDate, -REVISION_DAYS) && date < examDate;
}

// Counts how many hours on `date` are not needed for study, so all the study
// hours still fit if they are used for revision or left free. For each exam we compare:
//   hours available before it - study hours needed by then
// The smallest answer wins, because every exam must be safe.
// `queue` must be sorted by exam date. `getFreeHours` gives a day's free hours.
function countSpareHours(queue, date, freeHoursToday, getFreeHours) {
  let available = freeHoursToday;
  let studyNeeded = 0;
  let spare = Infinity;
  let nextDate = addDays(date, 1);

  for (const subject of queue) {
    if (subject.examDate <= date) continue;

    // Add the free hours of each day up to this exam.
    while (nextDate < subject.examDate) {
      available += getFreeHours(nextDate);
      nextDate = addDays(nextDate, 1);
    }
    studyNeeded += subject.hoursLeft;
    spare = Math.min(spare, available - studyNeeded);
  }

  // Below 0 means the study hours don't fit, so nothing can be spared.
  return Math.max(0, tidyHours(spare));
}

// Builds the day-by-day plan. The nearest exam comes first. The day before an
// exam is special: it belongs to that exam's subject. Other subjects only get
// the hours that can't wait, and the rest of that day stays free.
// Each subject looks like: { id, name, examDate, hoursNeeded }
// Each day in the result looks like:
//   { date, missed, sessions: [{ subjectId, name, hours, revision }] }
// revision is true for a revision session and false for a study session.
// A day with an empty sessions list is a free day, unless missed is true.
// missedDates is a list of dates when no study can happen.
// busyHours says how many hours are taken on a date, for example
// { "2027-01-06": 3 }. Dates that are not in it have no busy hours.
// hoursByDate says which dates have other free hours than hoursPerDay, for
// example { "2027-01-05": 5 }.
export function buildPlan(
  subjects,
  hoursPerDay,
  startDate,
  missedDates = [],
  busyHours = {},
  hoursByDate = {},
) {
  if (subjects.length === 0) return [];

  // Copy each subject and add hoursLeft, so the original data never changes.
  const queue = sortByExamDate(subjects).map((subject) => ({
    ...subject,
    hoursLeft: subject.hoursNeeded,
  }));

  // Missed days have no free hours. Busy hours are taken away from the others.
  function getFreeHours(date) {
    if (missedDates.includes(date)) return 0;
    const hours = hoursByDate[date] ?? hoursPerDay;
    // Math.max stops the free hours from going below 0.
    return Math.max(0, tidyHours(hours - (busyHours[date] ?? 0)));
  }

  const lastExamDate = queue[queue.length - 1].examDate;
  const plan = [];

  for (let date = startDate; date < lastExamDate; date = addDays(date, 1)) {
    const missed = missedDates.includes(date);
    const tomorrow = addDays(date, 1);
    const hasExamTomorrow = queue.some(({ examDate }) => examDate === tomorrow);
    let freeHours = getFreeHours(date);
    const sessions = [];

    for (const subject of queue) {
      // Never study for a subject on or after its exam date.
      if (subject.examDate <= date) continue;

      const { id: subjectId, name } = subject;

      // The subjects with an exam tomorrow came first, because the queue is
      // sorted. For the others, keep only the hours that can't be spared.
      if (hasExamTomorrow && subject.examDate > tomorrow) {
        const spare = countSpareHours(queue, date, freeHours, getFreeHours);
        freeHours = Math.max(0, tidyHours(freeHours - spare));
      }

      // Study comes first.
      if (subject.hoursLeft > 0 && freeHours > 0) {
        const hours = Math.min(subject.hoursLeft, freeHours);
        sessions.push({ subjectId, name, hours, revision: false });
        subject.hoursLeft = tidyHours(subject.hoursLeft - hours);
        freeHours = tidyHours(freeHours - hours);
      }

      // Revise only when this subject's study is finished, and only with
      // hours that no subject needs for study.
      const studyIsFinished = subject.hoursLeft <= 0;
      if (
        studyIsFinished &&
        freeHours > 0 &&
        isRevisionDay(date, subject.examDate)
      ) {
        const spare = countSpareHours(queue, date, freeHours, getFreeHours);
        const hours = Math.min(REVISION_HOURS, freeHours, spare);
        if (hours > 0) {
          sessions.push({ subjectId, name, hours, revision: true });
          freeHours = tidyHours(freeHours - hours);
        }
      }
    }

    plan.push({ date, missed, sessions });
  }

  return plan;
}

// Adds up the study hours a plan gives to one subject.
// Revision is extra, so it is not counted.
export function countPlannedHours(plan, subjectId) {
  let total = 0;
  for (const day of plan) {
    for (const session of day.sessions) {
      if (session.subjectId === subjectId && !session.revision) {
        total += session.hours;
      }
    }
  }
  return tidyHours(total);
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

// Takes away the study hours already planned before `fromDate`.
export function getRemainingSubjects(plan, subjects, fromDate) {
  const daysBefore = plan.filter((day) => day.date < fromDate);
  return subjects.map((subject) => ({
    ...subject,
    hoursNeeded: tidyHours(
      subject.hoursNeeded - countPlannedHours(daysBefore, subject.id),
    ),
  }));
}

// Plans again from `fromDate`. Days before it stay the same.
// missedDates is the full list of missed days. busyHours and hoursByDate work
// the same way as in buildPlan.
export function replan(
  plan,
  subjects,
  hoursPerDay,
  fromDate,
  missedDates = [],
  busyHours = {},
  hoursByDate = {},
) {
  const daysBefore = plan.filter((day) => day.date < fromDate);
  const newDays = buildPlan(
    getRemainingSubjects(plan, subjects, fromDate),
    hoursPerDay,
    fromDate,
    missedDates,
    busyHours,
    hoursByDate,
  );
  return [...daysBefore, ...newDays];
}

// Marks one day as missed and returns a new plan.
// Days before the missed day stay the same. Days after it are planned again.
export function missDay(
  plan,
  subjects,
  hoursPerDay,
  missedDate,
  busyHours = {},
  hoursByDate = {},
) {
  // If the date is not in the plan, there is nothing to change.
  if (!plan.some((day) => day.date === missedDate)) return plan;

  // Remember days that were already missed, so they stay missed.
  const missedDates = plan.filter((day) => day.missed).map((day) => day.date);
  missedDates.push(missedDate);

  // The missed day gets no hours, so study starts again from the next day.
  return replan(
    plan,
    subjects,
    hoursPerDay,
    missedDate,
    missedDates,
    busyHours,
    hoursByDate,
  );
}

// Marks a day as missed without planning again. Other days stay the same.
// Use replan from today afterwards, so the missed hours move to today or later
// and past days stay a true record of what was studied.
export function markDayMissed(plan, date) {
  return plan.map((day) =>
    day.date === date ? { ...day, missed: true, sessions: [] } : day,
  );
}

// Puts free days in a row into one group, so the screen can show one line.
// Every other day is in a group of its own. Each group is a list of days.
// `getLabel` can give a day a label. Only days with the same label are grouped,
// so days with an opportunity are kept apart from normal free days.
// A day with hasExam (see planDays.js) is never grouped, so its exam is seen.
export function groupFreeDays(plan, getLabel = () => "") {
  const isFree = (day) =>
    !day.missed && !day.hasExam && day.sessions.length === 0;
  const groups = [];
  for (const day of plan) {
    const lastGroup = groups.at(-1);
    if (
      lastGroup &&
      isFree(day) &&
      isFree(lastGroup[0]) &&
      getLabel(day) === getLabel(lastGroup[0])
    ) {
      lastGroup.push(day);
    } else {
      groups.push([day]);
    }
  }
  return groups;
}

// Returns a warning for each subject whose hours don't fit before its exam.
// Each warning looks like: { subjectId, name, hoursShort }
export function getWarnings(plan, subjects) {
  const warnings = [];
  for (const subject of sortByExamDate(subjects)) {
    const hoursShort = tidyHours(
      subject.hoursNeeded - countPlannedHours(plan, subject.id),
    );
    if (hoursShort > 0) {
      warnings.push({ subjectId: subject.id, name: subject.name, hoursShort });
    }
  }
  return warnings;
}

// Returns a gentle note for each subject with less than 4 hours of revision.
// Each note looks like: { subjectId, name, revisionHours, targetHours }
export function getRevisionNotes(plan, subjects) {
  const notes = [];
  for (const { id, name } of sortByExamDate(subjects)) {
    const revisionHours = countRevisionHours(plan, id);
    if (revisionHours < TOTAL_REVISION_HOURS) {
      notes.push({
        subjectId: id,
        name,
        revisionHours,
        targetHours: TOTAL_REVISION_HOURS,
      });
    }
  }
  return notes;
}
