import type { Hand } from "../../hands";

/** Lost-hand grace: true once something has been out of sight for longer than graceMs. */
export const isGone = (seenAt: number, now: number, graceMs: number) => now - seenAt > graceMs;

export interface Detector {
  reset(): void;
  /** Call for every tracking result. True when the fast movement has been seen. */
  detect(hands: Hand[], now: number): boolean;
}

/**
 * Spots a value that jumps within a short window. Compares with everything in the window, not
 * only the previous result, so two or three samples of a fast movement are enough.
 */
function createJumpDetector(
  windowMs: number,
  /** Results in a row that must show the jump. */
  results: number,
  /** Hands moving fast often blur and vanish. If true, a hand that vanishes right after a jump counts too. */
  lostCounts: boolean,
  value: (hand: Hand) => number,
  jumped: (before: number, after: number) => boolean,
): Detector {
  const history = new Map<number, { t: number; value: number }[]>();
  let streak = 0;
  let jumpedIds: number[] = [];

  return {
    reset() {
      history.clear();
      streak = 0;
      jumpedIds = [];
    },
    detect(hands, now) {
      const lost = lostCounts && jumpedIds.some((id) => !hands.some((hand) => hand.id === id));
      jumpedIds = [];
      for (const hand of hands) {
        const current = value(hand);
        const recent = (history.get(hand.id) ?? []).filter((s) => now - s.t <= windowMs);
        history.set(hand.id, [...recent, { t: now, value: current }]);
        if (recent.some((s) => jumped(s.value, current))) jumpedIds.push(hand.id);
      }
      streak = jumpedIds.length > 0 ? streak + 1 : 0;
      return lost || streak >= results;
    },
  };
}

export interface PushConfig {
  pushGrowth: number;
  pushWindowMs: number;
  pushResults: number;
  pushLostCounts?: boolean;
}

/** Push at the camera: the palm grows quickly. */
export const createPushDetector = (config: PushConfig) =>
  createJumpDetector(
    config.pushWindowMs,
    config.pushResults,
    config.pushLostCounts ?? false,
    (hand) => hand.size,
    (before, after) => after >= before * config.pushGrowth,
  );

export interface FlickConfig {
  flickRise: number;
  flickWindowMs: number;
  flickResults: number;
}

/** Flick: the index fingertip rises quickly compared with the wrist. */
export const createFlickDetector = (config: FlickConfig) =>
  createJumpDetector(
    config.flickWindowMs,
    config.flickResults,
    false,
    (hand) => (hand.points[0].y - hand.points[8].y) / hand.size,
    (before, after) => after - before >= config.flickRise,
  );
