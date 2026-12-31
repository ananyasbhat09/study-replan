import test from "node:test";
import assert from "node:assert/strict";
import { addDays } from "./planner.js";
import { getQuote, QUOTES } from "./quotes.js";

test("has about 30 different short lines", () => {
  assert.equal(QUOTES.length, 30);
  assert.equal(new Set(QUOTES).size, 30);
  for (const quote of QUOTES) assert.ok(quote.length <= 60, quote);
});

test("the same day always has the same line", () => {
  assert.equal(getQuote("2027-01-06"), getQuote("2027-01-06"));
});

test("changes every day and uses every line", () => {
  // Starts in December, so it also goes into a new year.
  const quotes = QUOTES.map((_, index) => getQuote(addDays("2026-12-20", index)));
  assert.equal(new Set(quotes).size, QUOTES.length);
  // After the last line it starts again.
  assert.equal(getQuote(addDays("2026-12-20", QUOTES.length)), quotes[0]);
});
