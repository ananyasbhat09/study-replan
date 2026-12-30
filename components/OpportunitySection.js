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
    <>
      <section className="rounded-xl border-2 border-blue-700 bg-blue-50 p-4 sm:p-6 dark:border-blue-400 dark:bg-blue-950/40">
        <h2
          id="can-i-take-this-on"
          tabIndex={-1}
          className="scroll-mt-6 text-2xl font-bold"
        >
          Can I take this on?
        </h2>
        <p className="mt-1 mb-4 text-zinc-700 dark:text-zinc-300">
          Check a hackathon, internship, contest or daily practice against your
          exams.
        </p>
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
            First add a subject and your free hours above.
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
      </section>

      <section>
        <h2
          id="accepted-opportunities"
          tabIndex={-1}
          className="mb-4 text-xl font-semibold"
        >
          Your opportunities
        </h2>
        <OpportunityList
          opportunities={opportunities}
          subjects={subjects}
          onRemove={remove}
        />
      </section>
    </>
  );
}
