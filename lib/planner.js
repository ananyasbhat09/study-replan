// All the planning logic lives here. There is no screen code in this file.
// Dates are always text in the form "YYYY-MM-DD", for example "2027-01-04".

// Returns the date that is `days` after `date`.
export function addDays(date, days) {
  const [year, month, day] = date.split("-").map(Number);
  // Months count from 0 in JavaScript, so January is 0.
  // We use UTC so that time zones can never shift the day.
  const result = new Date(Date.UTC(year, month - 1, day + days));
  return result.toISOString().slice(0, 10);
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

// Builds the day-by-day plan.
// Each subject looks like: { id, name, examDate, hoursNeeded }
// Each day in the result looks like:
//   { date, missed, sessions: [{ subjectId, name, hours }] }
// A day with an empty sessions list is a free day, unless missed is true.
// missedDates is a list of dates when no study can happen.
export function buildPlan(subjects, hoursPerDay, startDate, missedDates = []) {
  if (subjects.length === 0) return [];

  // Copy each subject and add hoursLeft, so the original data never changes.
  const queue = sortByExamDate(subjects).map((subject) => ({
    ...subject,
    hoursLeft: subject.hoursNeeded,
  }));

  const lastExamDate = queue[queue.length - 1].examDate;
  const plan = [];

  for (let date = startDate; date < lastExamDate; date = addDays(date, 1)) {
    const missed = missedDates.includes(date);
    let freeHours = missed ? 0 : hoursPerDay;
    const sessions = [];

    for (const subject of queue) {
      // Never study for a subject on or after its exam date.
      const examIsLater = subject.examDate > date;

      if (examIsLater && subject.hoursLeft > 0 && freeHours > 0) {
        const hours = Math.min(subject.hoursLeft, freeHours);
        sessions.push({ subjectId: subject.id, name: subject.name, hours });
        subject.hoursLeft -= hours;
        freeHours -= hours;
      }
    }

    plan.push({ date, missed, sessions });
  }

  return plan;
}

// Adds up the hours a plan gives to one subject.
export function countPlannedHours(plan, subjectId) {
  let total = 0;
  for (const day of plan) {
    for (const session of day.sessions) {
      if (session.subjectId === subjectId) total += session.hours;
    }
  }
  return total;
}

// Marks one day as missed and returns a new plan.
// Days before the missed day stay the same. Days after it are planned again.
export function missDay(plan, subjects, hoursPerDay, missedDate) {
  // If the date is not in the plan, there is nothing to change.
  if (!plan.some((day) => day.date === missedDate)) return plan;

  const daysBefore = plan.filter((day) => day.date < missedDate);

  // Remember days that were already missed, so they stay missed.
  const missedDates = plan.filter((day) => day.missed).map((day) => day.date);
  missedDates.push(missedDate);

  // Take away the hours already studied before the missed day.
  const remainingSubjects = subjects.map((subject) => ({
    ...subject,
    hoursNeeded:
      subject.hoursNeeded - countPlannedHours(daysBefore, subject.id),
  }));

  // The missed day gets no hours, so study starts again from the next day.
  const newDays = buildPlan(
    remainingSubjects,
    hoursPerDay,
    missedDate,
    missedDates,
  );
  return [...daysBefore, ...newDays];
}

// Returns a warning for each subject whose hours don't fit before its exam.
// Each warning looks like: { subjectId, name, hoursShort }
export function getWarnings(plan, subjects) {
  const warnings = [];
  for (const subject of sortByExamDate(subjects)) {
    const hoursShort =
      subject.hoursNeeded - countPlannedHours(plan, subject.id);
    if (hoursShort > 0) {
      warnings.push({ subjectId: subject.id, name: subject.name, hoursShort });
    }
  }
  return warnings;
}
