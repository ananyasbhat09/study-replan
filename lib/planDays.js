// Works out which days "My plan" shows. It only prepares the list for the
// screen. The planning itself is done by planner.js.

// The days after today, in order. The plan ends on the last study day, so this
// also adds the exam days that are not in it. The saved plan never changes.
// Each day is a day of the plan (see buildPlan) with two more parts:
//   hasExam: is there an exam on this day?
//   examOnly: is the exam the only thing to show, without study buttons?
export function getDaysAhead({ plan, subjects, hoursByDate }, today) {
  const examDates = new Set(subjects.map((subject) => subject.examDate));
  const planDates = new Set(plan.map((day) => day.date));
  const extraDays = [...examDates]
    .filter((date) => !planDates.has(date))
    .map((date) => ({ date, missed: false, sessions: [] }));

  return [...plan, ...extraDays]
    .filter((day) => day.date > today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((day) => {
      const hasExam = examDates.has(day.date);
      // A day the student changed keeps its buttons, so it can be changed back.
      const isChanged =
        day.missed || (planDates.has(day.date) && day.date in hoursByDate);
      const examOnly = hasExam && day.sessions.length === 0 && !isChanged;
      return { ...day, hasExam, examOnly };
    });
}
