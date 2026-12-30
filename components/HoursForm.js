"use client";

import { useState } from "react";
import { isValidHours } from "@/lib/planner";
import { Field } from "./SubjectForm";

// `startHours` is the saved number, or null if there is none yet.
export default function HoursForm({ startHours, onChangeHours }) {
  // `text` is exactly what is typed in the box.
  const [text, setText] = useState(String(startHours ?? ""));
  const [error, setError] = useState("");

  function handleChange(event) {
    const newText = event.target.value;
    const hours = Number(newText);
    setText(newText);

    if (isValidHours(hours)) {
      setError("");
      onChangeHours(hours);
    } else {
      setError("Free hours must be more than 0 and at most 24.");
      // null means "no valid number yet", so an old plan is never shown.
      onChangeHours(null);
    }
  }

  return (
    <Field
      id="free-hours"
      label="Free hours per day"
      type="number"
      inputMode="decimal"
      placeholder="For example, 2"
      min="0"
      max="24"
      step="0.5"
      value={text}
      onChange={handleChange}
      error={error}
    />
  );
}
