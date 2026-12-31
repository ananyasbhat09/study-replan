// The four views of the app. The address says which one is open, for example
// /app#plan.
//   id: the part of the address after "#"
//   headingId: where the keyboard focus goes when the view opens

export const VIEWS = [
  { id: "dashboard", label: "Dashboard", headingId: "dashboard-title" },
  { id: "check", label: "Can I take this on?", headingId: "can-i-take-this-on" },
  { id: "plan", label: "My plan", headingId: "plan-title" },
  { id: "subjects", label: "Subjects", headingId: "subjects-title" },
];

// Finds the view for an address part like "#plan". Returns `otherwise` if the
// address has no view, or one that does not exist.
export function getViewId(hash, otherwise) {
  const view = VIEWS.find(({ id }) => hash === `#${id}`);
  return view ? view.id : otherwise;
}

// The view for an address without "#". The example has a filled form, and
// without subjects there is nothing to show yet.
export function getFirstViewId(data, isExample) {
  if (isExample) return "check";
  return data.subjects.length === 0 ? "subjects" : "dashboard";
}
