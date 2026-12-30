// Turns dates and hours into text for the screen.

// `options` says which parts of the date to show.
// Using UTC on both sides means time zones can't shift the day.
function format(date, options) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    ...options,
    timeZone: "UTC",
  });
}

// For example, "7 January 2027".
export function formatDate(date) {
  return format(date, { day: "numeric", month: "long", year: "numeric" });
}

// For example, "Thursday, 7 January 2027".
export function formatDay(date) {
  return format(date, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// For example, "January 2027".
export function formatMonth(date) {
  return format(date, { month: "long", year: "numeric" });
}

// For example, "1 to 11 January", "30 January to 2 February" or "7 January".
export function formatRange(first, last) {
  const dayAndMonth = { day: "numeric", month: "long" };
  const end = format(last, dayAndMonth);
  if (first === last) return end;
  const sameMonth = first.slice(0, 7) === last.slice(0, 7);
  return `${format(first, sameMonth ? { day: "numeric" } : dayAndMonth)} to ${end}`;
}

// For example, "1 hour" or "2.5 hours". `kind` can add a word: "2 study hours".
export function formatHours(hours, kind = "") {
  const word = hours === 1 ? "hour" : "hours";
  return [hours, kind, word].filter(Boolean).join(" ");
}

// Turns a loss from comparePlans into text, for example
// "2 study hours and 1 revision hour".
export function formatLoss({ extraHoursShort, revisionHoursLost }) {
  const parts = [];
  if (extraHoursShort > 0) parts.push(formatHours(extraHoursShort, "study"));
  if (revisionHoursLost > 0) {
    parts.push(formatHours(revisionHoursLost, "revision"));
  }
  return parts.join(" and ");
}
