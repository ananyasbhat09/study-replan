"use client";

import { useState } from "react";
import SubjectForm from "./SubjectForm";

// Turns "2027-01-07" into "7 January 2027".
// Using UTC on both sides means time zones can't shift the day.
function formatDate(date) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function StudyApp() {
  const [subjects, setSubjects] = useState([]);

  function addSubject(subject) {
    // The time in milliseconds gives each subject its own id.
    const newSubject = { id: String(Date.now()), ...subject };
    setSubjects([...subjects, newSubject]);
  }

  function deleteSubject(id) {
    setSubjects(subjects.filter((subject) => subject.id !== id));
  }

  return (
    <main className="mx-auto w-full max-w-xl space-y-8 px-4 py-8">
      <header>
        <h1 className="text-3xl font-bold">Study Replan</h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Missed a day? Don&apos;t give up. Replan and keep going.
        </p>
      </header>

      <section>
        <h2 className="mb-4 text-xl font-semibold">Add a subject</h2>
        <SubjectForm onAddSubject={addSubject} />
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold">Your subjects</h2>
        {subjects.length === 0 ? (
          <p className="text-zinc-600 dark:text-zinc-400">
            No subjects yet. Add your first one above.
          </p>
        ) : (
          <ul className="space-y-3">
            {subjects.map((subject) => (
              <li
                key={subject.id}
                className="flex items-center justify-between gap-4 rounded-lg border border-zinc-300 p-4 dark:border-zinc-700"
              >
                <div className="min-w-0">
                  <p className="font-medium wrap-break-word">{subject.name}</p>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    Exam: {formatDate(subject.examDate)}
                  </p>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    Study hours needed: {subject.hoursNeeded}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteSubject(subject.id)}
                  aria-label={`Delete ${subject.name}`}
                  className="h-11 shrink-0 rounded-lg border border-red-700 px-3 text-sm font-medium text-red-700 hover:bg-red-50 dark:border-red-400 dark:text-red-400 dark:hover:bg-red-950"
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
