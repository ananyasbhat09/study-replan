// Decides what grows on each day of the study garden. The drawings are in
// components/Garden.js.

import { getColour } from "./colours.js";

// What one day of the plan shows. Returns { plant, subjects }:
//   plant: "leaf" (missed), "flower" (completed), "bud" (planned work) or null
//   subjects: the subjects of that day, once each, as { id, name, colour }
export function getPlant(day, { subjects, completedDates }) {
  const names = new Map(
    day.sessions.map((session) => [session.subjectId, session.name]),
  );
  let plant = null;
  if (day.missed) plant = "leaf";
  else if (completedDates.includes(day.date)) plant = "flower";
  else if (day.sessions.length > 0) plant = "bud";

  return {
    plant,
    subjects: [...names].map(([id, name]) => ({
      id,
      name,
      colour: getColour(subjects, id),
    })),
  };
}

// Does this for the whole plan: { "2027-01-06": { plant, subjects } }.
export function getGarden(data) {
  return Object.fromEntries(
    data.plan.map((day) => [day.date, getPlant(day, data)]),
  );
}
