"use client";

import { useSyncExternalStore } from "react";

// The same width as Tailwind's "lg:", where the page gets two columns.
export const WIDE_SCREEN = "(min-width: 64rem)";
export const DARK_DEVICE = "(prefers-color-scheme: dark)";

// Says if something is true about the screen, and updates when it changes.
export default function useMediaQuery(query) {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false, // The server has no screen.
  );
}
