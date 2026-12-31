// The big pale flower behind the title of the welcome page. The bud opens once
// when the page loads. The movement is in app/globals.css.
export default function TitleFlower() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="title-flower pointer-events-none absolute top-1/2 left-1/2 size-56 -translate-x-1/2 -translate-y-1/2 sm:size-72"
    >
      <path
        className="title-bud"
        d="M12 4C17 8 17 15 12 20C7 15 7 8 12 4Z"
        fill="var(--subject)"
      />
      <g className="title-petals">
        {[0, 1, 2, 3, 4, 5].map((petal) => (
          <ellipse
            key={petal}
            cx="12"
            cy="6"
            rx="3.6"
            ry="5"
            transform={`rotate(${petal * 60} 12 12)`}
            fill="var(--subject)"
          />
        ))}
        <circle cx="12" cy="12" r="3" fill="var(--heart)" />
      </g>
    </svg>
  );
}
