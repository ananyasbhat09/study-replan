"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { formatDay, formatHours, formatRange } from "@/lib/format";
import {
  ALL_DAY_HOURS,
  getOpportunitiesByDate,
  OPPORTUNITY_TYPES,
} from "@/lib/opportunity";
import { groupFreeDays } from "@/lib/planner";
import DayHoursForm from "./DayHoursForm";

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

// A button on a day. The date is only read out by screen readers.
function DayButton({ label, date, onClick, main = false }) {
  const colours = main
    ? "bg-green-700 text-white hover:bg-green-800"
    : "border border-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label}: ${formatDay(date)}`}
      className={`min-h-11 rounded-lg px-3 py-2 text-sm font-medium ${colours}`}
    >
      {label}
    </button>
  );
}

const CARD_COLOURS = {
  missed:
    "border-dashed border-amber-600 bg-amber-50 dark:border-amber-500 dark:bg-amber-950",
  completed:
    "border-green-700 bg-green-50 dark:border-green-500 dark:bg-green-950",
  normal: "border-zinc-300 dark:border-zinc-700",
};

// One day, with its opportunities, its sessions and its buttons.
function DayCard({ day, data, opportunities, today, actions }) {
  const [isEditing, setIsEditing] = useState(false);
  const { date, missed, sessions } = day;
  const isFuture = date > today;
  const isPast = date < today;
  const isToday = date === today;
  const isCompleted = data.completedDates.includes(date);
  // A missed or completed day must be undone before anything else can change.
  const isOpen = !missed && !isCompleted;
  const ownHours = data.hoursByDate[date]; // undefined on a usual day

  const status = missed ? "missed" : isCompleted ? "completed" : "normal";
  const cardId = `day-${date}`;
  const hoursId = `hours-${date}`;

  // The button that was pressed goes away, so keyboard users would lose their
  // place. We update the screen at once, then move the focus to this day.
  function changeDay(change) {
    flushSync(() => {
      setIsEditing(false);
      change();
    });
    const card = document.getElementById(cardId);
    // The day may now be inside a closed group of days, so open it.
    card?.closest("details")?.setAttribute("open", "");
    card?.focus();
  }

  function miss() {
    // A missed day in the past can't be undone, so ask first.
    if (isPast) {
      const sure = window.confirm(
        `Are you sure you missed ${formatDay(date)}? You can't undo this.`,
      );
      if (!sure) return;
    }
    changeDay(() => actions.miss(date));
  }

  function startEditing() {
    flushSync(() => setIsEditing(true));
    document.getElementById(hoursId)?.focus();
  }

  return (
    <div
      id={cardId}
      tabIndex={-1}
      className={`rounded-lg border p-4 ${CARD_COLOURS[status]}`}
    >
      <h3 className="font-medium">
        {formatDay(date)}{" "}
        {isToday && (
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
      {isCompleted && (
        <p className="mt-1 font-medium text-green-800 dark:text-green-300">
          Completed
        </p>
      )}
      {!missed && sessions.length === 0 && (
        <p className="mt-1 text-green-700 dark:text-green-400">
          {opportunities.length > 0
            ? "No study planned"
            : "Free day: nothing to study"}
        </p>
      )}
      {!isPast && isOpen && ownHours !== undefined && (
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          {formatHours(ownHours, "free")} on this day, usually{" "}
          {data.hoursPerDay}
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

      {isEditing ? (
        <DayHoursForm
          id={hoursId}
          startHours={ownHours ?? data.hoursPerDay}
          onSave={(hours) => changeDay(() => actions.setHours(date, hours))}
          onCancel={() => changeDay(() => {})}
        />
      ) : (
        <div className="mt-3 flex flex-wrap gap-2 empty:hidden">
          {isToday && isOpen && sessions.length > 0 && (
            <DayButton
              label="I completed this"
              date={date}
              onClick={() => changeDay(() => actions.complete(date))}
              main
            />
          )}
          {isOpen && (
            <DayButton
              label={isFuture ? "I can't study this day" : "I missed this day"}
              date={date}
              onClick={miss}
            />
          )}
          {!isPast && isOpen && (
            <DayButton label="Change hours" date={date} onClick={startEditing} />
          )}
          {!isPast && isOpen && ownHours !== undefined && (
            <DayButton
              label={`Use usual ${formatHours(data.hoursPerDay)}`}
              date={date}
              onClick={() => changeDay(() => actions.resetHours(date))}
            />
          )}
          {/* Past days are a record, so they can't be undone. */}
          {!isPast && !isOpen && (
            <DayButton
              label="Undo"
              date={date}
              onClick={() =>
                changeDay(() =>
                  missed ? actions.undoMiss(date) : actions.undoComplete(date),
                )
              }
            />
          )}
        </div>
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
// `actions` has one function for each button on a day.
export default function PlanView({
  data,
  today,
  warnings,
  revisionNotes,
  actions,
}) {
  const { plan, subjects, opportunities, hoursPerDay } = data;

  if (subjects.length === 0) {
    return <Message>Add a subject to see your study plan here.</Message>;
  }
  if (hoursPerDay === null) {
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
        data={data}
        opportunities={getOpportunities(day)}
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
