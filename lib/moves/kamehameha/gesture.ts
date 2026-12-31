import type { Hand, Point } from "../../hands";
import { createChargeGesture } from "../shared/charge.ts";
import { createPushDetector } from "../shared/detect.ts";

/** Distances are in palm sizes, so they work near and far. */
export const CONFIG = {
  // --- Pose: two hands close together ---
  /** Start when the palms are closer than this. Higher = easier. */
  closeDistance: 2.2,
  /** While charging the palms may drift this far apart. Keep it above closeDistance. */
  keepDistance: 3.2,

  // --- Holding and charging (milliseconds) ---
  /** How long the pose must be held to start. */
  holdMs: 400,
  /** While starting, the pose may drop out this long without starting over. */
  holdGapMs: 150,
  /** While charging, the pose may be gone this long before the charge is lost. */
  graceMs: 400,
  /** A release is ignored this early, so getting into the pose can't fire by accident. */
  minChargeMs: 300,
  /** Time to full charge. */
  chargeMs: 1500,
  /** Fires by itself after this long at full charge. */
  autoFireMs: 3000,
  blastMs: 1300,
  cooldownMs: 1000,

  // --- Push at the camera ---
  /** How much the palm must grow within pushWindowMs. 1.25 = 25% bigger. Lower = easier. */
  pushGrowth: 1.25,
  /** Tracking spreads a fast push over about half a second. Longer = easier, but slower moves count too. */
  pushWindowMs: 500,
  /** Tracking results in a row that must show it. Guards against one bad frame. */
  pushResults: 2,
  /** Also fire when the hand vanishes right after growing. Fast hands often blur away. */
  pushLostCounts: true,
};

export function createGesture() {
  /** Last time both hands were seen close together. */
  let closeAt = -Infinity;
  /** The middle of the hands as seen from each hand, for when the other one gets lost. */
  let offsets = new Map<number, Point>();
  let last = { at: { x: 0, y: 0.5 }, size: 0.15 };

  function findAim(hands: Hand[], held: boolean, now: number) {
    if (hands.length >= 2) {
      const [a, b] = hands;
      const size = (a.size + b.size) / 2;
      const gap = Math.hypot(a.palm.x - b.palm.x, a.palm.y - b.palm.y) / size;
      if (gap > (held ? CONFIG.keepDistance : CONFIG.closeDistance)) {
        closeAt = -Infinity;
        return undefined;
      }
      closeAt = now;
      const at = { x: (a.palm.x + b.palm.x) / 2, y: (a.palm.y + b.palm.y) / 2 };
      offsets = new Map([a, b].map((h) => [h.id, { x: at.x - h.palm.x, y: at.y - h.palm.y }]));
      return (last = { at, size });
    }

    // MediaPipe often drops one of two close hands. While charging that is fine for as long as
    // the other is there; before that, only for a moment.
    const [hand] = hands;
    const maxAge = held ? Infinity : CONFIG.holdMs;
    if (!hand || closeAt === -Infinity || now - closeAt > maxAge) return undefined;
    const offset = offsets.get(hand.id);
    if (offset) last = { at: { x: hand.palm.x + offset.x, y: hand.palm.y + offset.y }, size: hand.size };
    return last;
  }

  return createChargeGesture(CONFIG, findAim, createPushDetector(CONFIG));
}
