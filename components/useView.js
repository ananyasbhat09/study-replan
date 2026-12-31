"use client";

import { useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { getTargetId, getViewId, VIEWS } from "@/lib/views";

// A little longer than the longest opening in app/globals.css.
const OPENING_MS = 490;
// How long the thing that a "Manage" link points to stays highlighted.
const HIGHLIGHT_MS = 2000;

function subscribe(onChange) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

// Goes to one thing in the open view and highlights it for a moment. Returns a
// function that ends the highlight.
function goToTarget(target) {
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: "center" });
  target.dataset.highlight = "";
  const stop = () => delete target.dataset.highlight;
  const timer = setTimeout(stop, HIGHLIGHT_MS);
  return () => {
    clearTimeout(timer);
    stop();
  };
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
    let endHighlight;
    if (lastView.current !== null && lastView.current !== view) {
      window.scrollTo(0, 0);
      // It may be deleted by now, for example after pressing Forward.
      const targetId = getTargetId(window.location.hash);
      const target = targetId && document.getElementById(targetId);
      if (target) endHighlight = goToTarget(target);
      else document.getElementById(headingId)?.focus();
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
      endHighlight?.();
    };
  }, [view]);

  return view;
}
