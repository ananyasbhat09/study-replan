// The example behind the "Try an example" button.
// Without any change, the hackathon leaves Physics 2 hours short.
// One extra study hour a day makes it fit.

import { addDays } from "./planner.js";

export function makeExample(today) {
  return {
    hoursPerDay: 2,
    subject: {
      name: "Physics",
      examDate: addDays(today, 6),
      hoursNeeded: 6,
    },
    // These values fill the form. The student still has to press the button.
    opportunity: {
      name: "Hackathon",
      startDate: addDays(today, 1),
      endDate: addDays(today, 4),
    },
  };
}
