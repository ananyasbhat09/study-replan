"use client";

import { useSyncExternalStore } from "react";
import { hasSavedData } from "@/lib/storage";
import useFreshPage from "./useFreshPage";

// The saved data can't change while this page is open.
const subscribe = () => () => {};

// These are normal links, not Next.js <Link>s. A <Link> keeps the old page alive
// in the background, and its old data could then replace newer saved data.
export default function StartButtons() {
  useFreshPage();
  // The server can't see localStorage, so it shows the page for new visitors.
  const isSaved = useSyncExternalStore(subscribe, hasSavedData, () => false);

  return (
    <div className="flex flex-col justify-center gap-3 sm:flex-row">
      <a href="/app" className="button button-main sm:min-w-52">
        {isSaved ? "Continue my plan" : "Start planning"}
      </a>
      {!isSaved && (
        <a href="/app?example" className="button button-plain sm:min-w-52">
          See an example
        </a>
      )}
    </div>
  );
}
