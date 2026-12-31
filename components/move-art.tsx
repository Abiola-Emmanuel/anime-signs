import type { ReactNode } from "react";
import type { MoveId } from "@/lib/moves/catalogue";

const line = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const ICONS: Record<MoveId, ReactNode> = {
  // Two circles becoming one.
  "hollow-purple": (
    <>
      <circle cx="8.5" cy="12" r="6" />
      <circle cx="15.5" cy="12" r="6" />
    </>
  ),
  // A ball with a widening beam.
  kamehameha: (
    <>
      <circle cx="6.5" cy="12" r="3.5" />
      <path d="M10.5 10 21 5M10.5 14 21 19M13 12h8" />
    </>
  ),
  // A swirl in a ball.
  rasengan: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 12c0-3 4.5-3 4.5.5S11 17.5 8.5 14 9 6.5 13 6.5" />
    </>
  ),
  // Crossing sparks.
  chidori: <path d="M13 2 7 11h5l-3 11 9-13h-5.5L17 2M3 6l2.5 3L3 12M21 14l-2 3 2 3" />,
  // A shot with a trail.
  "spirit-gun": (
    <>
      <circle cx="17.5" cy="12" r="3.5" />
      <path d="M2 12h9M5 7.5h7M5 16.5h7" />
    </>
  ),
};

export function MoveIcon({ id, className }: { id: MoveId; className: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden {...line}>
      {ICONS[id]}
    </svg>
  );
}

/** Outline of an open hand pointing up, about 34 wide and 46 tall, thumb on the right. */
const openHand =
  "M12 50V41C8 36 7 30 6.5 25L3 15c-1-3 3-4.5 4.2-1.5L11 23 9.5 8c-.3-3 4-3.5 4.3-.5L16 21.5 17 5c.2-3 4.4-3 4.4 0L21 21.5 24 8c.7-3 4.8-2 4.2 1L26 25c-.3 3 .5 4 2.5 2.5l5-4.5c2.5-2 5 .8 3 3L29 36c-2 2.5-3 5-3 8v6";

const POSES: Record<MoveId, ReactNode> = {
  // Two open palms, moving together.
  "hollow-purple": (
    <>
      <path d={openHand} transform="translate(1 10) scale(.8)" />
      <path d={openHand} transform="translate(63 10) scale(-.8 .8)" />
      <path d="M22 58h7l-2.5-2.5M29 58l-2.5 2.5M42 58h-7l2.5-2.5M35 58l2.5 2.5" />
    </>
  ),
  // Two hands curved around a ball.
  kamehameha: (
    <>
      <circle cx="32" cy="28" r="7" strokeDasharray="2.5 4" />
      <path d="M4 52 13 42C8 34 11 21 20 14M13 42c4 3 9 4 13 3M17 34c-2-6 1-11 6-14" />
      <path d="M60 52 51 42c5-8 2-21-7-28M51 42c-4 3-9 4-13 3M47 34c2-6-1-11-6-14" />
    </>
  ),
  // A cupped hand with a ball above it.
  rasengan: (
    <>
      <circle cx="32" cy="13" r="8" strokeDasharray="2.5 4" />
      <path d="M25 60V50C17 46 13 38 15 30c.5-3 4-3 4.5 0 .5 4 2 6 4 7M23.5 37c-1-4-1-7 0-9 1-2.5 4-2 4 .5V36M27.5 34v-5c.5-2.5 4-2.5 4.5 0v6M32 34v-4c.5-2.5 4-2.5 4.5 0l-.5 8M36 40c4-1 6-4 8-7 2-2.5 5-.5 4 2.5-2 6-6 11-10 14.5v10" />
    </>
  ),
  // An open hand pointing down with sparks.
  chidori: (
    <>
      <path d={openHand} transform="translate(12 58) scale(1 -1)" />
      <path d="m6 24 4 5-5 3 4 6M58 24l-4 5 5 3-4 6" />
    </>
  ),
  // A hand with the index finger out and the thumb up.
  "spirit-gun": (
    <>
      <path d="M8 48V32c0-3 2-5 5-5h5l3-11c1-3 5-2 5 1l-1 10h24c4 0 4 6 0 6H31M31 33h2c4 0 4 5 0 5h-3M30 38h1c4 0 4 5 0 5h-3M28 43c4 0 3 5 0 5H8" />
      <path d="M57 26V12M57 12l-3.5 4M57 12l3.5 4" />
    </>
  ),
};

export function MovePose({ id }: { id: MoveId }) {
  return (
    <svg viewBox="0 0 64 64" className="size-16 shrink-0" aria-hidden {...line}>
      {POSES[id]}
    </svg>
  );
}
