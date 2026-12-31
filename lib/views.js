// The four views of the app. The address says which one is open, for example
// /app#plan. It can also point to one thing in a view, by its id on the page:
// /app#subjects/subject-123.
//   id: the part of the address after "#"
//   headingId: where the keyboard focus goes when the view opens

export const VIEWS = [
  { id: "dashboard", label: "Dashboard", headingId: "dashboard-title" },
  { id: "check", label: "Can I take this on?", headingId: "can-i-take-this-on" },
  { id: "plan", label: "My plan", headingId: "plan-title" },
  { id: "subjects", label: "Subjects", headingId: "subjects-title" },
];

// Finds the view for an address part like "#plan" or "#plan/some-id". Returns `otherwise` if the
// address has no view, or one that does not exist.
export function getViewId(hash, otherwise) {
  const view = VIEWS.find(({ id }) => hash.split("/")[0] === `#${id}`);
  return view ? view.id : otherwise;
}

// The id after the "/", for example "subject-123". Returns null without one.
export function getTargetId(hash) {
  return hash.split("/")[1] || null;
}

// The view for an address without "#". The example has a filled form, and
// without subjects there is nothing to show yet.
export function getFirstViewId(data, isExample) {
  if (isExample) return "check";
  return data.subjects.length === 0 ? "subjects" : "dashboard";
}
