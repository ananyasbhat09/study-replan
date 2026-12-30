"use client";

import { useState } from "react";

// Returns today's date as "YYYY-MM-DD", using the student's own clock.
export function getToday() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// Returns the same day next year. This is the latest date we accept.
export function getLatestDate() {
  const today = getToday();
  const nextYear = Number(today.slice(0, 4)) + 1;
  return `${nextYear}${today.slice(4)}`;
}

// Checks the form. Returns one message for each field that has a problem.
function findErrors(name, examDate, hours) {
  const errors = {};
  if (name.trim() === "") {
    errors.name = "Enter a subject name.";
  }
  if (examDate === "") {
    errors.examDate = "Choose an exam date.";
  } else if (examDate <= getToday()) {
    errors.examDate = "The exam date must be after today.";
  } else if (examDate > getLatestDate()) {
    errors.examDate = "The exam date can't be more than 1 year away.";
  }
  // Number("") is 0, so an empty box is caught here too.
  if (!(Number(hours) > 0)) {
    errors.hours = "Study hours must be more than 0.";
  }
  return errors;
}

// One label, one input and its error message.
// If it has children (the <option>s), it shows a drop-down list instead.
// `...inputProps` passes everything else (type, value...) to the input.
export function Field({ id, label, error, children, ...inputProps }) {
  const Control = children ? "select" : "input";
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-medium">
        {label}
      </label>
      <Control
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className="block h-12 w-full rounded-lg border border-zinc-500 bg-white px-3 text-base text-zinc-900 placeholder:text-zinc-500 aria-invalid:border-red-600 dark:border-zinc-500 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-400 dark:aria-invalid:border-red-400"
        {...inputProps}
      >
        {children}
      </Control>
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1 text-sm text-red-700 dark:text-red-400"
        >
          {error}
        </p>
      )}
    </div>
  );
}

export default function SubjectForm({ onAddSubject }) {
  const [name, setName] = useState("");
  const [examDate, setExamDate] = useState("");
  const [hours, setHours] = useState("");
  const [errors, setErrors] = useState({});

  function handleSubmit(event) {
    // Stop the browser from reloading the page.
    event.preventDefault();

    const newErrors = findErrors(name, examDate, hours);
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    onAddSubject({
      name: name.trim(),
      examDate,
      hoursNeeded: Number(hours),
    });

    // Empty the form, ready for the next subject.
    setName("");
    setExamDate("");
    setHours("");
  }

  // noValidate turns off the browser's own pop-ups, so ours are shown instead.
  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <Field
        id="subject-name"
        label="Subject name"
        type="text"
        placeholder="For example, Maths"
        value={name}
        onChange={(event) => setName(event.target.value)}
        error={errors.name}
      />
      <Field
        id="exam-date"
        label="Exam date"
        type="date"
        max="9999-12-31"
        value={examDate}
        onChange={(event) => setExamDate(event.target.value)}
        error={errors.examDate}
      />
      <Field
        id="study-hours"
        label="Study hours needed"
        type="number"
        inputMode="decimal"
        placeholder="For example, 4"
        min="0"
        step="0.5"
        value={hours}
        onChange={(event) => setHours(event.target.value)}
        error={errors.hours}
      />
      <button
        type="submit"
        className="h-12 w-full rounded-lg bg-blue-700 px-4 font-medium text-white hover:bg-blue-800"
      >
        Add subject
      </button>
    </form>
  );
}
