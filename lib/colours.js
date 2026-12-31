// Gives every subject its own colour. The colours are in app/globals.css.

export const SUBJECT_COLOURS = ["rose", "sky", "peach", "mint", "plum", "lime"];

// Returns the subjects, each with a colour. A subject keeps the colour it has,
// so deleting one never changes the others. A new subject gets the colour that
// is used the least. With more than 6 subjects, some colours are used twice.
export function addColours(subjects) {
  const count = Object.fromEntries(SUBJECT_COLOURS.map((name) => [name, 0]));
  for (const { colour } of subjects) {
    if (SUBJECT_COLOURS.includes(colour)) count[colour] += 1;
  }

  return subjects.map((subject) => {
    if (SUBJECT_COLOURS.includes(subject.colour)) return subject;
    const lowest = Math.min(...Object.values(count));
    const colour = SUBJECT_COLOURS.find((name) => count[name] === lowest);
    count[colour] += 1;
    return { ...subject, colour };
  });
}

// The colour of one subject. Old days can have a subject that was deleted.
// Those get "none", which is shown in the accent colour.
export function getColour(subjects, id) {
  return subjects.find((subject) => subject.id === id)?.colour ?? "none";
}
