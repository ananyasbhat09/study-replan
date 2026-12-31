"use client";

import { useState } from "react";
import { isValidHours } from "@/lib/planner";
import { Field } from "./SubjectForm";

// A small form inside a day, to set the free hours of that date only.
export default function DayHoursForm({ id, startHours, onSave, onCancel }) {
  const [text, setText] = useState(String(startHours));
  const [error, setError] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    const hours = Number(text);
    if (isValidHours(hours)) {
      onSave(hours);
    } else {
      setError("Free hours must be more than 0 and at most 24.");
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-3 space-y-3">
      <Field
        id={id}
        label="Free hours on this day"
        type="number"
        inputMode="decimal"
        min="0"
        max="24"
        step="0.5"
        value={text}
        onChange={(event) => setText(event.target.value)}
        error={error}
      />
      <div className="flex gap-2">
        <button
          type="submit"
          className="button button-main button-small"
        >
          Save hours
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="button button-plain button-small"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
