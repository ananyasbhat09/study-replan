"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { checkOpportunity, getSituation } from "@/lib/opportunity";
import OpportunityForm from "./OpportunityForm";
import OpportunityList from "./OpportunityList";
import OpportunityResult from "./OpportunityResult";
import { getToday } from "./SubjectForm";

// Updates the screen at once, then moves the keyboard focus to `id`, because
// the button that was pressed may be gone.
function changeAndFocus(change, id) {
  flushSync(change);
  document.getElementById(id)?.focus();
}

// Two paths that split apart, for a moment, when this view opens. The movement
// is in app/globals.css.
function SplitPaths() {
  return (
    <svg
      viewBox="0 0 200 100"
      aria-hidden="true"
      className="split-paths"
      fill="none"
      strokeWidth="5"
      strokeLinecap="round"
    >
      <path d="M100 95V70C100 45 40 50 30 8" pathLength="1" stroke="var(--accent)" />
      <path d="M100 95V70C100 45 160 50 170 8" pathLength="1" stroke="var(--stem)" />
    </svg>
  );
}

export default function OpportunitySection({
  data,
  exampleOpportunity,
  onChange,
}) {
  // The opportunity being checked. It is not accepted yet.
  const [candidate, setCandidate] = useState(null);
  // Changing a component's key makes React start it again, with empty boxes.
  const [formKey, setFormKey] = useState(0);
  // What the form starts with. The example is only used once.
  const [startValues, setStartValues] = useState(exampleOpportunity);

  const { subjects, hoursPerDay, opportunities } = data;
  const canCheck = subjects.length > 0 && hoursPerDay !== null;

  // Worked out each time, so the answer is right even if subjects change.
  const result =
    canCheck && candidate
      ? checkOpportunity(
          getSituation(data, getToday()),
          opportunities,
          candidate,
        )
      : null;

  function accept({ extraHours = 0, dropId = null }) {
    const others = opportunities.filter((item) => item.id !== dropId);
    changeAndFocus(() => {
      onChange([...others, { ...candidate, extraHours }]);
      setCandidate(null);
      setStartValues(null);
      setFormKey(formKey + 1);
    }, "accepted-opportunities");
  }

  function remove(id) {
    changeAndFocus(
      () => onChange(opportunities.filter((item) => item.id !== id)),
      "accepted-opportunities",
    );
  }

  return (
    <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      {/* The most noticeable part: the only card with a coloured top. */}
      <section className="card border-2 border-accent p-0 shadow-xl">
        <div className="rounded-t-[0.85rem] bg-linear-to-r from-accent to-accent-hover px-4 py-5 text-white sm:px-6">
          <h1
            id="can-i-take-this-on"
            tabIndex={-1}
            className="text-3xl font-bold tracking-tight outline-white"
          >
            Can I take this on?
          </h1>
          <p className="mt-1">
            Check a hackathon, internship, contest or daily practice against your
            exams.
          </p>
        </div>
        <div className="relative p-4 sm:p-6">
          <SplitPaths />
          <div className="after-paths">
            {canCheck ? (
              <OpportunityForm
                key={formKey}
                startValues={startValues}
                onCheck={(opportunity) =>
                  changeAndFocus(
                    () => setCandidate(opportunity),
                    "opportunity-result",
                  )
                }
                onEdit={() => setCandidate(null)}
              />
            ) : (
              <p className="font-medium">
                First{" "}
                <a href="#subjects" className="link">
                  add a subject and your free hours per day
                </a>
                .
              </p>
            )}
            {result && (
              <OpportunityResult
                opportunity={candidate}
                result={result}
                hoursPerDay={hoursPerDay}
                accepted={opportunities}
                onAccept={accept}
                onCancel={() =>
                  changeAndFocus(() => setCandidate(null), "opportunity-name")
                }
              />
            )}
          </div>
        </div>
      </section>

      <section>
        <h2
          id="accepted-opportunities"
          tabIndex={-1}
          className="section-title"
        >
          Your opportunities
        </h2>
        <OpportunityList
          data={data}
          onRemove={remove}
        />
      </section>
    </div>
  );
}
