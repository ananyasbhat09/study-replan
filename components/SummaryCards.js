import { getColour } from "@/lib/colours";
import { formatDaysAway, formatHours } from "@/lib/format";
import { getSummary } from "@/lib/summary";

function SummaryCard({ label, value, note, className }) {
  return (
    <div className={`card flex flex-col p-3 sm:p-4 ${className}`}>
      <dt className="text-sm font-medium">{label}</dt>
      <dd className="mt-1">
        <span className="block text-xl font-bold wrap-break-word sm:text-2xl">
          {value}
        </span>
        <span className="block text-sm text-soft">{note}</span>
      </dd>
    </div>
  );
}

// The four cards under the header. The counting is in lib/summary.js.
export default function SummaryCards({ data, today }) {
  const { nextExam, hoursDone, hoursNeeded, daysBloomed, opportunities } =
    getSummary(data, today);

  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      <SummaryCard
        label="Next exam"
        value={nextExam ? nextExam.name : "None yet"}
        note={nextExam ? formatDaysAway(nextExam.daysAway) : "Add a subject"}
        className={
          nextExam
            ? `subject-${getColour(data.subjects, nextExam.id)} subject-card`
            : "bg-surface"
        }
      />
      <SummaryCard
        label="Study done"
        value={formatHours(hoursDone)}
        note={hoursNeeded > 0 ? `of ${formatHours(hoursNeeded)}` : "Nothing planned yet"}
        className="bg-accent-soft"
      />
      <SummaryCard
        label="Days bloomed"
        value={daysBloomed}
        note={daysBloomed > 0 ? "Completed days" : "Complete a day to start"}
        className="bg-good-soft"
      />
      <SummaryCard
        label="Opportunities"
        value={opportunities}
        note="Accepted"
        className="bg-opportunity-soft"
      />
    </dl>
  );
}
