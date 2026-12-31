"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { getColour } from "@/lib/colours";
import { formatDay, formatHours, formatRange } from "@/lib/format";
import { getPlant } from "@/lib/garden";
import { getDayNotes } from "@/lib/notes";
import { ALL_DAY_HOURS, getHoursOn, OPPORTUNITY_TYPES } from "@/lib/opportunity";
import DayHoursForm from "./DayHoursForm";
import { Plant, Star } from "./Garden";

// One line for a subject, for example "Maths [Revision]   2 hours". A note can
// explain why it is on this day.
function Session({ session, colour, note }) {
  return (
    <li className={`subject-${colour} subject-card rounded-lg px-3 py-1.5`}>
      <div className="flex justify-between gap-4">
        <span className="min-w-0 wrap-break-word">
          {session.name}{" "}
          {session.revision && (
            <span className="ml-1 rounded bg-surface px-2 py-0.5 text-sm text-accent-ink">
              Revision
            </span>
          )}
        </span>
        <span className="shrink-0">{formatHours(session.hours)}</span>
      </div>
      {note && <p className="text-sm wrap-break-word text-soft">{note}</p>}
    </li>
  );
}

// Goes to the place where an exam or opportunity can be deleted.
function ManageLink({ href, name }) {
  return (
    <a
      href={href}
      aria-label={`Manage ${name}`}
      className="link -my-1 inline-flex min-h-10 shrink-0 items-center text-sm"
    >
      Manage
    </a>
  );
}

// One line for an opportunity or a personal event, for example
// "Hack Fest [Hackathon]   all day". In the calendar, an event has a Remove
// button and an opportunity has a Manage link. `hours` is its time on this day.
function ActivityLine({ activity, hours, onRemove, canManage }) {
  const { name, type, startDate, endDate, hoursPerDay } = activity;
  const isEvent = type === "personal";
  return (
    <li className="flex items-baseline justify-between gap-4">
      <span className="min-w-0 wrap-break-word">
        {name}{" "}
        <span
          className={`ml-1 rounded px-2 py-0.5 text-sm ${
            isEvent
              ? "bg-event-soft text-event"
              : "bg-opportunity-soft text-opportunity"
          }`}
        >
          {isEvent ? "Personal event" : OPPORTUNITY_TYPES[type]}
        </span>
        {/* Only daily practice can be shorter (see getHoursOn). */}
        {hours < hoursPerDay && (
          <span className="mt-1 block text-sm text-soft">
            Shorter for your exam
          </span>
        )}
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
            className="button button-danger button-small mt-2 flex"
          >
            Remove event
          </button>
        )}
      </span>
      <span className="shrink-0">
        {hours === ALL_DAY_HOURS ? "all day" : formatHours(hours)}{" "}
        {!isEvent && canManage && (
          <span className="ml-3">
            <ManageLink href={`#check/opportunity-${activity.id}`} name={name} />
          </span>
        )}
      </span>
    </li>
  );
}

// A button on a day. The date is only read out by screen readers.
function DayButton({ label, date, onClick, main = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label}: ${formatDay(date)}`}
      className={`button ${main ? "button-main button-small" : "button-quiet"}`}
    >
      {label}
    </button>
  );
}

const CARD_COLOURS = {
  missed:
    "border-dashed border-careful-line bg-careful-soft",
  completed:
    "border-good-line bg-good-soft",
  normal: "",
};

// Today's work is higher up in the same view.
function goToTodaysWork() {
  const heading = document.getElementById("today-work");
  heading?.focus();
  heading?.scrollIntoView();
}

// One day, with its exams, activities, sessions and buttons.
// The plan and the calendar both use it. `idStart` keeps their ids different.
// `activities` are the opportunities and personal events on this day.
// `isBlooming` plays the flower animation, and onBloomed runs at its end.
// `hideStudy` leaves out the study and its buttons, and links to today's work.
// `examOnly` shows the exam without any study text or buttons.
// `canManage` shows a Manage link beside each exam and opportunity.
export default function DayCard({
  date,
  data,
  activities,
  today,
  actions,
  idStart = "day",
  hideStudy = false,
  examOnly = false,
  onRemoveEvent,
  canManage = false,
  isBlooming,
  onBloomed,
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
  const { cantWait, moreRevision } = getDayNotes(date, data, today);

  const showStudy = !hideStudy && !examOnly;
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
      className={`card ${CARD_COLOURS[status]}`}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold">
          {formatDay(date)}{" "}
          {isToday && (
            <span className="ml-1 rounded bg-accent-soft px-2 py-0.5 text-sm text-accent-ink">
              Today
            </span>
          )}
        </h3>
        {day && showStudy && (
          <Plant
            {...getPlant(day, data)}
            isBlooming={isBlooming}
            onBloomed={onBloomed}
            className={isToday ? "size-10" : "size-7"}
          />
        )}
      </div>

      {exams.map((subject) => (
        <p
          key={subject.id}
          className={`subject-${subject.colour} subject-card mt-1 flex items-center gap-2 rounded-lg px-3 py-1.5 font-medium`}
        >
          <Star />
          <span className="min-w-0 flex-1 wrap-break-word">
            {subject.name} exam
          </span>
          {canManage && (
            <ManageLink
              href={`#subjects/subject-${subject.id}`}
              name={`${subject.name} exam`}
            />
          )}
        </p>
      ))}
      {showStudy && missed && (
        <p className="mt-1 font-medium text-careful">
          {isFuture ? "Can't study this day" : "Missed"}
        </p>
      )}
      {showStudy && isCompleted && (
        <p className="mt-1 font-medium text-good">
          Completed
        </p>
      )}
      {showStudy && !day && (
        <p className="mt-1 text-soft">
          This day is not in your study plan.
        </p>
      )}
      {showStudy && day && !missed && sessions.length === 0 && (
        <p className="mt-1 text-good">
          {activities.length > 0
            ? "No study planned"
            : "Free day: nothing to study"}
        </p>
      )}
      {showStudy && !isPast && isOpen && ownHours !== undefined && (
        <p className="mt-1 text-sm text-soft">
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
              hours={getHoursOn(date, activity, data.subjects)}
              onRemove={onRemoveEvent && (() => onRemoveEvent(activity))}
              canManage={canManage}
            />
          ))}
        </ul>
      )}
      {showStudy && sessions.length > 0 && (
        <ul className="mt-1 space-y-1">
          {sessions.map((session) => (
            // One subject can have study and revision on the same day,
            // so the key needs both parts to be unique.
            <Session
              key={`${session.subjectId}-${session.revision}`}
              session={session}
              colour={getColour(data.subjects, session.subjectId)}
              note={cantWait[session.subjectId]}
            />
          ))}
        </ul>
      )}
      {showStudy &&
        moreRevision.map((note) => (
          <p key={note} className="mt-1 text-sm wrap-break-word text-soft">
            {note}
          </p>
        ))}

      {hideStudy && (
        <button
          type="button"
          onClick={goToTodaysWork}
          className="link mt-1 flex min-h-11 items-center"
        >
          See today’s work
        </button>
      )}
      {showStudy && isEditing && (
        <DayHoursForm
          id={hoursId}
          startHours={ownHours ?? data.hoursPerDay}
          onSave={(hours) => changeDay(() => actions.setHours(date, hours))}
          onCancel={() => changeDay(() => {})}
        />
      )}
      {showStudy && !isEditing && (
        <div className="mt-3 flex flex-wrap items-center gap-2 empty:hidden">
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
