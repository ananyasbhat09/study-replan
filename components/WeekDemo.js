"use client";

import { useRef, useState } from "react";
import { DAY_NAMES, EXAM, getDemo, HACKATHON } from "@/lib/demo";
import { formatHours, formatLoss } from "@/lib/format";
import { Plant, Star } from "./Garden";
import { getMessage } from "./OpportunityResult";

// For example, "Friday" or "Tuesday to Wednesday".
function getDays(start, { length }) {
  const first = DAY_NAMES[start];
  return length === 1 ? first : `${first} to ${DAY_NAMES[start + length - 1]}`;
}

// A block that moves along the week, by mouse, finger or arrow keys.
// For screen readers it is a slider.
function MovableBlock({ name, range, start, onMove, className, children }) {
  // Where the drag began: { x, start }, or null.
  const drag = useRef(null);

  function handlePointerDown(event) {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, start };
  }

  function handlePointerMove(event) {
    if (!drag.current) return;
    const dayWidth = event.currentTarget.parentElement.clientWidth / 7;
    const days = Math.round((event.clientX - drag.current.x) / dayWidth);
    onMove(drag.current.start + days);
  }

  function handleKeyDown(event) {
    const moves = {
      ArrowLeft: start - 1,
      ArrowDown: start - 1,
      ArrowRight: start + 1,
      ArrowUp: start + 1,
      Home: range.first,
      End: range.last,
    };
    if (!(event.key in moves)) return;
    event.preventDefault(); // Stops the page from scrolling.
    onMove(moves[event.key]);
  }

  return (
    <div className="relative h-12">
      <div
        role="slider"
        tabIndex={0}
        aria-label={name}
        aria-valuemin={range.first + 1}
        aria-valuemax={range.last + 1}
        aria-valuenow={start + 1}
        aria-valuetext={getDays(start, range)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onKeyDown={handleKeyDown}
        style={{
          left: `${(start / 7) * 100}%`,
          width: `${(range.length / 7) * 100}%`,
        }}
        // "touch-pan-y" still lets a finger scroll the page up and down.
        className="absolute inset-y-0 cursor-grab touch-pan-y p-0.5 select-none active:cursor-grabbing motion-safe:transition-[left] motion-safe:duration-150"
      >
        <span
          className={`flex h-full items-center justify-center gap-1 rounded-lg text-xs font-semibold sm:text-sm ${className}`}
        >
          {children}
        </span>
      </div>
    </div>
  );
}

// The name, the days and two buttons, for people who don't want to drag.
function MoveButtons({ name, range, start, onMove }) {
  // The button stays there at the end of the week, so it keeps the focus.
  const buttons = [
    { label: "earlier", arrow: "←", to: start - 1, isOff: start === range.first },
    { label: "later", arrow: "→", to: start + 1, isOff: start === range.last },
  ];
  return (
    <div className="flex items-center justify-between gap-3">
      <p className="min-w-0">
        <span className="font-semibold">{name}:</span> {getDays(start, range)}
      </p>
      <div className="flex shrink-0 gap-2">
        {buttons.map(({ label, arrow, to, isOff }) => (
          <button
            key={label}
            type="button"
            aria-label={`Move the ${name.toLowerCase()} ${label}`}
            aria-disabled={isOff}
            onClick={() => onMove(to)}
            className="button button-plain button-small aria-disabled:cursor-not-allowed aria-disabled:border-line aria-disabled:text-soft"
          >
            {arrow}
          </button>
        ))}
      </div>
    </div>
  );
}

// The answer, with the same words as in the app.
function Answer({ result }) {
  const { status, changes, suggestions } = result;
  const { heading, reason } = getMessage(status, suggestions);
  const [change] = changes; // The demo has only one subject.
  const isLosing = change.extraHoursShort > 0 || change.revisionHoursLost > 0;

  return (
    // role="status" makes screen readers read out each new answer.
    <div role="status" className="min-h-36 rounded-xl bg-accent-soft p-4">
      <p className="text-lg font-bold">{heading}</p>
      <p className="mt-1">{reason}</p>
      {isLosing && (
        <p className="mt-1">
          {change.name} would lose {formatLoss(change)}.
        </p>
      )}
      {suggestions?.extraHoursPerDay && (
        <p className="mt-1">
          To make it fit, study {formatHours(suggestions.extraHoursPerDay)} more
          a day.
        </p>
      )}
      {status === "exam-clash" && (
        <p className="mt-1">Try moving one of them to another day.</p>
      )}
    </div>
  );
}

// A small week to play with. Everything stays on this page. Nothing is saved.
export default function WeekDemo() {
  const [examDay, setExamDay] = useState(EXAM.start);
  const [hackathonDay, setHackathonDay] = useState(HACKATHON.start);
  const { result, days } = getDemo(examDay, hackathonDay);

  // Never outside the days that are allowed.
  const limit = (day, { first, last }) => Math.min(last, Math.max(first, day));
  const moveExam = (day) => setExamDay(limit(day, EXAM));
  const moveHackathon = (day) => setHackathonDay(limit(day, HACKATHON));

  return (
    <div className="card space-y-5 sm:p-6">
      <p className="w-fit rounded bg-accent-soft px-2 py-0.5 text-sm font-medium text-accent-ink">
        Example
      </p>
      <div className="rounded-xl border border-line p-1">
        <ol className="grid grid-cols-7">
          {DAY_NAMES.map((name, index) => (
            <li key={name} className="flex flex-col items-center gap-1 py-1">
              <span className="text-xs font-medium" aria-hidden="true">
                {name.slice(0, 3)}
              </span>
              <span className="sr-only">
                {name}: {days[index]?.plant ? "study" : "no study"}
              </span>
              <span className="flex h-7 items-center">
                <Plant {...days[index]} className="size-6" />
              </span>
            </li>
          ))}
        </ol>
        <MovableBlock
          name="Exam"
          range={EXAM}
          start={examDay}
          onMove={moveExam}
          className="subject-rose bg-(--subject-soft) ring-1 ring-(--subject) ring-inset"
        >
          <Star />
          <span className="hidden sm:inline">Exam</span>
        </MovableBlock>
        <MovableBlock
          name="Hackathon"
          range={HACKATHON}
          start={hackathonDay}
          onMove={moveHackathon}
          className="bg-accent text-white"
        >
          Hackathon
        </MovableBlock>
      </div>

      <div className="space-y-2">
        <MoveButtons
          name="Exam"
          range={EXAM}
          start={examDay}
          onMove={moveExam}
        />
        <MoveButtons
          name="Hackathon"
          range={HACKATHON}
          start={hackathonDay}
          onMove={moveHackathon}
        />
      </div>

      <Answer result={result} />
      <p className="text-sm text-soft">
        In this example, your exam needs 6 study hours and you have 2 free hours a
        day. Each bud is a study day. Nothing here is saved.
      </p>
    </div>
  );
}
