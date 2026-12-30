import { formatHours, formatRange } from "@/lib/format";
import { getOpportunitiesByDate } from "@/lib/opportunity";
import { groupFreeDays } from "@/lib/planner";
import DayCard from "./DayCard";

function Message({ children }) {
  return <p className="text-zinc-600 dark:text-zinc-400">{children}</p>;
}

// One line that opens to show several days.
// <details> opens and closes by itself, with mouse or keyboard.
function DayGroup({ title, days, showDay }) {
  return (
    <details className="rounded-lg border border-zinc-300 dark:border-zinc-700">
      <summary className="cursor-pointer rounded-lg p-4 font-medium wrap-break-word">
        {title}
      </summary>
      <ol className="space-y-3 px-3 pb-3">
        {days.map((day) => (
          <li key={day.date}>{showDay(day)}</li>
        ))}
      </ol>
    </details>
  );
}

// This component only shows the plan. It does no planning itself.
// `actions` has one function for each button on a day.
export default function PlanView({
  data,
  today,
  warnings,
  revisionNotes,
  actions,
}) {
  const { plan, subjects, opportunities, events, hoursPerDay } = data;

  if (subjects.length === 0) {
    return <Message>Add a subject to see your study plan here.</Message>;
  }
  if (hoursPerDay === null) {
    return <Message>Enter your free hours per day to see your plan.</Message>;
  }

  // Opportunities and personal events both take time on a day.
  const byDate = getOpportunitiesByDate([...opportunities, ...events], subjects);
  // Free days are grouped only if they have the same activities.
  const getLabel = (day) =>
    (byDate[day.date] ?? []).map((activity) => activity.name).join(", ");

  // Today always gets its own card, so it is never hidden in a closed group.
  const getGroupLabel = (day) =>
    day.date === today ? "today" : getLabel(day);

  const pastDays = plan.filter((day) => day.date < today);
  const daysAhead = plan.filter((day) => day.date >= today);

  function showDay(day) {
    return (
      <DayCard
        date={day.date}
        data={data}
        activities={byDate[day.date] ?? []}
        today={today}
        actions={actions}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* role="status" makes screen readers read out new warnings. */}
      <div role="status">
        {warnings.length > 0 && (
          <ul className="space-y-1 rounded-lg border border-red-700 bg-red-50 p-4 font-medium text-red-800 dark:border-red-400 dark:bg-red-950 dark:text-red-200">
            {warnings.map((warning) => (
              <li key={warning.subjectId} className="wrap-break-word">
                {warning.name} is short by {formatHours(warning.hoursShort)}{" "}
                before the exam.
              </li>
            ))}
          </ul>
        )}
      </div>

      {revisionNotes.length > 0 && (
        <ul className="space-y-1 rounded-lg bg-blue-50 p-4 text-sm text-blue-900 dark:bg-blue-950 dark:text-blue-200">
          {revisionNotes.map((note) => (
            <li key={note.subjectId} className="wrap-break-word">
              {note.name} has {note.revisionHours} of {note.targetHours}{" "}
              revision hours.
            </li>
          ))}
        </ul>
      )}

      <Message>
        Mark a missed day before you study again, so your plan stays correct.
      </Message>

      {pastDays.length > 0 && (
        <DayGroup
          title={`Past days: ${formatRange(pastDays[0].date, pastDays.at(-1).date)}`}
          days={pastDays}
          showDay={showDay}
        />
      )}
      {daysAhead.length === 0 && (
        <Message>
          No days left to plan. Add a subject with a later exam date.
        </Message>
      )}

      <ol className="space-y-3">
        {groupFreeDays(daysAhead, getGroupLabel).map((group) => (
          <li key={group[0].date}>
            {group.length === 1 ? (
              showDay(group[0])
            ) : (
              <DayGroup
                title={`${formatRange(group[0].date, group.at(-1).date)}: ${
                  getLabel(group[0])
                    ? `${getLabel(group[0])}, no study planned`
                    : "free"
                }`}
                days={group}
                showDay={showDay}
              />
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
