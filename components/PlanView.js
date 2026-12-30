// Turns "2027-01-04" into "Monday, 4 January 2027".
// Using UTC on both sides means time zones can't shift the day.
function formatDay(date) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatHours(hours) {
  return hours === 1 ? "1 hour" : `${hours} hours`;
}

function formatRevisionNote({ name, revisionDays }) {
  const days = revisionDays === 1 ? "only 1 revision day" : "no revision days";
  return `${name} has ${days} before the exam. Aim for 2 if you can.`;
}

function Message({ children }) {
  return <p className="text-zinc-600 dark:text-zinc-400">{children}</p>;
}

// This component only shows the plan. It does no planning itself.
export default function PlanView({
  plan,
  revisionNotes,
  hasSubjects,
  hasHours,
}) {
  if (!hasSubjects) {
    return <Message>Add a subject to see your study plan here.</Message>;
  }
  if (!hasHours) {
    return <Message>Enter your free hours per day to see your plan.</Message>;
  }

  return (
    <>
      {revisionNotes.length > 0 && (
        <ul className="mb-4 space-y-1 rounded-lg bg-blue-50 p-4 text-sm text-blue-900 dark:bg-blue-950 dark:text-blue-200">
          {revisionNotes.map((note) => (
            <li key={note.subjectId} className="wrap-break-word">
              {formatRevisionNote(note)}
            </li>
          ))}
        </ul>
      )}
      <ol className="space-y-3">
        {plan.map((day) => (
          <li
            key={day.date}
            className="rounded-lg border border-zinc-300 p-4 dark:border-zinc-700"
          >
            <h3 className="font-medium">{formatDay(day.date)}</h3>
            {day.sessions.length === 0 ? (
              <p className="mt-1 text-green-700 dark:text-green-400">
                Free day: nothing to study
              </p>
            ) : (
              <ul className="mt-1 space-y-1">
                {day.sessions.map((session) => (
                  // One subject can have study and revision on the same day,
                  // so the key needs both parts to be unique.
                  <li
                    key={`${session.subjectId}-${session.revision}`}
                    className="flex justify-between gap-4"
                  >
                    <span className="min-w-0 wrap-break-word">
                      {session.name}{" "}
                      {session.revision && (
                        <span className="ml-1 rounded bg-blue-100 px-2 py-0.5 text-sm text-blue-900 dark:bg-blue-900 dark:text-blue-100">
                          Revision
                        </span>
                      )}
                    </span>
                    <span className="shrink-0">
                      {formatHours(session.hours)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </>
  );
}
