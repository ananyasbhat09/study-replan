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
//   { date, sessions: [{ subjectId, name, hours }] }
// A day with an empty sessions list is a free day.
export function buildPlan(subjects, hoursPerDay, startDate) {
  if (subjects.length === 0) return [];

  // Copy each subject and add hoursLeft, so the original data never changes.
  const queue = sortByExamDate(subjects).map((subject) => ({
    ...subject,
    hoursLeft: subject.hoursNeeded,
  }));

  const lastExamDate = queue[queue.length - 1].examDate;
  const plan = [];

  for (let date = startDate; date < lastExamDate; date = addDays(date, 1)) {
    let freeHours = hoursPerDay;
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

    plan.push({ date, sessions });
  }

  return plan;
}
