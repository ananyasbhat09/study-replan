"use client";

import { useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { getViewId, VIEWS } from "@/lib/views";

// A little longer than the longest opening in app/globals.css.
const OPENING_MS = 490;

function subscribe(onChange) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

// Knows which view is open. The address (#plan) decides it, so the Back and
// Forward buttons, a refresh and normal links all work by themselves.
export default function useView(firstView) {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  const view = getViewId(hash, firstView);
  const lastView = useRef(null);

  // Write the first view in the address, so a refresh opens the same one.
  useLayoutEffect(() => {
    if (getViewId(window.location.hash, null) === null) {
      window.history.replaceState(null, "", `#${firstView}`);
    }
  }, [firstView]);

  // Runs each time a view opens.
  useLayoutEffect(() => {
    const { label, headingId } = VIEWS.find(({ id }) => id === view);
    document.title = `${label} | CanITake`;

    // Not when the page has just loaded. Then the focus stays at the top.
    if (lastView.current !== null && lastView.current !== view) {
      window.scrollTo(0, 0);
      document.getElementById(headingId)?.focus();
    }
    lastView.current = view;

    // data-opening plays the opening. Without it, everything is calm.
    const element = document.getElementById(`view-${view}`);
    element.dataset.opening = "";
    const stop = () => delete element.dataset.opening;
    const timer = setTimeout(stop, OPENING_MS);
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [view]);

  return view;
}
