"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { addMonths, getMarksByDate, getMonthWeeks, getWeekday } from "@/lib/calendar";
import { formatDay, formatMonth } from "@/lib/format";
import { addDays } from "@/lib/planner";
import CalendarDay from "./CalendarDay";
import { getToday } from "./SubjectForm";
import UpcomingList from "./UpcomingList";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// The letter, colour and word for each mark. The letter means that nobody has
// to rely on the colour.
const MARKS = {
  exam: { letter: "E", label: "Exam", colour: "bg-red-700" },
  missed: { letter: "✕", label: "Missed", colour: "bg-amber-800" },
  completed: { letter: "✓", label: "Completed", colour: "bg-green-700" },
  study: { letter: "S", label: "Study", colour: "bg-slate-600" },
  revision: { letter: "R", label: "Revision", colour: "bg-accent" },
  opportunity: { letter: "O", label: "Opportunity", colour: "bg-purple-700" },
  event: { letter: "P", label: "Personal event", colour: "bg-teal-700" },
};

function Mark({ name }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex size-4 items-center justify-center rounded-sm text-[11px] leading-none font-bold text-white ${MARKS[name].colour}`}
    >
      {MARKS[name].letter}
    </span>
  );
}

const navButtonStyle =
  "button button-plain button-small";

// The calendar, the details of the pressed day, and the "Upcoming" list.
export default function Calendar({ data, today, actions }) {
  // The day that the keyboard is on. It also decides which month is shown.
  const [current, setCurrent] = useState(today);
  // The day whose details are shown, or null.
  const [selected, setSelected] = useState(null);
  // What to say above the details after a change (see CalendarDay), or null.
  const [message, setMessage] = useState(null);
  const marks = getMarksByDate(data);

  function showDay(date, newMessage) {
    setCurrent(date);
    setSelected(date);
    setMessage(newMessage);
  }

  // Goes to a date without opening it. In another month, the old details no
  // longer belong to what the calendar shows, so close them.
  function moveTo(date) {
    setCurrent(date);
    if (date.slice(0, 7) !== current.slice(0, 7)) {
      setSelected(null);
      setMessage(null);
    }
  }

  // Moves with the arrow keys, like in other calendars.
  function handleKeyDown(event) {
    const weekday = getWeekday(current);
    const moves = {
      ArrowLeft: () => addDays(current, -1),
      ArrowRight: () => addDays(current, 1),
      ArrowUp: () => addDays(current, -7),
      ArrowDown: () => addDays(current, 7),
      Home: () => addDays(current, -weekday),
      End: () => addDays(current, 6 - weekday),
      PageUp: () => addMonths(current, -1),
      PageDown: () => addMonths(current, 1),
    };
    if (!moves[event.key]) return;

    event.preventDefault(); // Stops the page from scrolling.
    const date = moves[event.key]();
    flushSync(() => moveTo(date));
    document.getElementById(`cell-${date}`)?.focus();
  }

  function openDay(date) {
    flushSync(() => showDay(date, null));
    // Go to the details, which can be below the screen on a phone.
    document.getElementById(`calendar-${date}`)?.focus();
  }

  return (
    <>
      <section>
        <h2 className="section-title">Your calendar</h2>
        <div className="space-y-4">
          <div className="card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 id="calendar-month" aria-live="polite" className="text-lg font-semibold">
                {formatMonth(current)}
              </h3>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => moveTo(addMonths(current, -1))}
                  aria-label="Previous month"
                  className={navButtonStyle}
                >
                  ←
                </button>
                <button
                  type="button"
                  onClick={() => openDay(getToday())}
                  className={navButtonStyle}
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => moveTo(addMonths(current, 1))}
                  aria-label="Next month"
                  className={navButtonStyle}
                >
                  →
                </button>
              </div>
            </div>

            <table
              role="grid"
              aria-labelledby="calendar-month"
              onKeyDown={handleKeyDown}
              className="w-full table-fixed border-separate border-spacing-0.5"
            >
              <thead>
                <tr>
                  {WEEKDAYS.map((weekday) => (
                    <th key={weekday} scope="col" className="pb-1 text-xs font-medium">
                      {weekday}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {getMonthWeeks(current).map((week, index) => (
                  <tr key={index}>
                    {week.map((date, place) =>
                      date === null ? (
                        <td key={place} />
                      ) : (
                        <td
                          key={place}
                          aria-selected={date === selected}
                          className="p-0 align-top"
                        >
                          <CalendarCell
                            date={date}
                            marks={marks[date] ?? []}
                            isToday={date === today}
                            isSelected={date === selected}
                            isCurrent={date === current}
                            onOpen={() => openDay(date)}
                          />
                        </td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>

            <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
              {Object.entries(MARKS).map(([name, { label }]) => (
                <li key={name} className="flex items-center gap-1.5">
                  <Mark name={name} />
                  {label}
                </li>
              ))}
            </ul>
          </div>

          {selected ? (
            // The key gives each day a fresh form.
            <CalendarDay
              key={selected}
              date={selected}
              data={data}
              today={today}
              actions={actions}
              message={message}
              onShowDay={showDay}
            />
          ) : (
            <p className="text-soft">
              Press a day to see its details
            </p>
          )}
        </div>
      </section>

      <section>
        <h2 className="section-title">Upcoming</h2>
        <UpcomingList data={data} today={today} onOpen={openDay} />
      </section>
    </>
  );
}

// One day in the month. Only the current day can be reached with Tab, and the
// arrow keys do the rest. So Tab does not have to go through 31 buttons.
function CalendarCell({
  date,
  marks,
  isToday,
  isSelected,
  isCurrent,
  onOpen,
}) {
  const words = marks.map((name) => MARKS[name].label);
  if (isToday) words.unshift("Today");

  return (
    <button
      id={`cell-${date}`}
      type="button"
      tabIndex={isCurrent ? 0 : -1}
      onClick={onOpen}
      aria-label={[formatDay(date), ...words].join(", ")}
      aria-current={isToday ? "date" : undefined}
      className={`flex min-h-16 w-full flex-col items-center gap-1 rounded-lg border p-1 hover:border-accent focus-visible:relative focus-visible:z-10 ${
        isSelected
          ? "border-accent bg-accent-soft"
          : "border-line"
      }`}
    >
      <span
        className={`text-sm ${
          isToday
            ? "rounded bg-ink px-1.5 font-bold text-surface"
            : ""
        }`}
      >
        {Number(date.slice(8))}
      </span>
      <span className="flex flex-wrap justify-center gap-0.5">
        {marks.map((name) => (
          <Mark key={name} name={name} />
        ))}
      </span>
    </button>
  );
}
