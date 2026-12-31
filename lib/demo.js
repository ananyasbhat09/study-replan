// The small demo on the welcome page: one week with an exam and a hackathon.
// It uses the real planning code, but its data is made up and never saved.

import { getGarden } from "./garden.js";
import {
  ALL_DAY_HOURS,
  checkOpportunity,
  getSituation,
  replanAll,
} from "./opportunity.js";
import { addDays } from "./planner.js";
import { emptyData } from "./storage.js";

// The demo always uses this week. Only the names of the days are shown.
const MONDAY = "2027-01-04";

export const DAY_NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

// Where each thing can start: 0 is Monday and 6 is Sunday. Before Thursday the
// exam would leave too little time to study, even without the hackathon.
export const EXAM = { length: 1, first: 3, last: 6, start: 4 };
export const HACKATHON = { length: 2, first: 0, last: 5, start: 1 };

// Works out the week for an exam and a hackathon on these days. Returns:
//   result: the answer from checkOpportunity
//   days: what grows on each day if you say yes (see getPlant in garden.js)
export function getDemo(examDay, hackathonDay) {
  const hackathon = {
    id: "hackathon",
    name: "Hackathon",
    type: "hackathon",
    priority: "must",
    startDate: addDays(MONDAY, hackathonDay),
    endDate: addDays(MONDAY, hackathonDay + HACKATHON.length - 1),
    hoursPerDay: ALL_DAY_HOURS,
  };
  const data = {
    ...emptyData,
    hoursPerDay: 2,
    subjects: [
      {
        id: "physics",
        name: "Physics",
        colour: "rose",
        examDate: addDays(MONDAY, examDay),
        hoursNeeded: 6,
      },
    ],
  };

  const result = checkOpportunity(getSituation(data, MONDAY), [], hackathon);
  const accepted = { ...data, opportunities: [hackathon] };
  const garden = getGarden({ ...accepted, plan: replanAll(accepted, MONDAY) });
  return {
    result,
    days: DAY_NAMES.map((_, index) => garden[addDays(MONDAY, index)] ?? null),
  };
}
