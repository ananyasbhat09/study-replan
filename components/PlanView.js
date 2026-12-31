import { formatRange } from "@/lib/format";
import { getOpportunitiesByDate } from "@/lib/opportunity";
import { getDaysAhead } from "@/lib/planDays";
import { groupFreeDays } from "@/lib/planner";
import DayCard from "./DayCard";
import PlanWarnings from "./PlanWarnings";

function Message({ children }) {
  return <p className="text-soft">{children}</p>;
}

// One line that opens to show several days.
// <details> opens and closes by itself, with mouse or keyboard.
function DayGroup({ title, days, showDay }) {
  return (
    <details className="card p-0">
      <summary className="cursor-pointer rounded-2xl p-4 font-medium wrap-break-word">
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
    return (
      <Message>
        <a href="#subjects" className="link">
          Add a subject
        </a>{" "}
        to see your study plan here.
      </Message>
    );
  }
  if (hoursPerDay === null) {
    return (
      <Message>
        <a href="#subjects" className="link">
          Enter your free hours per day
        </a>{" "}
        to see your plan.
      </Message>
    );
  }

  // Opportunities and personal events both take time on a day.
  const byDate = getOpportunitiesByDate([...opportunities, ...events]);
  // Free days are grouped only if they have the same activities.
  const getLabel = (day) =>
    (byDate[day.date] ?? []).map((activity) => activity.name).join(", ");

  const pastDays = plan.filter((day) => day.date < today);
  // Today is not here, because it has its own place on the Dashboard.
  const daysAhead = getDaysAhead(data, today);

  function showDay(day) {
    return (
      <DayCard
        date={day.date}
        data={data}
        activities={byDate[day.date] ?? []}
        today={today}
        actions={actions}
        examOnly={day.examOnly}
      />
    );
  }

  return (
    <div className="space-y-4">
      <PlanWarnings warnings={warnings} />

      {revisionNotes.length > 0 && (
        <ul className="space-y-1 rounded-xl bg-accent-soft p-4 text-sm">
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
        Today’s work is on the{" "}
        <a href="#dashboard" className="link">
          Dashboard
        </a>
        .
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
          Nothing to plan after today. Add a subject with a later exam date.
        </Message>
      )}

      <ol className="space-y-3">
        {groupFreeDays(daysAhead, getLabel).map((group) => (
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
