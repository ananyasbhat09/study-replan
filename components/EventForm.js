"use client";

import { useState } from "react";
import { findOpportunityErrors } from "@/lib/opportunity";
import { Field, getLatestDate, getToday } from "./SubjectForm";
import TimeFields, { emptyTimes, readTimes } from "./TimeFields";

// The form to add a personal event. It starts with the day that was pressed.
export default function EventForm({ date, onAdd, onCancel }) {
  const [name, setName] = useState("");
  const [times, setTimes] = useState({
    ...emptyTimes,
    startDate: date,
    endDate: date,
  });
  const [errors, setErrors] = useState({});

  function handleSubmit(event) {
    event.preventDefault();

    const values = { name: name.trim(), type: "personal", ...readTimes(times) };
    // Events have the same rules as opportunities.
    const newErrors = findOpportunityErrors(
      values,
      getToday(),
      getLatestDate(),
    );
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    onAdd({ id: String(Date.now()), ...values });
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-4 rounded-lg border border-zinc-300 p-4 dark:border-zinc-700"
    >
      <h3 className="font-semibold">Add a personal event</h3>
      <Field
        id="event-name"
        label="Event name"
        type="text"
        placeholder="For example, Family function"
        value={name}
        onChange={(event) => setName(event.target.value)}
        error={errors.name}
      />
      <TimeFields
        idStart="event"
        times={times}
        errors={errors}
        onChange={(change) => setTimes({ ...times, ...change })}
      />
      <div className="flex gap-2">
        <button
          type="submit"
          className="h-12 flex-1 rounded-lg bg-blue-700 px-4 font-medium text-white hover:bg-blue-800"
        >
          Add event
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="h-12 rounded-lg border border-zinc-500 px-4 font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
