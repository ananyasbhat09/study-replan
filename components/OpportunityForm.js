"use client";

import { useState } from "react";
import {
  ALL_DAY_HOURS,
  findOpportunityErrors,
  OPPORTUNITY_TYPES,
} from "@/lib/opportunity";
import { Field, getLatestDate, getToday } from "./SubjectForm";

const PRIORITIES = { must: "Must do", nice: "Nice to have" };

// startValues fills the boxes at the start (used by the example), or is null.
// onCheck gets the finished opportunity.
// onEdit runs when anything is changed, because an old answer is then wrong.
export default function OpportunityForm({ startValues, onCheck, onEdit }) {
  const [name, setName] = useState(startValues?.name ?? "");
  const [type, setType] = useState("hackathon");
  const [startDate, setStartDate] = useState(startValues?.startDate ?? "");
  const [endDate, setEndDate] = useState(startValues?.endDate ?? "");
  const [allDay, setAllDay] = useState(true);
  const [hours, setHours] = useState("");
  const [priority, setPriority] = useState("must");
  const [errors, setErrors] = useState({});

  function changeType(event) {
    const newType = event.target.value;
    setType(newType);
    // Daily practice only takes part of a day.
    if (newType === "practice") setAllDay(false);
  }

  function handleSubmit(event) {
    event.preventDefault();

    const values = {
      name: name.trim(),
      type,
      startDate,
      endDate,
      hoursPerDay: allDay ? ALL_DAY_HOURS : Number(hours),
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
      <Field
        id="opportunity-start"
        label="Start date"
        type="date"
        max="9999-12-31"
        value={startDate}
        onChange={(event) => setStartDate(event.target.value)}
        error={errors.startDate}
      />
      <Field
        id="opportunity-end"
        label="End date"
        type="date"
        max="9999-12-31"
        value={endDate}
        onChange={(event) => setEndDate(event.target.value)}
        error={errors.endDate}
      />

      <label className="flex min-h-11 items-center gap-3 font-medium">
        <input
          id="opportunity-all-day"
          type="checkbox"
          checked={allDay}
          onChange={(event) => setAllDay(event.target.checked)}
          className="size-5"
        />
        It takes all day
      </label>
      {!allDay && (
        <Field
          id="opportunity-hours"
          label="Hours per day"
          type="number"
          inputMode="decimal"
          placeholder="For example, 1"
          min="0"
          max="24"
          step="0.5"
          value={hours}
          onChange={(event) => setHours(event.target.value)}
          error={errors.hoursPerDay}
        />
      )}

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
                className="size-5"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <button
        type="submit"
        className="h-12 w-full rounded-lg bg-blue-700 px-4 font-medium text-white hover:bg-blue-800"
      >
        Can I take this on?
      </button>
    </form>
  );
}
