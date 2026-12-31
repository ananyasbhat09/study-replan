// Decides what the app opens with: the student's own plan, or the example.
// The example is never saved, so it can't become or replace someone's plan.

import { makeExampleData } from "./example.js";
import { hasSavedData, openData, saveData } from "./storage.js";

// `search` is the part of the address with "?". Only "See an example" opens
// /app?example, and a saved plan always comes first. Returns:
//   data and problem: see loadData in storage.js
//   isExample: true while the example is open
//   opportunity: what fills the form in the example, otherwise null
export function openApp(search, today) {
  const wantsExample = new URLSearchParams(search).has("example");
  if (wantsExample && !hasSavedData()) {
    return { ...makeExampleData(today), problem: null, isExample: true };
  }
  return { ...openData(today), isExample: false, opportunity: null };
}

// Saves a change, but never the example. Returns the problem, or null.
export function saveChange(data, isExample) {
  if (isExample) return null;
  return saveData(data) ? null : "blocked";
}
