import type { NormalizedLandmark } from "@mediapipe/tasks-vision";

/**
 * Screen space, as the user sees it (already mirrored). Both axes use the video height as
 * the unit, so distances are true: x is 0 in the middle and grows to the right, y goes from
 * 0 (top) to 1 (bottom).
 */
export interface Point {
  x: number;
  y: number;
}

export interface Hand {
  /** Stays the same while we follow this hand, including through short dropouts. */
  id: number;
  points: Point[];
  palm: Point;
  /** Highest point of the hand on screen. */
  top: number;
  /** Palm size. Divide distances by this so they work near and far from the camera. */
  size: number;
  /** How stretched the least stretched finger is: about 1.3+ for an open palm, under 1 for a fist. */
  openness: number;
  /** The same stretch for each finger, index to pinky. */
  fingers: number[];
  /** Where the hand points: 1 = straight up, 0 = sideways or at the camera, -1 = straight down. */
  up: number;
  /** Index tip to pinky tip, in palm sizes. */
  spread: number;
  /** Thumb tip to the base of the index finger, in palm sizes. Small when the thumb is tucked in. */
  thumbOut: number;
}

// How long and how far (in palm sizes) a hand may jump and still count as the same hand.
const REMEMBER_MS = 400;
const MAX_JUMP = 3;

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Moves a towards b, covering about 63% of the gap every `ms`, at any frame rate. */
export const ease = (a: number, b: number, dt: number, ms: number) => a + (b - a) * (1 - Math.exp(-dt / ms));

function measure(landmarks: NormalizedLandmark[], aspect: number): Omit<Hand, "id"> {
  const points = landmarks.map(({ x, y }) => ({ x: (0.5 - x) * aspect, y }));
  const wrist = points[0];
  const average = (axis: "x" | "y") => (wrist[axis] + points[5][axis] + points[17][axis]) / 3;
  // Length or width, whichever is less foreshortened when the hand tilts.
  const size = Math.max(distance(wrist, points[9]), distance(points[5], points[17]) * 1.2, 0.01);
  // Fingertip against middle joint, for index to pinky.
  const fingers = [8, 12, 16, 20].map(
    (tip) => distance(wrist, points[tip]) / (distance(wrist, points[tip - 2]) || 1),
  );
  return {
    points,
    palm: { x: average("x"), y: average("y") },
    top: Math.min(...points.map((p) => p.y)),
    size,
    openness: Math.min(...fingers),
    fingers,
    up: (wrist.y - points[9].y) / size,
    spread: distance(points[8], points[20]) / size,
    thumbOut: distance(points[4], points[5]) / size,
  };
}

/** Turns raw landmarks into hands with stable ids. MediaPipe can list the hands in any order. */
export function createHandFollower() {
  let known: { hand: Hand; seenAt: number }[] = [];
  let nextId = 1;

  return (landmarks: NormalizedLandmark[][], aspect: number, now: number): Hand[] => {
    known = known.filter((k) => now - k.seenAt <= REMEMBER_MS);
    const found = landmarks.map((l) => measure(l, aspect));

    // Closest pairs first, so two hands near each other don't swap.
    const pairs = found
      .flatMap((hand, i) => known.map(({ hand: old }) => ({ i, old, gap: distance(hand.palm, old.palm) / old.size })))
      .filter((pair) => pair.gap <= MAX_JUMP)
      .sort((a, b) => a.gap - b.gap);
    const ids = new Map<number, number>();
    const taken = new Set<number>();
    for (const { i, old } of pairs) {
      if (ids.has(i) || taken.has(old.id)) continue;
      ids.set(i, old.id);
      taken.add(old.id);
    }

    const hands = found.map((hand, i) => ({ ...hand, id: ids.get(i) ?? nextId++ }));
    known = [
      ...known.filter((k) => !taken.has(k.hand.id)),
      ...hands.map((hand) => ({ hand, seenAt: now })),
    ];
    return hands;
  };
}
