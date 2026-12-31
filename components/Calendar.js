"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { addMonths, getMarksByDate, getMonthWeeks, getWeekday } from "@/lib/calendar";
import { formatDay, formatMonth } from "@/lib/format";
import { getGarden } from "@/lib/garden";
import { addDays } from "@/lib/planner";
import CalendarDay from "./CalendarDay";
import { Plant, Star } from "./Garden";
import PetalArea from "./PetalArea";
import { getToday } from "./SubjectForm";
import UpcomingList from "./UpcomingList";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// The word for each mark, for screen readers.
const WORDS = {
  exam: "Exam",
  missed: "Missed",
  completed: "Completed",
  study: "Study",
  revision: "Revision",
  opportunity: "Opportunity",
  event: "Personal event",
};

// The marks with a letter. The letter means that nobody has to rely on the
// colour. The other marks are drawings (see Garden.js).
const LETTERS = {
  revision: { letter: "R", colour: "bg-accent" },
  opportunity: { letter: "O", colour: "bg-blue-700" },
  event: { letter: "P", colour: "bg-teal-700" },
};

function Mark({ name }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex size-4 items-center justify-center rounded-sm text-[11px] leading-none font-bold text-white ${LETTERS[name].colour}`}
    >
      {LETTERS[name].letter}
    </span>
  );
}

const navButtonStyle =
  "button button-plain button-small";

function KeyItem({ label, children }) {
  return (
    <li className="flex items-center gap-1.5">
      {children}
      {label}
    </li>
  );
}

// The calendar, the details of the pressed day, and the "Upcoming" list.
// `bloomDate` is the day whose flower is opening now, or null.
export default function Calendar({
  data,
  today,
  actions,
  bloomDate,
  onBloomed,
}) {
  // The day that the keyboard is on. It also decides which month is shown.
  const [current, setCurrent] = useState(today);
  // The day whose details are shown, or null.
  const [selected, setSelected] = useState(null);
  // What to say above the details after a change (see CalendarDay), or null.
  const [message, setMessage] = useState(null);
  const marks = getMarksByDate(data);
  const garden = getGarden(data);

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
    <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <section className="min-w-0">
        <h2 className="section-title">Your calendar</h2>
        <div className="space-y-4">
          <PetalArea className="card garden">
            <div className="space-y-4">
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
                            // Its turn when the calendar grows (see globals.css).
                            style={{ "--turn": index * 7 + place }}
                            className="growing-day p-0 align-top"
                          >
                            <CalendarCell
                              date={date}
                              marks={marks[date] ?? []}
                              garden={garden[date]}
                              isBlooming={date === bloomDate}
                              onBloomed={onBloomed}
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
                <KeyItem label="Planned work">
                  <Plant plant="bud" />
                </KeyItem>
                <KeyItem label="Completed">
                  <Plant plant="flower" />
                </KeyItem>
                <KeyItem label="Missed">
                  <Plant plant="leaf" />
                </KeyItem>
                <KeyItem label="Exam">
                  <Star />
                </KeyItem>
                {Object.keys(LETTERS).map((name) => (
                  <KeyItem key={name} label={WORDS[name]}>
                    <Mark name={name} />
                  </KeyItem>
                ))}
              </ul>
            </div>
          </PetalArea>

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

      <section className="min-w-0">
        <h2 className="section-title">Upcoming</h2>
        <UpcomingList data={data} today={today} onOpen={openDay} />
      </section>
    </div>
  );
}

// One day in the month. Only the current day can be reached with Tab, and the
// arrow keys do the rest. So Tab does not have to go through 31 buttons.
function CalendarCell({
  date,
  marks,
  garden,
  isToday,
  isSelected,
  isCurrent,
  isBlooming,
  onBloomed,
  onOpen,
}) {
  const words = marks.map((name) => WORDS[name]);
  if (isToday) words.unshift("Today");
  // The colour of a plant shows its subject, so say that in words too.
  const names = (garden?.subjects ?? []).map((subject) => subject.name);
  if (names.length > 0) words.push(`Subjects: ${names.join(" and ")}`);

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
          ? "border-accent bg-surface ring-2 ring-accent"
          : "border-line bg-(--day)"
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
      <span className="flex flex-wrap items-center justify-center gap-0.5">
        {marks.includes("exam") && <Star />}
        <Plant {...garden} isBlooming={isBlooming} onBloomed={onBloomed} />
        {marks
          .filter((name) => name in LETTERS)
          .map((name) => (
            <Mark key={name} name={name} />
          ))}
      </span>
    </button>
  );
}
