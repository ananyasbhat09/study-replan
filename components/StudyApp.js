"use client";

import { use, useEffect, useState } from "react";
import { browser, flushSync } from "react-dom";
import { addColours } from "@/lib/colours";
import {
  completeDay,
  missDate,
  resetDateHours,
  setDateHours,
  undoCompleted,
  undoMissed,
} from "@/lib/days";
import { addEvent, removeEvent } from "@/lib/events";
import { makeExample, makeExampleData } from "@/lib/example";
import { getOpportunitiesByDate, replanAll } from "@/lib/opportunity";
import { getRevisionNotes, getWarnings } from "@/lib/planner";
import { getQuote } from "@/lib/quotes";
import {
  clearData,
  emptyData,
  hasSavedData,
  loadData,
  saveData,
} from "@/lib/storage";
import Calendar from "./Calendar";
import DayCard from "./DayCard";
import OpportunitySection from "./OpportunitySection";
import PlanView from "./PlanView";
import { getToday } from "./SubjectForm";
import SubjectSection from "./SubjectSection";
import SummaryCards from "./SummaryCards";
import ThemeSwitch from "./ThemeSwitch";
import useFreshPage from "./useFreshPage";
import useMediaQuery, { WIDE_SCREEN } from "./useMediaQuery";

const PROBLEM_MESSAGES = {
  blocked:
    "Your browser is not letting us save. You can still use the app, but your plan will be lost when you close it.",
  broken:
    "We could not read your saved plan, so we are starting with an empty one.",
};

// What the app starts with. "See an example" on the welcome page opens
// /app?example. It only works without saved data, and it is not saved until the
// student changes something.
function loadStart() {
  const wantsExample = new URLSearchParams(window.location.search).has("example");
  if (wantsExample && !hasSavedData()) {
    return { problem: null, ...makeExampleData(getToday()) };
  }
  return { ...loadData(), opportunity: null };
}

export default function StudyApp() {
  // The server can't see localStorage. This line makes the server show the
  // "Loading" message from page.js, and run the rest only in the browser.
  use(browser("The saved plan is in localStorage."));

  // Reads the saved data once, when the app opens.
  const [loaded] = useState(loadStart);
  // Subjects from an older version of the app have no colour yet.
  const [data, setData] = useState(() => ({
    ...loaded.data,
    subjects: addColours(loaded.data.subjects),
  }));
  const [problem, setProblem] = useState(loaded.problem);
  const [today, setToday] = useState(getToday);
  // Changing this key starts the whole screen again, with empty boxes.
  const [screenKey, setScreenKey] = useState(0);
  // Fills the opportunity form after "Try an example". Otherwise null.
  const [exampleOpportunity, setExampleOpportunity] = useState(
    loaded.opportunity,
  );
  // The day that was just completed, while its flower opens. Otherwise null.
  const [bloomDate, setBloomDate] = useState(null);
  useFreshPage();
  const isWide = useMediaQuery(WIDE_SCREEN);
  const { subjects, hoursPerDay, opportunities, events, plan } = data;
  const hasSubjects = subjects.length > 0;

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
  // Days before today stay the same, and so does today once it is completed.
  function update(changes) {
    const newData = { ...data, ...changes };
    newData.subjects = addColours(newData.subjects);
    // Without valid free hours we keep the old plan, but don't show it.
    if (newData.hoursPerDay !== null) {
      newData.plan = replanAll(newData, getToday());
    }
    setData(newData);
    setToday(getToday());

    // While the free hours box is empty or wrong, keep the last good save.
    if (changes.hoursPerDay !== null) {
      setProblem(saveData(newData) ? null : "blocked");
    }
  }

  function tryExample() {
    const { subject, opportunity, ...example } = makeExample(getToday());
    flushSync(() => {
      update({
        subjects: [{ id: String(Date.now()), ...subject }],
        // Keep the free hours if the student already gave them.
        hoursPerDay: hoursPerDay ?? example.hoursPerDay,
      });
      setExampleOpportunity(opportunity);
      setScreenKey(screenKey + 1);
    });
    // Go to the filled form, so the student can press the button.
    const heading = document.getElementById("can-i-take-this-on");
    heading?.focus();
    heading?.scrollIntoView();
  }

  function clearAll() {
    const sure = window.confirm(
      "Are you sure? This deletes all your subjects, opportunities, personal events and your plan. You can't undo it.",
    );
    if (!sure) return;

    // Without "?example", a refresh keeps the app empty.
    window.history.replaceState(null, "", "/app");
    flushSync(() => {
      setProblem(clearData() ? null : "blocked");
      setData(emptyData);
      setExampleOpportunity(null);
      setScreenKey(screenKey + 1);
    });
    // The button is far down the page, so go back to the top.
    document.getElementById("app-title")?.focus();
  }

  function addSubject(subject) {
    // The time in milliseconds gives each subject its own id.
    const newSubject = { id: String(Date.now()), ...subject };
    flushSync(() => update({ subjects: [...subjects, newSubject] }));
    if (hasSubjects) return;

    // After the first subject the page changes its order, so take the student
    // to the next thing: the free hours, or today's work.
    const next = hoursPerDay === null ? "free-hours" : "today-work";
    document.getElementById(next)?.focus();
  }

  function deleteSubject(id) {
    const others = subjects.filter((subject) => subject.id !== id);
    flushSync(() => update({ subjects: others }));
    // Without subjects, the form is at the top of the page again.
    if (others.length === 0) document.getElementById("add-subject")?.focus();
  }

  // What the buttons on each day do. The rules are in lib/days.js and
  // lib/events.js.
  const dayActions = {
    miss: (date) => update(missDate(data, date)),
    undoMiss: (date) => update(undoMissed(data, date)),
    complete: (date) => {
      update(completeDay(data, date));
      setBloomDate(date);
    },
    undoComplete: (date) => {
      update(undoCompleted(data, date));
      setBloomDate(null);
    },
    setHours: (date, hours) => update(setDateHours(data, date, hours)),
    resetHours: (date) => update(resetDateHours(data, date)),
    addEvent: (event) => update(addEvent(data, event)),
    removeEvent: (id) => update(removeEvent(data, id)),
  };

  // Warnings and notes only help while there is still time to study.
  const upcoming = subjects.filter((subject) => subject.examDate > today);

  const activitiesToday =
    getOpportunitiesByDate([...opportunities, ...events], subjects)[today] ?? [];

  // The parts of the page. Their order is decided below.
  const parts = {
    today: (
      <section>
        <h2
          id="today-work"
          tabIndex={-1}
          className="section-title scroll-mt-6"
        >
          Today’s work
        </h2>
        {hoursPerDay === null ? (
          <p className="text-soft">
            Enter your{" "}
            <a
              href="#free-hours"
              className="link"
            >
              free hours per day
            </a>{" "}
            to see today’s work.
          </p>
        ) : (
          <DayCard
            key={today}
            date={today}
            data={data}
            activities={activitiesToday}
            today={today}
            actions={dayActions}
            isBlooming={bloomDate === today}
            onBloomed={() => setBloomDate(null)}
          />
        )}
      </section>
    ),
    opportunities: (
      <OpportunitySection
        data={data}
        exampleOpportunity={exampleOpportunity}
        onChange={(newOpportunities) =>
          update({ opportunities: newOpportunities })
        }
      />
    ),
    plan: (
      <section>
        <h2 className="section-title">Your plan</h2>
        <PlanView
          data={data}
          today={today}
          warnings={getWarnings(plan, upcoming)}
          revisionNotes={getRevisionNotes(plan, upcoming)}
          actions={dayActions}
        />
      </section>
    ),
    subjects: (
      <SubjectSection
        data={data}
        today={today}
        onAddSubject={addSubject}
        onDeleteSubject={deleteSubject}
        onChangeHours={(hours) => update({ hoursPerDay: hours })}
      />
    ),
    calendar: (
      <Calendar
        data={data}
        today={today}
        actions={dayActions}
        bloomDate={bloomDate}
        onBloomed={() => setBloomDate(null)}
      />
    ),
    data: (
      <section>
        <h2 className="section-title">Your data</h2>
        <div className="card">
          <p className="mb-4 text-soft">
            Your plan is saved only in this browser, on this device.
          </p>
          <button
            type="button"
            onClick={clearAll}
            className="button button-danger w-full"
          >
            Clear all data
          </button>
        </div>
      </section>
    ),
  };

  // The Tab key follows the order of the parts, so it must match the screen.
  // `main` is the left column and `side` is the right column. On a small screen
  // there is one column, with `side` below `main`. The plan is long, so there
  // it moves into `side`, below the calendar.
  // Without subjects there is nothing to plan, so the subject form comes first.
  const main = hasSubjects
    ? ["today", "opportunities"]
    : ["subjects", "opportunities"];
  const side = hasSubjects
    ? ["calendar", "subjects", "data"]
    : ["calendar", "data"];
  if (isWide) main.push("plan");
  else side.splice(1, 0, "plan");

  // The key lets React move a part without emptying its forms.
  const showPart = (name, className = "") => (
    <div key={name} className={`min-w-0 space-y-10 ${className}`}>
      {parts[name]}
    </div>
  );

  return (
    <main
      key={screenKey}
      className="mx-auto w-full max-w-xl space-y-10 px-4 py-8 sm:py-12 lg:max-w-6xl"
    >
      <header>
        <div className="flex items-center justify-between gap-2">
          <h1
            id="app-title"
            tabIndex={-1}
            className="text-3xl font-bold tracking-tight sm:text-4xl"
          >
            {/* A normal link, for the reason in StartButtons.js. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/">CanITake</a>
          </h1>
          <ThemeSwitch />
        </div>
        <p className="mt-2 text-lg">
          Say yes to opportunities and still be ready for your exams.
        </p>
        <p
          id="daily-quote"
          className="mt-3 border-l-4 border-accent pl-3 text-soft"
        >
          {getQuote(today)}
        </p>
        {!hasSubjects ? (
          <button
            type="button"
            onClick={tryExample}
            className="button button-main mt-5 w-full lg:w-72"
          >
            Try an example
          </button>
        ) : (
          <a
            href="#can-i-take-this-on"
            className="button button-main mt-5 w-full lg:w-72"
          >
            Can I take this on?
          </a>
        )}
      </header>

      {problem && (
        <p
          role="status"
          className="rounded-xl border border-careful-line bg-careful-soft p-4 text-careful"
        >
          {PROBLEM_MESSAGES[problem]}
        </p>
      )}

      <SummaryCards data={data} today={today} />

      {/* The last row takes the leftover space, so a long right column does not
          make gaps in the left column. */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:grid-rows-[auto_auto_1fr]">
        {main.map((name) => showPart(name, "lg:col-start-1"))}
        <div
          key="side"
          className="min-w-0 space-y-10 lg:col-start-2 lg:row-span-3 lg:row-start-1"
        >
          {side.map((name) => showPart(name))}
        </div>
      </div>
    </main>
  );
}
