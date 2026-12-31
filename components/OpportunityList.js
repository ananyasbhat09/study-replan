import { formatHours, formatRange } from "@/lib/format";
import {
  ALL_DAY_HOURS,
  getClashesOf,
  OPPORTUNITY_TYPES,
} from "@/lib/opportunity";
import ClashWarnings from "./ClashWarnings";
import { getToday } from "./SubjectForm";

// The opportunities the student has accepted.
export default function OpportunityList({ data, onRemove }) {
  const { opportunities, events, subjects } = data;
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
          className="space-y-3 rounded-lg border border-zinc-300 p-4 dark:border-zinc-700"
        >
          <div className="flex items-center justify-between gap-4">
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
            </div>
            <button
              type="button"
              onClick={() => onRemove(item.id)}
              aria-label={`Remove ${item.name}`}
              className="h-11 shrink-0 rounded-lg border border-red-700 px-3 text-sm font-medium text-red-700 hover:bg-red-50 dark:border-red-400 dark:text-red-400 dark:hover:bg-red-950"
            >
              Remove
            </button>
          </div>
          {/* Exams, opportunities and events added later can clash too. */}
          <ClashWarnings
            clashes={getClashesOf(
              item,
              [...opportunities, ...events],
              subjects,
              today,
            )}
          />
        </li>
      ))}
    </ul>
  );
}
