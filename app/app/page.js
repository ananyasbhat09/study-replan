import { Suspense } from "react";
import StudyApp from "@/components/StudyApp";

export const metadata = {
  title: "My plan | CanITake",
};

export default function AppPage() {
  // The server shows the "Loading" message. The browser then loads the saved
  // plan and shows the app instead.
  return (
    <Suspense
      fallback={
        <p className="mx-auto w-full max-w-xl px-4 py-8 lg:max-w-6xl">
          Loading your plan…
        </p>
      }
    >
      <StudyApp />
    </Suspense>
  );
}
