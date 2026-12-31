import { formatDaysAway, formatRange } from "@/lib/format";
import { OPPORTUNITY_TYPES } from "@/lib/opportunity";
import { getUpcoming } from "@/lib/upcoming";

// The label for each type. All opportunities share one colour.
const LABELS = { exam: "Exam", personal: "Personal event", ...OPPORTUNITY_TYPES };
const LABEL_COLOURS = {
  exam: "bg-red-100 text-red-900 dark:bg-red-900 dark:text-red-100",
  personal: "bg-teal-100 text-teal-900 dark:bg-teal-900 dark:text-teal-100",
};
const OPPORTUNITY_COLOUR =
  "bg-purple-100 text-purple-900 dark:bg-purple-900 dark:text-purple-100";

// The next few things. Pressing one calls onOpen with its next date.
export default function UpcomingList({ data, today, onOpen }) {
  const items = getUpcoming(data, today);
  if (items.length === 0) {
    return (
      <p className="text-zinc-600 dark:text-zinc-400">Nothing coming up yet.</p>
    );
  }

  return (
    <ol className="space-y-2">
      {items.map((item) => (
        // An exam and an event could have the same id, so use the type too.
        <li key={`${item.type}-${item.id}`}>
          <button
            type="button"
            onClick={() => onOpen(item.date)}
            className="flex w-full items-center justify-between gap-4 rounded-lg border border-zinc-300 p-3 text-left hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            <span className="min-w-0 wrap-break-word">
              <span className="font-medium">{item.name}</span>{" "}
              <span
                className={`ml-1 rounded px-2 py-0.5 text-sm ${
                  LABEL_COLOURS[item.type] ?? OPPORTUNITY_COLOUR
                }`}
              >
                {LABELS[item.type]}
              </span>{" "}
              <span className="mt-1 block text-sm text-zinc-600 dark:text-zinc-400">
                {formatRange(item.startDate, item.endDate)}
              </span>
            </span>{" "}
            <span className="shrink-0 text-sm font-medium">
              {formatDaysAway(item.daysAway)}
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}
