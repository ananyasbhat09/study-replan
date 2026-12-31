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
          className="section-title"
        >
          Add a subject
        </h2>
        <SubjectForm onAddSubject={onAddSubject} />
      </section>

      <section>
        <h2 className="section-title">Your subjects</h2>
        {subjects.length === 0 ? (
          <p className="text-soft">
            No subjects yet. Add your first one above.
          </p>
        ) : (
          <ul className="space-y-3">
            {subjects.map((subject) => (
              <li
                key={subject.id}
                className={`card subject-${subject.colour} subject-card flex items-center justify-between gap-4`}
              >
                <div className="min-w-0">
                  <p className="font-medium wrap-break-word">{subject.name}</p>
                  <p className="text-sm text-soft">
                    Exam: {formatDate(subject.examDate)}
                  </p>
                  <p className="text-sm text-soft">
                    {getHoursDone(data, today, subject.id)} of{" "}
                    {formatHours(subject.hoursNeeded, "study")} done
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteSubject(subject.id)}
                  aria-label={`Delete ${subject.name}`}
                  className="button button-danger button-small shrink-0"
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="section-title">Your free time</h2>
        <div className="card">
          <HoursForm startHours={hoursPerDay} onChangeHours={onChangeHours} />
        </div>
      </section>
    </>
  );
}
