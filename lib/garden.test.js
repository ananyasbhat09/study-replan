import test from "node:test";
import assert from "node:assert/strict";
import { completeDay, missDate, undoCompleted } from "./days.js";
import { getGarden } from "./garden.js";
import { replanAll } from "./opportunity.js";
import { emptyData } from "./storage.js";

const today = "2027-01-04";

// 3 free hours a day. Maths is first, and then Art shares a day with it.
function makeData() {
  const data = {
    ...emptyData,
    hoursPerDay: 3,
    subjects: [
      {
        id: "m",
        name: "Maths",
        colour: "rose",
        examDate: "2027-01-08",
        hoursNeeded: 4,
      },
      {
        id: "a",
        name: "Art",
        colour: "sky",
        examDate: "2027-01-20",
        hoursNeeded: 2,
      },
    ],
  };
  return { ...data, plan: replanAll(data, today) };
}

const maths = { id: "m", name: "Maths", colour: "rose" };
const art = { id: "a", name: "Art", colour: "sky" };

test("planned work is a bud with its subjects", () => {
  const garden = getGarden(makeData());
  assert.deepEqual(garden[today], { plant: "bud", subjects: [maths] });
  assert.deepEqual(garden["2027-01-05"], {
    plant: "bud",
    subjects: [maths, art],
  });
});

test("a completed day is a flower, and undo makes it a bud again", () => {
  const data = makeData();
  const completed = { ...data, ...completeDay(data, today) };
  assert.deepEqual(getGarden(completed)[today], {
    plant: "flower",
    subjects: [maths],
  });
  const undone = { ...completed, ...undoCompleted(completed, today) };
  assert.equal(getGarden(undone)[today].plant, "bud");
});

test("a missed day is a resting leaf", () => {
  const data = makeData();
  const missed = { ...data, ...missDate(data, today) };
  assert.equal(getGarden(missed)[today].plant, "leaf");
});

test("nothing grows on a free day or in an empty app", () => {
  // All study is done by the 6th, and the revision for Art is much later.
  assert.equal(getGarden(makeData())["2027-01-10"].plant, null);
  assert.deepEqual(getGarden(emptyData), {});
});
