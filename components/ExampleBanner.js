// Shown above every view while the example is open. The button is a normal link
// that loads the app again without the example. The example was never saved, so
// there is nothing to delete, and a saved plan is safe.
export default function ExampleBanner() {
  return (
    <aside
      aria-label="Example"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent bg-accent-soft px-4 py-3"
    >
      <p className="font-medium">This is an example, not your plan.</p>
      <div className="flex flex-wrap items-center gap-x-4">
        <a href="/app#subjects" className="button button-plain button-small">
          Start my own plan
        </a>
        {/* A normal link, for the reason in StartButtons.js. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="link flex min-h-11 items-center text-sm text-soft">
          Back to home
        </a>
      </div>
    </aside>
  );
}
