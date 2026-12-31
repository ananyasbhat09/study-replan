import { VIEWS } from "@/lib/views";

// One small line drawing for each view.
const ICONS = {
  dashboard: "M4 11L12 4L20 11V20H4ZM10 20V14H14V20",
  check: "M12 21V14C12 9 5 11 5 4M12 14C12 9 19 11 19 4M2.5 6.5L5 4L7.5 6.5M16.5 6.5L19 4L21.5 6.5",
  plan: "M6 3H19V21H6ZM3.5 7H8M3.5 12H8M3.5 17H8M11 8H16M11 12H16",
  subjects: "M12 6C9 4 6 4 3 5V19C6 18 9 18 12 20C15 18 18 18 21 19V5C18 4 15 4 12 6ZM12 6V20",
};

function getColours(id, isOpen) {
  // The most noticeable one, also when it is not open.
  if (id === "check") {
    const ring = "ring-2 ring-accent-ink ring-offset-2 ring-offset-surface";
    return `bg-accent font-bold text-white hover:bg-accent-hover ${isOpen ? ring : ""}`;
  }
  return isOpen
    ? "bg-accent-soft font-bold text-accent-ink"
    : "font-medium hover:bg-accent-soft";
}

// The menu: at the top on a wide screen, and at the bottom on a small one.
// These links only change the part after "#", so the page is not loaded again.
export default function Menu({ view, isWide }) {
  return (
    <nav aria-label="Views" className={isWide ? "" : "bottom-menu"}>
      <ul
        className={
          isWide
            ? "card flex gap-2 p-1.5"
            : "mx-auto grid max-w-xl grid-cols-[1fr_1.35fr_1fr_1fr] gap-1"
        }
      >
        {VIEWS.map(({ id, label }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={view === id ? "page" : undefined}
              className={`flex h-full items-center justify-center rounded-xl text-center ${
                isWide
                  ? "min-h-11 gap-2 px-4"
                  : "min-h-14 flex-col gap-0.5 px-0.5 py-1 text-xs leading-tight"
              } ${getColours(id, view === id)}`}
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="size-5 shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={ICONS[id]} />
              </svg>
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
