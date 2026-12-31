"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { formatDay, formatHours, formatRange } from "@/lib/format";
import { ALL_DAY_HOURS, OPPORTUNITY_TYPES } from "@/lib/opportunity";
import DayHoursForm from "./DayHoursForm";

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

// One line for an opportunity or a personal event, for example
// "Hack Fest [Hackathon]   all day". Events can have a Remove button.
function ActivityLine({ activity, onRemove }) {
  const { name, type, startDate, endDate, hoursPerDay } = activity;
  const isEvent = type === "personal";
  return (
    <li className="flex justify-between gap-4">
      <span className="min-w-0 wrap-break-word">
        {name}{" "}
        <span
          className={`ml-1 rounded px-2 py-0.5 text-sm ${
            isEvent
              ? "bg-teal-100 text-teal-900 dark:bg-teal-900 dark:text-teal-100"
              : "bg-purple-100 text-purple-900 dark:bg-purple-900 dark:text-purple-100"
          }`}
        >
          {isEvent ? "Personal event" : OPPORTUNITY_TYPES[type]}
        </span>
        {/* Removing takes away the whole event, so show all its days. */}
        {isEvent && onRemove && startDate !== endDate && (
          <span className="mt-1 block text-sm">
            {formatRange(startDate, endDate)}
          </span>
        )}
        {isEvent && onRemove && (
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${name}, ${formatRange(startDate, endDate)}`}
            className="mt-2 block min-h-11 rounded-lg border border-red-700 px-3 text-sm font-medium text-red-700 hover:bg-red-50 dark:border-red-400 dark:text-red-400 dark:hover:bg-red-950"
          >
            Remove event
          </button>
        )}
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

// One day, with its exams, activities, sessions and buttons.
// The plan and the calendar both use it. `idStart` keeps their ids different.
// `activities` are the opportunities and personal events on this day.
// `hideStudy` leaves out the study and its buttons, and links to today's work.
export default function DayCard({
  date,
  data,
  activities,
  today,
  actions,
  idStart = "day",
  hideStudy = false,
  onRemoveEvent,
}) {
  const [isEditing, setIsEditing] = useState(false);
  // The calendar can show days that are not in the plan. They have no buttons.
  const day = data.plan.find((item) => item.date === date);
  const missed = day?.missed ?? false;
  const sessions = day?.sessions ?? [];
  const exams = data.subjects.filter((subject) => subject.examDate === date);
  const isFuture = date > today;
  const isPast = date < today;
  const isToday = date === today;
  const isCompleted = data.completedDates.includes(date);
  // A missed or completed day must be undone before anything else can change.
  const isOpen = day !== undefined && !missed && !isCompleted;
  const ownHours = data.hoursByDate[date]; // undefined on a usual day

  const status = missed ? "missed" : isCompleted ? "completed" : "normal";
  const cardId = `${idStart}-${date}`;
  const hoursId = `${cardId}-hours`;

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

      {exams.map((subject) => (
        <p
          key={subject.id}
          className="mt-1 font-medium wrap-break-word text-red-700 dark:text-red-400"
        >
          {subject.name} exam
        </p>
      ))}
      {!hideStudy && missed && (
        <p className="mt-1 font-medium text-amber-800 dark:text-amber-300">
          {isFuture ? "Can't study this day" : "Missed"}
        </p>
      )}
      {!hideStudy && isCompleted && (
        <p className="mt-1 font-medium text-green-800 dark:text-green-300">
          Completed
        </p>
      )}
      {!hideStudy && !day && (
        <p className="mt-1 text-zinc-600 dark:text-zinc-400">
          This day is not in your study plan.
        </p>
      )}
      {!hideStudy && day && !missed && sessions.length === 0 && (
        <p className="mt-1 text-green-700 dark:text-green-400">
          {activities.length > 0
            ? "No study planned"
            : "Free day: nothing to study"}
        </p>
      )}
      {!hideStudy && !isPast && isOpen && ownHours !== undefined && (
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          {formatHours(ownHours, "free")} on this day, usually{" "}
          {data.hoursPerDay}
        </p>
      )}
      {activities.length > 0 && (
        <ul className="mt-1 space-y-1">
          {activities.map((activity) => (
            <ActivityLine
              key={activity.id}
              activity={activity}
              onRemove={onRemoveEvent && (() => onRemoveEvent(activity))}
            />
          ))}
        </ul>
      )}
      {!hideStudy && sessions.length > 0 && (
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

      {hideStudy && (
        <a
          href="#today-work"
          className="mt-1 inline-flex min-h-11 items-center font-medium text-blue-700 underline dark:text-blue-300"
        >
          See today’s work
        </a>
      )}
      {!hideStudy && isEditing && (
        <DayHoursForm
          id={hoursId}
          startHours={ownHours ?? data.hoursPerDay}
          onSave={(hours) => changeDay(() => actions.setHours(date, hours))}
          onCancel={() => changeDay(() => {})}
        />
      )}
      {!hideStudy && !isEditing && (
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
          {!isPast && (missed || isCompleted) && (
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
