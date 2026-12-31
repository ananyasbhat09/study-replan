"use client";

import { useState } from "react";
import { formatHours } from "@/lib/format";
import {
  findOpportunityErrors,
  OPPORTUNITY_TYPES,
  SHORT_PRACTICE_DAYS,
  SHORT_PRACTICE_HOURS,
} from "@/lib/opportunity";
import { Field, getLatestDate, getToday } from "./SubjectForm";
import TimeFields, { emptyTimes, readTimes } from "./TimeFields";

const PRIORITIES = { must: "Must do", nice: "Nice to have" };

// startValues fills the boxes at the start (used by the example), or is null.
// onCheck gets the finished opportunity.
// onEdit runs when anything is changed, because an old answer is then wrong.
export default function OpportunityForm({ startValues, onCheck, onEdit }) {
  const [name, setName] = useState(startValues?.name ?? "");
  const [type, setType] = useState("hackathon");
  const [times, setTimes] = useState({
    ...emptyTimes,
    startDate: startValues?.startDate ?? "",
    endDate: startValues?.endDate ?? "",
  });
  const [priority, setPriority] = useState("must");
  const [errors, setErrors] = useState({});

  function changeType(event) {
    const newType = event.target.value;
    setType(newType);
    // Daily practice only takes part of a day.
    if (newType === "practice") setTimes({ ...times, allDay: false });
  }

  function handleSubmit(event) {
    event.preventDefault();

    const values = {
      name: name.trim(),
      type,
      ...readTimes(times),
      priority,
    };
    const newErrors = findOpportunityErrors(
      values,
      getToday(),
      getLatestDate(),
    );
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    onCheck({ id: String(Date.now()), ...values });
  }

  return (
    <form
      onSubmit={handleSubmit}
      onChange={onEdit}
      noValidate
      className="space-y-4"
    >
      <Field
        id="opportunity-name"
        label="Name"
        type="text"
        placeholder="For example, Smart City Hackathon"
        value={name}
        onChange={(event) => setName(event.target.value)}
        error={errors.name}
      />
      <Field
        id="opportunity-type"
        label="Type"
        value={type}
        onChange={changeType}
      >
        {Object.entries(OPPORTUNITY_TYPES).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </Field>
      {type === "practice" && (
        <p className="text-sm text-soft">
          Near an exam, practice gets shorter by itself, so you keep your streak.
          It takes at most {formatHours(SHORT_PRACTICE_HOURS)} on the exam day
          and the {SHORT_PRACTICE_DAYS} days before it.
        </p>
      )}
      <TimeFields
        idStart="opportunity"
        times={times}
        errors={errors}
        onChange={(change) => setTimes({ ...times, ...change })}
      />

      <fieldset>
        <legend className="font-medium">How important is it?</legend>
        <div className="flex flex-wrap gap-x-6">
          {Object.entries(PRIORITIES).map(([value, label]) => (
            <label key={value} className="flex min-h-11 items-center gap-3">
              <input
                type="radio"
                name="opportunity-priority"
                value={value}
                checked={priority === value}
                onChange={() => setPriority(value)}
                className="size-5 accent-accent"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <button
        type="submit"
        className="button button-main w-full"
      >
        Can I take this on?
      </button>
    </form>
  );
}
