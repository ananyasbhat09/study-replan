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

export default function OpportunitySection({ data, onChange }) {
  // The opportunity being checked. It is not accepted yet.
  const [candidate, setCandidate] = useState(null);
  // Changing a component's key makes React start it again, with empty boxes.
  const [formKey, setFormKey] = useState(0);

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
      <section>
        <h2 className="mb-4 text-xl font-semibold">Check an opportunity</h2>
        {canCheck ? (
          <OpportunityForm
            key={formKey}
            onCheck={(opportunity) =>
              changeAndFocus(
                () => setCandidate(opportunity),
                "opportunity-result",
              )
            }
            onEdit={() => setCandidate(null)}
          />
        ) : (
          <p className="text-zinc-600 dark:text-zinc-400">
            Add a subject and your free hours first. Then you can check if a
            hackathon, internship or contest fits.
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
