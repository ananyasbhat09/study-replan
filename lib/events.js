// Personal events, such as a family function or a meetup.
// An event looks like:
//   { id, name, type: "personal", startDate, endDate, hoursPerDay }
// It takes hours away from its days in the same way as an opportunity.

import { comparePlans, getClashesOf, replanAll } from "./opportunity.js";

export function addEvent({ events }, event) {
  return { events: [...events, event] };
}

export function removeEvent({ events }, id) {
  return { events: events.filter((event) => event.id !== id) };
}

// Says what changes when an event is added. Returns:
//   changedDays: how many days get a different plan
//   losses: study and revision that no longer fits (see comparePlans)
//   clashes: exams and other activities on its days (see getClashes)
export function getEventReport(data, event, today) {
  const clashes = getClashesOf(
    event,
    [...data.opportunities, ...data.events],
    data.subjects,
    today,
  );
  // Without valid free hours there is no plan to compare yet.
  if (data.hoursPerDay === null) return { changedDays: 0, losses: [], clashes };

  const planBefore = replanAll(data, today);
  const planAfter = replanAll({ ...data, ...addEvent(data, event) }, today);

  // Both plans have the same days, so we can compare them one by one.
  const changedDays = planAfter.filter(
    (day, index) =>
      JSON.stringify(day.sessions) !==
      JSON.stringify(planBefore[index].sessions),
  ).length;
  const losses = comparePlans(planBefore, planAfter, data.subjects).filter(
    (change) => change.extraHoursShort > 0 || change.revisionHoursLost > 0,
  );
  return { changedDays, losses, clashes };
}
