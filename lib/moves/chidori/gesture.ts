import type { Hand } from "../../hands";
import { createChargeGesture, pickHand } from "../shared/charge.ts";
import { createPushDetector } from "../shared/detect.ts";

export const CONFIG = {
  // --- Pose: one hand pointing down with the fingers spread ---
  /** How much the hand must point down. 1 = straight down, 0 = sideways. Lower = easier. */
  pointDown: 0.45,
  /** How straight every finger must be. A flat hand is about 1.35. Lower = easier. */
  openPalm: 1.1,
  /** Index tip to pinky tip, in palm sizes. A relaxed open hand is about 1.2. Lower = easier. */
  spread: 0.7,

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

  // --- Thrust at the camera ---
  /** How much the palm must grow within pushWindowMs. 1.2 = 20% bigger. Lower = easier. */
  pushGrowth: 1.2,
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
    const hand = pickHand(hands, handId, (h) =>
      // A thrust turns the fingers towards the camera, so once charging only lifting the hand ends it.
      held
        ? h.up < 0.3
        : h.up <= -CONFIG.pointDown && h.openness >= CONFIG.openPalm && h.spread >= CONFIG.spread,
    );
    if (!hand) return undefined;
    handId = hand.id;
    // Between the palm and the middle fingertip, so the lightning wraps the whole hand.
    const tip = hand.points[12];
    return { at: { x: (hand.palm.x + tip.x) / 2, y: (hand.palm.y + tip.y) / 2 }, size: hand.size };
  }

  return createChargeGesture(CONFIG, findAim, createPushDetector(CONFIG));
}
