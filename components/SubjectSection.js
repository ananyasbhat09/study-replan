import { getHoursDone } from "@/lib/days";
import { formatDate, formatHours } from "@/lib/format";
import HoursForm from "./HoursForm";
import SubjectForm from "./SubjectForm";

// Everything the plan starts from: the subjects and the free hours.
export default function SubjectSection({
  data,
  today,
  onAddSubject,
  onDeleteSubject,
  onChangeHours,
}) {
  const { subjects, hoursPerDay } = data;

  return (
    <>
      <section>
        <h2
          id="add-subject"
          tabIndex={-1}
          className="mb-4 text-xl font-semibold"
        >
          Add a subject
        </h2>
        <SubjectForm onAddSubject={onAddSubject} />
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
                    {getHoursDone(data, today, subject.id)} of{" "}
                    {formatHours(subject.hoursNeeded, "study")} done
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteSubject(subject.id)}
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

      <section>
        <h2 className="mb-4 text-xl font-semibold">Your free time</h2>
        <HoursForm startHours={hoursPerDay} onChangeHours={onChangeHours} />
      </section>
    </>
  );
}
