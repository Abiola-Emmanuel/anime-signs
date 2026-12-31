import type { Hand } from "../../hands";
import { createChargeGesture, pickHand } from "../shared/charge.ts";
import { createPushDetector } from "../shared/detect.ts";

/** Finger stretch: a fist is about 0.65, a flat hand about 1.35. */
export const CONFIG = {
  // --- Pose: one cupped hand, fingers half curled and pointing up ---
  /** Every finger must be stretched more than this, so a fist doesn't count. Lower = easier. */
  cupMin: 0.75,
  /** The fingers must average less than this, so a flat hand doesn't count. Higher = easier. */
  cupMax: 1.25,
  /** How much the hand must point up. 1 = straight up, 0 = sideways. Lower = easier. */
  pointUp: 0.4,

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
  chargeMs: 1300,
  /** Fires by itself after this long at full charge. */
  autoFireMs: 3000,
  blastMs: 1100,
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
  let handId: number | undefined;

  function findAim(hands: Hand[], held: boolean) {
    const hand = pickHand(hands, handId, (h) => {
      // Pushing opens the hand, so once charging only a fist or a dropped hand ends it.
      if (held) return h.openness > 0.7 && h.up > 0;
      const stretch = h.fingers.reduce((sum, finger) => sum + finger, 0) / h.fingers.length;
      return h.openness >= CONFIG.cupMin && stretch <= CONFIG.cupMax && h.up >= CONFIG.pointUp;
    });
    if (!hand) return undefined;
    handId = hand.id;
    // Wide screens crop the top of the picture, so keep the sphere in view.
    return { at: { x: hand.palm.x, y: Math.max(hand.top - hand.size * 0.45, 0.22) }, size: hand.size };
  }

  return createChargeGesture(CONFIG, findAim, createPushDetector(CONFIG));
}
