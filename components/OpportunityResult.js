import { formatDate, formatHours } from "@/lib/format";
import { getStudyHours, MAX_EXTRA_HOURS } from "@/lib/opportunity";

const buttonStyle =
  "min-h-12 w-full rounded-lg border border-zinc-500 px-4 py-2 font-medium hover:bg-zinc-100 dark:border-zinc-500 dark:hover:bg-zinc-800";
const mainButtonStyle =
  "min-h-12 w-full rounded-lg bg-blue-700 px-4 py-2 font-medium text-white hover:bg-blue-800";

// The heading and reason for each status.
function getMessage(status, suggestions) {
  if (status === "exam-clash") {
    return {
      heading: "Check your exam day first",
      reason: "This falls on the same day as an exam:",
    };
  }
  if (status === "needs-changes" && suggestions.nothingWorks) {
    return {
      heading: "This is a big one, so choose carefully",
      reason: "Some study hours would not fit before your exams.",
    };
  }
  if (status === "needs-changes") {
    return {
      heading: "You can do this with a small change",
      reason: "As it is, some study hours would not fit before your exams.",
    };
  }
  if (status === "less-revision") {
    return {
      heading: "Yes, but with less revision",
      reason: "All your study hours still fit. You only lose revision time.",
    };
  }
  return {
    heading: "Yes, go for it!",
    reason: "All your study and revision hours still fit.",
  };
}

// For example, "Physics would lose 2 study hours and 4 revision hours."
function describeLoss({ name, extraHoursShort, revisionHoursLost }) {
  const parts = [];
  if (extraHoursShort > 0) parts.push(formatHours(extraHoursShort, "study"));
  if (revisionHoursLost > 0) {
    parts.push(formatHours(revisionHoursLost, "revision"));
  }
  return `${name} would lose ${parts.join(" and ")}.`;
}

// Shows the answer from checkOpportunity. It decides nothing itself.
// onAccept gets the extra hours and the id to drop, if the student chose one.
export default function OpportunityResult({
  opportunity,
  result,
  hoursPerDay,
  accepted,
  onAccept,
  onCancel,
}) {
  const { status, clashes, changes, suggestions } = result;
  const { heading, reason } = getMessage(status, suggestions);
  const losses = changes.filter(
    (change) => change.extraHoursShort > 0 || change.revisionHoursLost > 0,
  );
  const extra = suggestions?.extraHoursPerDay ?? null;
  // The usual hours a day, now and with the extra hours.
  const usualHours = getStudyHours(hoursPerDay, accepted);
  const newHours = getStudyHours(hoursPerDay, accepted, extra ?? 0);
  const hasNice = accepted.some((item) => item.priority === "nice");

  return (
    <div className="mt-6 space-y-4 rounded-lg border border-blue-700 bg-background p-4 dark:border-blue-400">
      <div>
        <h3
          id="opportunity-result"
          tabIndex={-1}
          className="text-lg font-semibold"
        >
          {heading}
        </h3>
        <p className="text-sm wrap-break-word text-zinc-600 dark:text-zinc-400">
          {opportunity.name}
        </p>
      </div>

      <p>{reason}</p>
      {clashes.length > 0 && (
        <ul className="list-disc space-y-1 pl-5 font-medium">
          {clashes.map((clash) => (
            <li key={clash.subjectId} className="wrap-break-word">
              {clash.name} exam on {formatDate(clash.examDate)}
            </li>
          ))}
        </ul>
      )}
      {losses.length > 0 && (
        <ul className="list-disc space-y-1 pl-5">
          {losses.map((change) => (
            <li key={change.subjectId} className="wrap-break-word">
              {describeLoss(change)}
            </li>
          ))}
        </ul>
      )}

      {status === "exam-clash" && (
        <p>
          <strong>Ways to make it fit:</strong> choose dates without the exam
          day, or ask the organisers if you can miss that day.
        </p>
      )}
      {suggestions?.nothingWorks && (
        <p>
          <strong>Ways to make it fit:</strong> we tried up to {MAX_EXTRA_HOURS}{" "}
          extra study hours a day
          {hasNice && ", and dropping each “Nice to have” opportunity"}, but it
          is not enough. Fewer days or fewer hours per day could still work, so
          try changing the form above.
        </p>
      )}

      <div className="space-y-3">
        {suggestions && !suggestions.nothingWorks && (
          <p className="font-medium">Ways to make it fit:</p>
        )}
        {extra !== null && (
          <button
            type="button"
            onClick={() => onAccept({ extraHours: extra })}
            className={mainButtonStyle}
          >
            Accept and add {formatHours(extra, "study")} a day (usually{" "}
            {newHours} instead of {usualHours})
          </button>
        )}
        {suggestions?.canDrop.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onAccept({ dropId: item.id })}
            className={`${buttonStyle} wrap-break-word`}
          >
            Accept and drop {item.name}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onAccept({})}
          className={status === "fits" ? mainButtonStyle : buttonStyle}
        >
          {status === "fits" ? "Accept" : "Accept it as it is"}
        </button>
        <button type="button" onClick={onCancel} className={buttonStyle}>
          Cancel
        </button>
      </div>
    </div>
  );
}
