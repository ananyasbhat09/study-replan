import { getHoursDone } from "@/lib/days";
import { formatDate, formatHours } from "@/lib/format";
import HoursForm from "./HoursForm";
import SubjectForm from "./SubjectForm";

// Everything the plan starts from: the subjects and the free hours. It also has
// the button that deletes everything.
export default function SubjectsView({
  data,
  today,
  isExample,
  canSeeExample,
  onAddSubject,
  onDeleteSubject,
  onChangeHours,
  onClearAll,
}) {
  const { subjects, hoursPerDay } = data;

  return (
    <>
      <div>
        <h1 id="subjects-title" tabIndex={-1} className="view-title">
          Subjects
        </h1>
        {subjects.length === 0 && (
          <>
            <p className="mt-1">
              {canSeeExample
                ? "Add your first subject to start, or look at an example."
                : "Add your first subject to start."}
            </p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => document.getElementById("subject-name")?.focus()}
                className="button button-main sm:min-w-52"
              >
                Add your first subject
              </button>
              {canSeeExample && (
                // A normal link, for the reason in StartButtons.js.
                <a href="/app?example" className="button button-plain sm:min-w-52">
                  See an example
                </a>
              )}
            </div>
          </>
        )}
      </div>

      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-2">
        <div className="min-w-0 space-y-10">
          <section className="fan">
            <h2 id="add-subject" tabIndex={-1} className="section-title">
              Add a subject
            </h2>
            <SubjectForm onAddSubject={onAddSubject} />
          </section>

          <section className="fan">
            <h2 className="section-title">Your free time</h2>
            <div className="card">
              <HoursForm
                startHours={hoursPerDay}
                onChangeHours={onChangeHours}
              />
            </div>
            {subjects.length > 0 && hoursPerDay !== null && (
              <p className="mt-4">
                Your plan is ready.{" "}
                <a href="#plan" className="link">
                  See my plan
                </a>
              </p>
            )}
          </section>
        </div>

        <div className="min-w-0 space-y-10">
          <section className="fan">
            <h2 className="section-title">Your subjects</h2>
            {subjects.length === 0 ? (
              <p className="text-soft">No subjects yet.</p>
            ) : (
              <ul className="space-y-3">
                {subjects.map((subject) => (
                  <li
                    key={subject.id}
                    // The Manage links in the calendar point here.
                    id={`subject-${subject.id}`}
                    tabIndex={-1}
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

          <section className="fan">
            <h2 className="section-title">Your data</h2>
            {/* The link at the bottom of the Dashboard points here. */}
            <div id="your-data" tabIndex={-1} className="card">
              {isExample ? (
                <p className="text-soft">Changes in the example are not saved.</p>
              ) : (
                <>
                  <p className="mb-4 text-soft">
                    Your plan is saved only in this browser, on this device.
                  </p>
                  <button
                    type="button"
                    onClick={onClearAll}
                    className="button button-danger w-full"
                  >
                    Clear all data
                  </button>
                </>
              )}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
