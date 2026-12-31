// The drawings of the study garden. They are only decoration: the same thing is
// always said in words too, so screen readers skip them.
// The class subject-… sets the colour --subject (see app/globals.css).

function Drawing({ className = "size-5", children, ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      {...props}
    >
      {children}
    </svg>
  );
}

// Work that is planned.
function Bud({ subjects, ...props }) {
  return (
    <Drawing {...props}>
      <path
        d="M12 23V13M12 20C8 20 6 18 5 15C9 15 11 16.5 12 20M12 18C15 18 18 16.5 19 13.5C15 13.5 13 15 12 18"
        fill="var(--stem)"
        stroke="var(--stem)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M12 1.5C16.5 5 16.5 10 12 13.5C7.5 10 7.5 5 12 1.5Z"
        className={`subject-${subjects[0]?.colour ?? "none"}`}
        fill="var(--subject)"
      />
    </Drawing>
  );
}

// A completed day. The petals take turns with the colours of its subjects.
function Flower({ subjects, isBlooming, onBloomed, ...props }) {
  const colours = subjects.map((subject) => subject.colour);
  return (
    <Drawing {...props} onAnimationEnd={onBloomed}>
      <g className={isBlooming ? "bloom" : undefined}>
        {[0, 1, 2, 3, 4, 5].map((petal) => (
          <ellipse
            key={petal}
            cx="12"
            cy="6"
            rx="3.6"
            ry="5"
            transform={`rotate(${petal * 60} 12 12)`}
            className={`subject-${colours[petal % colours.length] ?? "none"}`}
            fill="var(--subject)"
            stroke="var(--surface)"
            strokeWidth="0.7"
          />
        ))}
        <circle cx="12" cy="12" r="3.4" fill="var(--gold)" />
      </g>
    </Drawing>
  );
}

// A missed day. The leaf lies down to rest.
function Leaf(props) {
  return (
    <Drawing {...props}>
      <path
        d="M2.5 16C6 8.5 14 7 21 12.5C16 19.5 8 21 2.5 16Z"
        fill="var(--leaf)"
      />
      <path
        d="M1 18.5C7 15.5 12 13.5 17.5 13"
        fill="none"
        stroke="var(--surface)"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </Drawing>
  );
}

// An exam.
export function Star(props) {
  return (
    <Drawing {...props}>
      <path
        d="M12 2L15.1 8.5L22 9.4L17 14.3L18.2 21.3L12 17.9L5.8 21.3L7 14.3L2 9.4L8.9 8.5Z"
        fill="var(--gold)"
        stroke="var(--gold-line)"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </Drawing>
  );
}

// Draws the plant from getPlant in lib/garden.js, or nothing.
export function Plant({
  plant,
  subjects = [],
  isBlooming = false,
  onBloomed,
  className,
}) {
  if (plant === "leaf") return <Leaf className={className} />;
  if (plant === "bud") return <Bud subjects={subjects} className={className} />;
  if (plant === "flower") {
    return (
      <Flower
        subjects={subjects}
        isBlooming={isBlooming}
        onBloomed={onBloomed}
        className={className}
      />
    );
  }
  return null;
}

// Where each petal starts, in percent, and how long it takes to drift down.
const PETALS = [
  { left: 6, top: 12, seconds: 38 },
  { left: 24, top: 64, seconds: 46 },
  { left: 41, top: 30, seconds: 42 },
  { left: 58, top: 84, seconds: 50 },
  { left: 74, top: 46, seconds: 40 },
  { left: 90, top: 8, seconds: 48 },
];

// The petals behind the calendar. They never catch a click.
export function DriftingPetals() {
  return (
    <div aria-hidden="true" className="petals">
      {PETALS.map(({ left, top, seconds }) => (
        <span
          key={left}
          style={{
            left: `${left}%`,
            top: `${top}%`,
            "--top": top,
            "--seconds": `${seconds}s`,
          }}
        />
      ))}
    </div>
  );
}
