import { Suspense } from "react";
import { Plant, Star } from "@/components/Garden";
import PetalArea from "@/components/PetalArea";
import StartButtons from "@/components/StartButtons";
import ThemeSwitch from "@/components/ThemeSwitch";
import TitleFlower from "@/components/TitleFlower";
import WeekDemo from "@/components/WeekDemo";

const STEPS = [
  {
    icon: <Star className="size-9" />,
    title: "Add your exams",
    text: "Say what you study, when each exam is, and how many hours you are free.",
  },
  {
    icon: <Plant plant="bud" className="size-9" />,
    title: "Check before you say yes",
    text: "Enter a hackathon, internship or contest and see what it does to your study time.",
  },
  {
    icon: <Plant plant="flower" className="size-9" />,
    title: "Follow your plan",
    text: "Study a little each day. If you miss a day, the plan is made again for you.",
  },
];

// The welcome page. The app itself is in app/app/page.js.
export default function WelcomePage() {
  return (
    <PetalArea className="welcome flex-1">
      <main className="mx-auto w-full max-w-3xl space-y-16 px-4 py-6 sm:py-8">
        <div>
          {/* The empty space stops the page from jumping when it appears. */}
          <div className="flex h-11 justify-end">
            <Suspense>
              <ThemeSwitch />
            </Suspense>
          </div>

          <div className="text-center">
            <div className="relative py-20 sm:py-24">
              <TitleFlower />
              <h1 className="relative text-5xl font-bold tracking-tight sm:text-7xl">
                CanITake
              </h1>
            </div>
            <p className="relative text-2xl font-bold sm:text-3xl">
              Know before you say yes.
            </p>
            <p className="mx-auto mt-3 mb-8 max-w-xl text-lg text-soft">
              A hackathon or internship often comes just before your exams, and
              it is hard to tell if you still have enough time to study.
            </p>
            <StartButtons />
          </div>
        </div>

        <section>
          <h2 className="section-title">Try it: move the hackathon</h2>
          <p className="mb-4 text-soft">
            Drag the exam or the hackathon to another day, or use the buttons.
            The answer changes with it.
          </p>
          <WeekDemo />
        </section>

        <section>
          <h2 className="section-title">How it works</h2>
          <ol className="grid gap-4 sm:grid-cols-3">
            {STEPS.map(({ icon, title, text }, index) => (
              <li key={title} className="card">
                {icon}
                <h3 className="mt-3 font-bold">
                  {index + 1}. {title}
                </h3>
                <p className="mt-1 text-soft">{text}</p>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-center text-sm text-soft">
            No account needed. Your plan is saved only in your browser.
          </p>
        </section>
      </main>
    </PetalArea>
  );
}
