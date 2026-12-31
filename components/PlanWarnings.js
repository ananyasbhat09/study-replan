import { formatHours } from "@/lib/format";

// The subjects with too little time before the exam, or nothing. `warnings`
// comes from getWarnings in lib/planner.js. The children go below the list.
export default function PlanWarnings({ warnings, children }) {
  return (
    // role="status" makes screen readers read out new warnings.
    <div role="status">
      {warnings.length > 0 && (
        <div className="space-y-2 rounded-xl border border-bad-line bg-bad-soft p-4 font-medium text-bad">
          <ul className="space-y-1">
            {warnings.map((warning) => (
              <li key={warning.subjectId} className="wrap-break-word">
                {warning.name} is short by {formatHours(warning.hoursShort)}{" "}
                before the exam.
              </li>
            ))}
          </ul>
          {children}
        </div>
      )}
    </div>
  );
}
