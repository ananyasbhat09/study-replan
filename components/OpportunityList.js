import { formatDate, formatHours, formatRange } from "@/lib/format";
import {
  ALL_DAY_HOURS,
  getExamClashes,
  OPPORTUNITY_TYPES,
} from "@/lib/opportunity";
import { getToday } from "./SubjectForm";

// The opportunities the student has accepted.
export default function OpportunityList({ opportunities, subjects, onRemove }) {
  if (opportunities.length === 0) {
    return (
      <p className="text-zinc-600 dark:text-zinc-400">
        Nothing accepted yet. Check one above to see if it fits.
      </p>
    );
  }

  const today = getToday();

  return (
    <ul className="space-y-3">
      {opportunities.map((item) => (
        <li
          key={item.id}
          className="flex items-center justify-between gap-4 rounded-lg border border-zinc-300 p-4 dark:border-zinc-700"
        >
          <div className="min-w-0 text-sm text-zinc-600 dark:text-zinc-400">
            <p className="text-base font-medium wrap-break-word text-foreground">
              {item.name}
            </p>
            <p>
              {OPPORTUNITY_TYPES[item.type]},{" "}
              {item.priority === "must" ? "must do" : "nice to have"}
            </p>
            <p>
              {formatRange(item.startDate, item.endDate)},{" "}
              {item.hoursPerDay === ALL_DAY_HOURS
                ? "all day"
                : `${formatHours(item.hoursPerDay)} a day`}
            </p>
            {item.extraHours > 0 && (
              <p>Adds {formatHours(item.extraHours, "study")} to every day</p>
            )}
            {/* A subject added later can have its exam on these days. */}
            {getExamClashes(item, subjects, today).map((clash) => (
              <p
                key={clash.subjectId}
                className="font-medium wrap-break-word text-red-700 dark:text-red-400"
              >
                Same day as your {clash.name} exam: {formatDate(clash.examDate)}
              </p>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onRemove(item.id)}
            aria-label={`Remove ${item.name}`}
            className="h-11 shrink-0 rounded-lg border border-red-700 px-3 text-sm font-medium text-red-700 hover:bg-red-50 dark:border-red-400 dark:text-red-400 dark:hover:bg-red-950"
          >
            Remove
          </button>
        </li>
      ))}
    </ul>
  );
}
