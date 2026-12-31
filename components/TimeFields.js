import { ALL_DAY_HOURS } from "@/lib/opportunity";
import { Field } from "./SubjectForm";

// The start of the form: no dates, all day.
export const emptyTimes = {
  startDate: "",
  endDate: "",
  allDay: true,
  hours: "", // exactly what is typed in the box
};

// Turns the boxes into the parts that an opportunity or event needs.
export function readTimes({ startDate, endDate, allDay, hours }) {
  return {
    startDate,
    endDate,
    hoursPerDay: allDay ? ALL_DAY_HOURS : Number(hours),
  };
}

// The dates and hours boxes. The opportunity and event forms both use them.
// onChange gets only the part that changed.
export default function TimeFields({ idStart, times, errors, onChange }) {
  return (
    <>
      {/* Side by side, if this form (not the whole screen) is wide enough. */}
      <div className="@container">
        <div className="grid items-start gap-4 @sm:grid-cols-2">
          <Field
            id={`${idStart}-start`}
            label="Start date"
            type="date"
            max="9999-12-31"
            value={times.startDate}
            onChange={(event) => onChange({ startDate: event.target.value })}
            error={errors.startDate}
          />
          <Field
            id={`${idStart}-end`}
            label="End date"
            type="date"
            max="9999-12-31"
            value={times.endDate}
            onChange={(event) => onChange({ endDate: event.target.value })}
            error={errors.endDate}
          />
        </div>
      </div>

      <label className="flex min-h-11 items-center gap-3 font-medium">
        <input
          id={`${idStart}-all-day`}
          type="checkbox"
          checked={times.allDay}
          onChange={(event) => onChange({ allDay: event.target.checked })}
          className="size-5 accent-accent"
        />
        It takes all day
      </label>
      {!times.allDay && (
        <Field
          id={`${idStart}-hours`}
          label="Hours per day"
          type="number"
          inputMode="decimal"
          placeholder="For example, 1"
          min="0"
          max="24"
          step="0.5"
          value={times.hours}
          onChange={(event) => onChange({ hours: event.target.value })}
          error={errors.hoursPerDay}
        />
      )}
    </>
  );
}
