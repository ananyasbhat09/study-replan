"use client";

import { use, useEffect, useState } from "react";
import { browser, flushSync } from "react-dom";
import { formatDate } from "@/lib/format";
import { replanAll } from "@/lib/opportunity";
import { getRevisionNotes, getWarnings } from "@/lib/planner";
import { clearData, emptyData, loadData, saveData } from "@/lib/storage";
import HoursForm from "./HoursForm";
import OpportunitySection from "./OpportunitySection";
import PlanView from "./PlanView";
import SubjectForm, { getToday } from "./SubjectForm";

const PROBLEM_MESSAGES = {
  blocked:
    "Your browser is not letting us save. You can still use the app, but your plan will be lost when you close it.",
  broken:
    "We could not read your saved plan, so we are starting with an empty one.",
};

export default function StudyApp() {
  // The server can't see localStorage. This line makes the server show the
  // "Loading" message from page.js, and run the rest only in the browser.
  use(browser("The saved plan is in localStorage."));

  // Reads the saved data once, when the app opens.
  const [loaded] = useState(loadData);
  const [data, setData] = useState(loaded.data);
  const [problem, setProblem] = useState(loaded.problem);
  const [today, setToday] = useState(getToday);
  // Changing this key starts the whole screen again, with empty boxes.
  const [screenKey, setScreenKey] = useState(0);
  const { subjects, hoursPerDay, missedDates, opportunities, plan } = data;

  // A phone can keep the page open overnight. When the student comes back to
  // it, check which day it is.
  useEffect(() => {
    const checkDay = () => setToday(getToday());
    document.addEventListener("visibilitychange", checkDay);
    return () => document.removeEventListener("visibilitychange", checkDay);
  }, []);

  // Every change goes through here, so the plan is always up to date and
  // always respects missed days and accepted opportunities. It is also the
  // only place that saves, so opening the app never changes the saved data.
  // Days before `fromDate` stay the same.
  function update(changes, fromDate = getToday()) {
    const newData = { ...data, ...changes };
    // Without valid free hours we keep the old plan, but don't show it.
    if (newData.hoursPerDay !== null) {
      newData.plan = replanAll(newData, fromDate);
    }
    setData(newData);
    setToday(getToday());

    // While the free hours box is empty or wrong, keep the last good save.
    if (changes.hoursPerDay !== null) {
      setProblem(saveData(newData) ? null : "blocked");
    }
  }

  function clearAll() {
    const sure = window.confirm(
      "Are you sure? This deletes all your subjects, opportunities and your plan. You can't undo it.",
    );
    if (!sure) return;

    flushSync(() => {
      setProblem(clearData() ? null : "blocked");
      setData(emptyData);
      setScreenKey(screenKey + 1);
    });
    // The button is far down the page, so go back to the top.
    document.getElementById("app-title")?.focus();
  }

  function addSubject(subject) {
    // The time in milliseconds gives each subject its own id.
    const newSubject = { id: String(Date.now()), ...subject };
    update({ subjects: [...subjects, newSubject] });
  }

  function deleteSubject(id) {
    update({ subjects: subjects.filter((subject) => subject.id !== id) });
  }

  function markMissed(date) {
    // For a past day, plan again from that day. Otherwise start from today.
    const now = getToday();
    const fromDate = date < now ? date : now;
    update({ missedDates: [...missedDates, date] }, fromDate);
  }

  function undoMissed(date) {
    update({
      missedDates: missedDates.filter((missedDate) => missedDate !== date),
    });
  }

  // Warnings and notes only help while there is still time to study.
  const upcoming = subjects.filter((subject) => subject.examDate > today);

  return (
    <main
      key={screenKey}
      className="mx-auto w-full max-w-xl space-y-8 px-4 py-8"
    >
      <header>
        <h1 id="app-title" tabIndex={-1} className="text-3xl font-bold">
          Study Replan
        </h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Missed a day? Don&apos;t give up. Replan and keep going.
        </p>
      </header>

      {problem && (
        <p
          role="status"
          className="rounded-lg border border-amber-600 bg-amber-50 p-4 text-amber-900 dark:border-amber-500 dark:bg-amber-950 dark:text-amber-200"
        >
          {PROBLEM_MESSAGES[problem]}
        </p>
      )}

      <section>
        <h2 className="mb-4 text-xl font-semibold">Add a subject</h2>
        <SubjectForm onAddSubject={addSubject} />
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold">Your subjects</h2>
        {subjects.length === 0 ? (
          <p className="text-zinc-600 dark:text-zinc-400">
            No subjects yet. Add your first one above.
          </p>
        ) : (
          <ul className="space-y-3">
            {subjects.map((subject) => (
              <li
                key={subject.id}
                className="flex items-center justify-between gap-4 rounded-lg border border-zinc-300 p-4 dark:border-zinc-700"
              >
                <div className="min-w-0">
                  <p className="font-medium wrap-break-word">{subject.name}</p>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    Exam: {formatDate(subject.examDate)}
                  </p>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    Study hours needed: {subject.hoursNeeded}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteSubject(subject.id)}
                  aria-label={`Delete ${subject.name}`}
                  className="h-11 shrink-0 rounded-lg border border-red-700 px-3 text-sm font-medium text-red-700 hover:bg-red-50 dark:border-red-400 dark:text-red-400 dark:hover:bg-red-950"
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold">Your free time</h2>
        <HoursForm
          startHours={hoursPerDay}
          onChangeHours={(hours) => update({ hoursPerDay: hours })}
        />
      </section>

      <OpportunitySection
        data={data}
        onChange={(newOpportunities) =>
          update({ opportunities: newOpportunities })
        }
      />

      <section>
        <h2 className="mb-4 text-xl font-semibold">Your plan</h2>
        <PlanView
          plan={plan}
          today={today}
          subjects={subjects}
          opportunities={opportunities}
          warnings={getWarnings(plan, upcoming)}
          revisionNotes={getRevisionNotes(plan, upcoming)}
          hasHours={hoursPerDay !== null}
          onMissDay={markMissed}
          onUndoDay={undoMissed}
        />
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold">Your data</h2>
        <p className="mb-4 text-zinc-600 dark:text-zinc-400">
          Your plan is saved only in this browser, on this device.
        </p>
        <button
          type="button"
          onClick={clearAll}
          className="h-12 w-full rounded-lg border border-red-700 px-4 font-medium text-red-700 hover:bg-red-50 dark:border-red-400 dark:text-red-400 dark:hover:bg-red-950"
        >
          Clear all data
        </button>
      </section>
    </main>
  );
}
