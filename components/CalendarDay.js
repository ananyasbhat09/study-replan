"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { getEventReport } from "@/lib/events";
import { formatDate, formatLoss } from "@/lib/format";
import { getExamClashes, getOpportunitiesByDate } from "@/lib/opportunity";
import DayCard from "./DayCard";
import EventForm from "./EventForm";
import { getToday } from "./SubjectForm";

// Says what adding an event changed. `report` comes from getEventReport.
function EventMessage({ name, report }) {
  const { changedDays, losses } = report;
  const days = changedDays === 1 ? "1 day" : `${changedDays} days`;

  return (
    <>
      <p className="font-medium wrap-break-word">{name} is added.</p>
      <p>
        {changedDays === 0
          ? "Your study plan did not need to change."
          : `Your study plan changed on ${days}.`}
      </p>
      {changedDays > 0 && losses.length === 0 && (
        <p>All your study and revision still fits.</p>
      )}
      {losses.length > 0 && (
        <>
          <p className="font-medium">This no longer fits:</p>
          <ul className="list-disc pl-5">
            {losses.map((loss) => (
              <li key={loss.subjectId} className="wrap-break-word">
                {loss.name}: {formatLoss(loss)}
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

// The details of the day that was pressed in the calendar.
export default function CalendarDay({ date, data, today, actions }) {
  const [isAdding, setIsAdding] = useState(false);
  // What to show after a change: null, { name, report } or { removed }.
  const [message, setMessage] = useState(null);

  const getActivities = (list) =>
    getOpportunitiesByDate(list, data.subjects)[date] ?? [];
  const events = getActivities(data.events);
  const opportunities = getActivities(data.opportunities);

  // Exams during the events on this day, each listed once.
  const clashes = new Map(
    events
      .flatMap((event) => getExamClashes(event, data.subjects, today))
      .map((clash) => [clash.subjectId, clash]),
  );

  function openForm() {
    flushSync(() => {
      setIsAdding(true);
      setMessage(null);
    });
    document.getElementById("event-name")?.focus();
  }

  function closeForm() {
    flushSync(() => setIsAdding(false));
    document.getElementById("add-event")?.focus();
  }

  function add(event) {
    const report = getEventReport(data, event, getToday());
    flushSync(() => {
      actions.addEvent(event);
      setIsAdding(false);
      setMessage({ name: event.name, report });
    });
    document.getElementById("event-message")?.focus();
  }

  function remove(event) {
    flushSync(() => {
      actions.removeEvent(event.id);
      setMessage({ removed: event.name });
    });
    document.getElementById("event-message")?.focus();
  }

  return (
    <div className="space-y-4">
      {clashes.size > 0 && (
        <ul
          role="alert"
          className="space-y-1 rounded-lg border border-red-700 bg-red-50 p-4 font-medium text-red-800 dark:border-red-400 dark:bg-red-950 dark:text-red-200"
        >
          {[...clashes.values()].map((clash) => (
            <li key={clash.subjectId} className="wrap-break-word">
              Careful: your {clash.name} exam is on {formatDate(clash.examDate)},
              during a personal event.
            </li>
          ))}
        </ul>
      )}

      {message && (
        <div
          id="event-message"
          tabIndex={-1}
          className="space-y-1 rounded-lg bg-blue-50 p-4 text-blue-900 dark:bg-blue-950 dark:text-blue-200"
        >
          {message.removed ? (
            <p className="wrap-break-word">
              {message.removed} is removed. Your plan is up to date.
            </p>
          ) : (
            <EventMessage name={message.name} report={message.report} />
          )}
        </div>
      )}

      <DayCard
        date={date}
        data={data}
        activities={[...opportunities, ...events]}
        today={today}
        actions={actions}
        idStart="calendar"
        onRemoveEvent={remove}
      />

      {isAdding && (
        <EventForm date={date} onAdd={add} onCancel={closeForm} />
      )}
      {!isAdding && date >= today && (
        <button
          id="add-event"
          type="button"
          onClick={openForm}
          className="h-12 w-full rounded-lg border border-blue-700 px-4 font-medium text-blue-700 hover:bg-blue-50 dark:border-blue-400 dark:text-blue-300 dark:hover:bg-blue-950"
        >
          Add a personal event
        </button>
      )}
    </div>
  );
}
