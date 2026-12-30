import { flushSync } from "react-dom";
import { formatDay, formatHours, formatRange } from "@/lib/format";
import {
  ALL_DAY_HOURS,
  getOpportunitiesByDate,
  OPPORTUNITY_TYPES,
} from "@/lib/opportunity";
import { groupFreeDays } from "@/lib/planner";

function Message({ children }) {
  return <p className="text-zinc-600 dark:text-zinc-400">{children}</p>;
}

// One line for a subject, for example "Maths [Revision]   2 hours".
function Session({ session }) {
  return (
    <li className="flex justify-between gap-4">
      <span className="min-w-0 wrap-break-word">
        {session.name}{" "}
        {session.revision && (
          <span className="ml-1 rounded bg-blue-100 px-2 py-0.5 text-sm text-blue-900 dark:bg-blue-900 dark:text-blue-100">
            Revision
          </span>
        )}
      </span>
      <span className="shrink-0">{formatHours(session.hours)}</span>
    </li>
  );
}

// One line for an opportunity, for example "Hack Fest [Hackathon]   all day".
function OpportunityLine({ opportunity }) {
  const { name, type, hoursPerDay } = opportunity;
  return (
    <li className="flex justify-between gap-4">
      <span className="min-w-0 wrap-break-word">
        {name}{" "}
        <span className="ml-1 rounded bg-purple-100 px-2 py-0.5 text-sm text-purple-900 dark:bg-purple-900 dark:text-purple-100">
          {OPPORTUNITY_TYPES[type]}
        </span>
      </span>
      <span className="shrink-0">
        {hoursPerDay === ALL_DAY_HOURS ? "all day" : formatHours(hoursPerDay)}
      </span>
    </li>
  );
}

// One day, with its opportunities, its sessions and its button.
function DayCard({ day, opportunities, today, onMissDay, onUndoDay }) {
  const { date, missed, sessions } = day;
  const isFuture = date > today;
  const isPast = date < today;
  const cardId = `day-${date}`;

  // The button that was pressed goes away, so keyboard users would lose their
  // place. We update the screen at once, then move the focus to this day.
  function changeDay(change) {
    // A missed day in the past can't be undone, so ask first.
    if (isPast) {
      const sure = window.confirm(
        `Are you sure you missed ${formatDay(date)}? You can't undo this.`,
      );
      if (!sure) return;
    }

    flushSync(() => change(date));
    const card = document.getElementById(cardId);
    // The day may now be inside a closed group of days, so open it.
    card?.closest("details")?.setAttribute("open", "");
    card?.focus();
  }

  const missLabel = isFuture ? "I can't study this day" : "I missed this day";
  const buttonLabel = missed ? "Undo" : missLabel;

  return (
    <div
      id={cardId}
      tabIndex={-1}
      className={`rounded-lg border p-4 ${
        missed
          ? "border-dashed border-amber-600 bg-amber-50 dark:border-amber-500 dark:bg-amber-950"
          : "border-zinc-300 dark:border-zinc-700"
      }`}
    >
      <h3 className="font-medium">
        {formatDay(date)}{" "}
        {date === today && (
          <span className="ml-1 rounded bg-green-100 px-2 py-0.5 text-sm text-green-900 dark:bg-green-900 dark:text-green-100">
            Today
          </span>
        )}
      </h3>

      {missed && (
        <p className="mt-1 font-medium text-amber-800 dark:text-amber-300">
          {isFuture ? "Can't study this day" : "Missed"}
        </p>
      )}
      {!missed && sessions.length === 0 && (
        <p className="mt-1 text-green-700 dark:text-green-400">
          {opportunities.length > 0
            ? "No study planned"
            : "Free day: nothing to study"}
        </p>
      )}
      {opportunities.length > 0 && (
        <ul className="mt-1 space-y-1">
          {opportunities.map((opportunity) => (
            <OpportunityLine key={opportunity.id} opportunity={opportunity} />
          ))}
        </ul>
      )}
      {sessions.length > 0 && (
        <ul className="mt-1 space-y-1">
          {sessions.map((session) => (
            // One subject can have study and revision on the same day,
            // so the key needs both parts to be unique.
            <Session
              key={`${session.subjectId}-${session.revision}`}
              session={session}
            />
          ))}
        </ul>
      )}

      {/* A missed day in the past can't be undone. */}
      {!(missed && isPast) && (
        <button
          type="button"
          onClick={() => changeDay(missed ? onUndoDay : onMissDay)}
          aria-label={`${buttonLabel}: ${formatDay(date)}`}
          className="mt-3 h-11 rounded-lg border border-zinc-500 px-3 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-500 dark:hover:bg-zinc-800"
        >
          {buttonLabel}
        </button>
      )}
    </div>
  );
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
export default function PlanView({
  plan,
  today,
  subjects,
  opportunities,
  warnings,
  revisionNotes,
  hasHours,
  onMissDay,
  onUndoDay,
}) {
  if (subjects.length === 0) {
    return <Message>Add a subject to see your study plan here.</Message>;
  }
  if (!hasHours) {
    return <Message>Enter your free hours per day to see your plan.</Message>;
  }

  const byDate = getOpportunitiesByDate(opportunities, subjects);
  const getOpportunities = (day) => byDate[day.date] ?? [];
  // Free days are grouped only if they have the same opportunities.
  const getLabel = (day) =>
    getOpportunities(day)
      .map((opportunity) => opportunity.name)
      .join(", ");

  // Today always gets its own card, so it is never hidden in a closed group.
  const getGroupLabel = (day) =>
    day.date === today ? "today" : getLabel(day);

  const pastDays = plan.filter((day) => day.date < today);
  const daysAhead = plan.filter((day) => day.date >= today);

  function showDay(day) {
    return (
      <DayCard
        day={day}
        opportunities={getOpportunities(day)}
        today={today}
        onMissDay={onMissDay}
        onUndoDay={onUndoDay}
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
