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
      <p className="text-soft">
        Nothing accepted yet. Check one to see if it fits.
      </p>
    );
  }

  const today = getToday();

  return (
    <ul className="space-y-3">
      {opportunities.map((item) => (
        <li
          key={item.id}
          // The Manage links in the calendar point here.
          id={`opportunity-${item.id}`}
          tabIndex={-1}
          className="card space-y-3"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0 text-sm text-soft">
              <p className="text-base font-medium wrap-break-word text-ink">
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
              className="button button-danger button-small shrink-0"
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
