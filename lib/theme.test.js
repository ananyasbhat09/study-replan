import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { clearData } from "./storage.js";
import { loadTheme, saveTheme, THEME_KEY, THEME_SCRIPT } from "./theme.js";

// Tests run without a browser, so this is a small pretend localStorage.
let saved;
beforeEach(() => {
  saved = new Map();
  globalThis.window = {
    localStorage: {
      getItem: (key) => saved.get(key) ?? null,
      setItem: (key, text) => saved.set(key, text),
      removeItem: (key) => saved.delete(key),
    },
  };
});

// Runs the script from the top of the page, and returns the mode that it sets.
function runScript() {
  const page = { documentElement: { dataset: {} } };
  new Function("localStorage", "document", THEME_SCRIPT)(
    window.localStorage,
    page,
  );
  return page.documentElement.dataset.theme;
}

test("follows the device until the student chooses", () => {
  assert.equal(loadTheme(), null);
  assert.equal(runScript(), undefined);
});

test("remembers the choice", () => {
  saveTheme("dark");
  assert.equal(loadTheme(), "dark");
  assert.equal(runScript(), "dark");
});

test("clearing all data keeps the choice", () => {
  saveTheme("light");
  clearData();
  assert.equal(loadTheme(), "light");
});

test("ignores a saved value it does not know", () => {
  saved.set(THEME_KEY, "pink");
  assert.equal(loadTheme(), null);
  assert.equal(runScript(), undefined);
});

test("works when the browser blocks storage", () => {
  globalThis.window = {};
  saveTheme("dark");
  assert.equal(loadTheme(), null);
});
