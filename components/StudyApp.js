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
import { getFirstViewId } from "@/lib/views";
import Calendar from "./Calendar";
import DayCard from "./DayCard";
import Menu from "./Menu";
import OpportunitySection from "./OpportunitySection";
import PlanView from "./PlanView";
import PlanWarnings from "./PlanWarnings";
import { getToday } from "./SubjectForm";
import SubjectsView from "./SubjectsView";
import SummaryCards from "./SummaryCards";
import ThemeSwitch from "./ThemeSwitch";
import useFreshPage from "./useFreshPage";
import useMediaQuery, { WIDE_SCREEN } from "./useMediaQuery";
import useView from "./useView";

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

// One of the four views. All of them stay on the page and only one is visible,
// so they share the same data and a half-typed form is never lost.
function View({ id, openView, children }) {
  return (
    <div id={`view-${id}`} hidden={id !== openView} className="space-y-10">
      {children}
    </div>
  );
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
  // Only for an address without a view, so it is decided once.
  const [firstView] = useState(() =>
    getFirstViewId(loaded.data, loaded.opportunity !== null),
  );
  const view = useView(firstView);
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
    window.location.hash = "check";
  }

  function clearAll() {
    const sure = window.confirm(
      "Are you sure? This deletes all your subjects, opportunities, personal events and your plan. You can't undo it.",
    );
    if (!sure) return;

    // Without "?example", a refresh keeps the app empty.
    window.history.replaceState(null, "", "/app#subjects");
    flushSync(() => {
      setProblem(clearData() ? null : "blocked");
      setData(emptyData);
      setExampleOpportunity(null);
      setScreenKey(screenKey + 1);
    });
    // The button is far down the page, so go back to the top.
    window.scrollTo(0, 0);
    document.getElementById("subjects-title")?.focus();
  }

  function addSubject(subject) {
    // The time in milliseconds gives each subject its own id.
    const newSubject = { id: String(Date.now()), ...subject };
    flushSync(() => update({ subjects: [...subjects, newSubject] }));
    // After the first subject, the free hours are the next thing to fill in.
    if (!hasSubjects && hoursPerDay === null) {
      document.getElementById("free-hours")?.focus();
    }
  }

  function deleteSubject(id) {
    const others = subjects.filter((subject) => subject.id !== id);
    flushSync(() => update({ subjects: others }));
    // Without subjects, adding one is the next thing to do.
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

  // An old plan is not shown while there are no valid free hours.
  const warnings = hoursPerDay === null ? [] : getWarnings(plan, upcoming);

  // The Tab key follows the order on the page. So the menu comes first at the
  // top of a wide screen, and last at the bottom of a small one.
  const menu = <Menu view={view} isWide={isWide} />;

  return (
    // "overflow-x-clip" hides the part of a view that slides in from the side.
    <div className="flex-1 overflow-x-clip">
      <main
        key={screenKey}
        className="mx-auto w-full max-w-xl space-y-8 px-4 pt-6 pb-32 lg:max-w-6xl lg:pb-12"
      >
        <header className="flex items-center justify-between gap-2">
          <p className="text-2xl font-bold tracking-tight sm:text-3xl">
            {/* A normal link, for the reason in StartButtons.js. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a id="app-title" href="/">
              CanITake
            </a>
          </p>
          {isWide && menu}
          <ThemeSwitch />
        </header>

        {problem && (
          <p
            role="status"
            className="rounded-xl border border-careful-line bg-careful-soft p-4 text-careful"
          >
            {PROBLEM_MESSAGES[problem]}
          </p>
        )}

        <View id="dashboard" openView={view}>
          <div>
            <h1 id="dashboard-title" tabIndex={-1} className="view-title">
              Dashboard
            </h1>
            <p className="mt-1">
              Say yes to opportunities and still be ready for your exams.
            </p>
            <p
              id="daily-quote"
              className="mt-3 border-l-4 border-accent pl-3 text-soft"
            >
              {getQuote(today)}
            </p>
          </div>

          <PlanWarnings warnings={warnings}>
            <a href="#plan" className="link">
              See my plan
            </a>
          </PlanWarnings>

          <SummaryCards data={data} today={today} />

          <section>
            <h2 id="today-work" tabIndex={-1} className="section-title">
              Today’s work
            </h2>
            {!hasSubjects && (
              <p className="text-soft">
                <a href="#subjects" className="link">
                  Add a subject
                </a>{" "}
                to see today’s work.
              </p>
            )}
            {hasSubjects && hoursPerDay === null && (
              <p className="text-soft">
                Enter your{" "}
                <a href="#subjects" className="link">
                  free hours per day
                </a>{" "}
                to see today’s work.
              </p>
            )}
            {hasSubjects && hoursPerDay !== null && (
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

          <Calendar
            data={data}
            today={today}
            actions={dayActions}
            bloomDate={bloomDate}
            onBloomed={() => setBloomDate(null)}
          />

          <p className="text-center text-sm">
            <a href="#subjects/your-data" className="link text-soft">
              Manage or clear my data
            </a>
          </p>
        </View>

        <View id="check" openView={view}>
          <OpportunitySection
            data={data}
            exampleOpportunity={exampleOpportunity}
            onChange={(newOpportunities) =>
              update({ opportunities: newOpportunities })
            }
          />
        </View>

        <View id="plan" openView={view}>
          <h1 id="plan-title" tabIndex={-1} className="view-title">
            My plan
          </h1>
          <section className="max-w-3xl">
            <h2 className="section-title">Day by day</h2>
            <PlanView
              data={data}
              today={today}
              warnings={warnings}
              revisionNotes={getRevisionNotes(plan, upcoming)}
              actions={dayActions}
            />
          </section>
        </View>

        <View id="subjects" openView={view}>
          <SubjectsView
            data={data}
            today={today}
            onTryExample={tryExample}
            onAddSubject={addSubject}
            onDeleteSubject={deleteSubject}
            onChangeHours={(hours) => update({ hoursPerDay: hours })}
            onClearAll={clearAll}
          />
        </View>

        {!isWide && menu}
      </main>
    </div>
  );
}
