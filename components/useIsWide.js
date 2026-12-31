"use client";

import { useSyncExternalStore } from "react";

// The same width as Tailwind's "lg:", where the page gets two columns.
const WIDE_SCREEN = "(min-width: 64rem)";

function subscribe(onChange) {
  const screen = window.matchMedia(WIDE_SCREEN);
  screen.addEventListener("change", onChange);
  return () => screen.removeEventListener("change", onChange);
}

// Says if the screen is wide, and updates when the window changes size.
export default function useIsWide() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(WIDE_SCREEN).matches,
    () => false, // The server has no screen.
  );
}
