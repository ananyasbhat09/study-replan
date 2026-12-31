"use client";

import { useEffect } from "react";

// With the Back button, the browser can show a page exactly as it was left,
// with old data. This loads it again, so it always shows what is saved now.
export default function useFreshPage() {
  useEffect(() => {
    const reload = (event) => {
      if (event.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", reload);
    return () => window.removeEventListener("pageshow", reload);
  }, []);
}
