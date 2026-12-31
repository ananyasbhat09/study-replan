"use client";

import { use, useLayoutEffect, useState } from "react";
import { browser } from "react-dom";
import { loadTheme, saveTheme } from "@/lib/theme";
import useMediaQuery, { DARK_DEVICE } from "./useMediaQuery";

// Switches between dark and light mode. The server can't know the mode, so this
// only runs in the browser and needs a <Suspense> around it.
export default function ThemeSwitch() {
  use(browser("The chosen mode is in localStorage."));

  // "dark", "light" or null, which means "follow the device". If the browser
  // blocks saving, the page itself still knows the choice.
  const [theme, setTheme] = useState(
    () => loadTheme() ?? document.documentElement.dataset.theme ?? null,
  );
  const deviceIsDark = useMediaQuery(DARK_DEVICE);
  const isDark = theme === null ? deviceIsDark : theme === "dark";

  // The colours in globals.css follow data-theme on <html>. The script in
  // layout.js sets it first, but React can remove it during development.
  useLayoutEffect(() => {
    if (theme !== null) document.documentElement.dataset.theme = theme;
  }, [theme]);

  function change() {
    const newTheme = isDark ? "light" : "dark";
    setTheme(newTheme);
    saveTheme(newTheme);
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      onClick={change}
      className="flex min-h-11 shrink-0 items-center gap-2 rounded-xl text-sm font-medium"
    >
      Dark mode
      <span
        aria-hidden="true"
        className={`flex h-6 w-11 items-center rounded-full border p-0.5 ${
          isDark ? "border-accent bg-accent" : "border-control bg-field"
        }`}
      >
        <span
          className={`size-4.5 rounded-full motion-safe:transition-transform ${
            isDark ? "translate-x-5 bg-white" : "bg-control"
          }`}
        />
      </span>
    </button>
  );
}
