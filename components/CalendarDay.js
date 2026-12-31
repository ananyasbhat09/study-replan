"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { getEventReport } from "@/lib/events";
import { formatLoss, formatRangeWithYear } from "@/lib/format";
import { getClashesOn, getOpportunitiesByDate } from "@/lib/opportunity";
import ClashWarnings from "./ClashWarnings";
import DayCard from "./DayCard";
import EventForm from "./EventForm";
import { getToday } from "./SubjectForm";

// Says what adding an event changed. `report` comes from getEventReport.
function EventMessage({ event, report }) {
  const { changedDays, losses } = report;
  const days = changedDays === 1 ? "1 day" : `${changedDays} days`;

  return (
    <>
      <p className="font-medium wrap-break-word">
        {event.name} is added for{" "}
        {formatRangeWithYear(event.startDate, event.endDate)}.
      </p>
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
// `message` is what to show after a change: null, { event, report } or
// { removed }. onShowDay(date, message) opens a day with a message above it.
export default function CalendarDay({
  date,
  data,
  today,
  actions,
  message,
  onShowDay,
}) {
  const [isAdding, setIsAdding] = useState(false);

  const { subjects } = data;
  const allActivities = [...data.opportunities, ...data.events];
  const activities = getOpportunitiesByDate(allActivities, subjects)[date] ?? [];

  // Worked out from the saved data each time, so a warning stays until the
  // clash is gone. Right after adding an event, show all of its clashes, also
  // the ones on its other days.
  const clashes = getClashesOn(
    date,
    allActivities,
    subjects,
    today,
    message?.event?.id,
  );

  function openForm() {
    flushSync(() => {
      setIsAdding(true);
      onShowDay(date, null);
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
      // The event may start on another day, so open its first day.
      onShowDay(event.startDate, { event, report });
    });
    document.getElementById("event-message")?.focus();
  }

  function remove(event) {
    flushSync(() => {
      actions.removeEvent(event.id);
      onShowDay(date, { removed: event });
    });
    document.getElementById("event-message")?.focus();
  }

  return (
    <div className="space-y-4">
      <div role="alert" className="empty:hidden">
        <ClashWarnings clashes={clashes} />
      </div>

      {message && (
        <div
          id="event-message"
          tabIndex={-1}
          className="space-y-1 rounded-lg bg-blue-50 p-4 text-blue-900 dark:bg-blue-950 dark:text-blue-200"
        >
          {message.removed ? (
            <p className="wrap-break-word">
              {message.removed.name} is removed from{" "}
              {formatRangeWithYear(
                message.removed.startDate,
                message.removed.endDate,
              )}
              . Your plan is up to date.
            </p>
          ) : (
            <EventMessage event={message.event} report={message.report} />
          )}
        </div>
      )}

      <DayCard
        date={date}
        data={data}
        activities={activities}
        today={today}
        actions={actions}
        idStart="calendar"
        // Today's work is already at the top of the page.
        hideStudy={date === today && subjects.length > 0}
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
