import test from "node:test";
import assert from "node:assert/strict";
import { addColours, getColour, SUBJECT_COLOURS } from "./colours.js";

const makeSubjects = (count) =>
  Array.from({ length: count }, (_, index) => ({ id: String(index) }));

test("the first 6 subjects all get a different colour", () => {
  const colours = addColours(makeSubjects(6)).map((subject) => subject.colour);
  assert.deepEqual(colours, SUBJECT_COLOURS);
});

test("deleting a subject keeps the other colours", () => {
  const [, second, third] = addColours(makeSubjects(3));
  const left = addColours([second, third, { id: "new" }]);
  assert.deepEqual(left.slice(0, 2), [second, third]);
  // The new subject gets the colour that is free again.
  assert.equal(left[2].colour, SUBJECT_COLOURS[0]);
});

test("a 7th subject uses a colour again", () => {
  assert.equal(addColours(makeSubjects(7))[6].colour, SUBJECT_COLOURS[0]);
});

test("replaces a saved colour it does not know", () => {
  assert.equal(addColours([{ id: "a", colour: "neon" }])[0].colour, "rose");
});

test("finds the colour of a subject", () => {
  const subjects = addColours(makeSubjects(2));
  assert.equal(getColour(subjects, "1"), "sky");
  assert.equal(getColour(subjects, "deleted"), "none");
});
