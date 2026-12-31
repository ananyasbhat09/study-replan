"use client";

import { useRef, useState } from "react";

// Where each petal lies, in percent of the area.
const PETALS = [
  { left: 6, top: 14 },
  { left: 24, top: 66 },
  { left: 41, top: 32 },
  { left: 58, top: 86 },
  { left: 74, top: 48 },
  { left: 90, top: 10 },
];

// The same time as the transition of .petals in app/globals.css.
const DRIFT_MS = 3000;

// The petal's place after some drifts. It is always near where it started.
function getTransform(index, drifts) {
  const x = (2.5 * Math.sin(drifts * 1.7 + index * 2)).toFixed(2);
  const y = (2 * Math.cos(drifts * 1.3 + index)).toFixed(2);
  return `translate(${x}rem, ${y}rem) rotate(${25 + drifts * 80}deg)`;
}

// An area with petals behind its content. They lie still until the mouse moves
// or a finger touches the area. Then they drift once and settle again.
export default function PetalArea({ className, children }) {
  const [drifts, setDrifts] = useState(0);
  const lastDrift = useRef(-DRIFT_MS);

  function drift(event) {
    // Scrolling also sends "moves", but then the mouse itself stays still.
    const isMoving =
      event.type === "pointerdown" || event.movementX || event.movementY;
    const isDrifting = event.timeStamp - lastDrift.current < DRIFT_MS;
    if (!isMoving || isDrifting) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    lastDrift.current = event.timeStamp;
    setDrifts(drifts + 1);
  }

  return (
    <div
      onPointerMove={drift}
      onPointerDown={drift}
      className={`relative ${className}`}
    >
      <div aria-hidden="true" className="petals">
        {PETALS.map(({ left, top }, index) => (
          <span
            key={left}
            style={{
              left: `${left}%`,
              top: `${top}%`,
              transform: getTransform(index, drifts),
            }}
          />
        ))}
      </div>
      {/* "relative" keeps the content in front of the petals. */}
      <div className="relative">{children}</div>
    </div>
  );
}
