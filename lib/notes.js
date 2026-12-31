// The quiet notes that explain the plan on the day before an exam. They only
// explain. The planning itself is done by planner.js.

import { getPlanStart } from "./days.js";
import { formatRange } from "./format.js";
import { replanAll } from "./opportunity.js";
import { addDays, getWarnings, REVISION_HOURS } from "./planner.js";

// Finds the subject that would be short of time if the study of `subjectId` on
// `date` had to wait. Returns null if it could wait after all.
function findShortSubject(date, subjectId, data) {
  // Take this study out of the plan, and plan the days after it again.
  const planWithout = data.plan.map((day) =>
    day.date === date
      ? {
          ...day,
          sessions: day.sessions.filter((s) => s.subjectId !== subjectId),
        }
      : day,
  );
  const newPlan = replanAll({ ...data, plan: planWithout }, addDays(date, 1));

  const shortNow = new Map(
    getWarnings(data.plan, data.subjects).map((w) => [w.subjectId, w.hoursShort]),
  );
  const shortIds = getWarnings(newPlan, data.subjects)
    .filter((w) => w.hoursShort > (shortNow.get(w.subjectId) ?? 0))
    .map((w) => w.subjectId);

  // It can also be another subject, which then has too little time left.
  const id = shortIds.includes(subjectId) ? subjectId : shortIds[0];
  return data.subjects.find((subject) => subject.id === id) ?? null;
}

// The notes for one day. Returns:
//   cantWait: { "maths-id": "Can't wait: ..." }, for each other subject
//   moreRevision: ["Want more DSA revision? ..."], for the exam subjects
// Both are empty on most days. Past and completed days need no explanation.
export function getDayNotes(date, data, today) {
  const cantWait = {};
  const moreRevision = [];
  const notes = { cantWait, moreRevision };

  const day = data.plan.find((item) => item.date === date);
  const examSubjects = data.subjects.filter(
    (subject) => subject.examDate === addDays(date, 1),
  );
  const isPlanned = day && date >= getPlanStart(data, today);
  if (!isPlanned || examSubjects.length === 0 || data.hoursPerDay === null) {
    return notes;
  }

  for (const { subjectId, revision } of day.sessions) {
    if (revision || examSubjects.some(({ id }) => id === subjectId)) continue;
    const short = findShortSubject(date, subjectId, data);
    if (!short) continue;
    const start = short.id === subjectId ? "" : "otherwise ";
    const examDate = formatRange(short.examDate, short.examDate);
    cantWait[subjectId] =
      `Can't wait: ${start}${short.name} would be short of time before its exam on ${examDate}.`;
  }

  // Today there is no earlier day left to add free hours to.
  if (Object.keys(cantWait).length > 0 && date > today) {
    for (const { id, name } of examSubjects) {
      const revision = day.sessions.find((s) => s.subjectId === id && s.revision);
      if ((revision?.hours ?? 0) < REVISION_HOURS) {
        moreRevision.push(
          `Want more ${name} revision? Add free hours on an earlier day.`,
        );
      }
    }
  }
  return notes;
}
