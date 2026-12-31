import type { Hand, Point } from "../../hands";
import { createChargeGesture, pickHand, type Aim } from "../shared/charge.ts";
import { createFlickDetector } from "../shared/detect.ts";

/** Finger stretch: curled in is about 0.6, straight about 1.35. */
export const CONFIG = {
  // --- Pose: index finger out, thumb up, other fingers curled ---
  /** How straight the index finger must be. Lower = easier. */
  indexStraight: 1.15,
  /** The other three fingers must average below this. Higher = easier. */
  othersCurled: 1.05,
  /** Thumb tip to the base of the index finger, in palm sizes. Lower = easier. */
  thumbOut: 0.45,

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
  blastMs: 900,
  cooldownMs: 1000,

  // --- Flick the finger up ---
  /** How far the fingertip must rise within flickWindowMs, in palm sizes. Lower = easier. */
  flickRise: 0.5,
  flickWindowMs: 400,
  /** Tracking results in a row that must show it. A flick can be over in one, so keep this at 1. */
  flickResults: 1,
};

/** The aim is the fingertip, plus the direction the finger points. */
export interface FingerAim extends Aim {
  direction: Point;
}

export function createGesture() {
  let handId: number | undefined;
  let direction: Point = { x: 1, y: 0 };

  function findAim(hands: Hand[], held: boolean): FingerAim | undefined {
    const hand = pickHand(hands, handId, (h) => {
      // A flick blurs the fingers, so once charging only the index finger matters.
      if (held) return h.fingers[0] > 1;
      const others = (h.fingers[1] + h.fingers[2] + h.fingers[3]) / 3;
      return h.fingers[0] >= CONFIG.indexStraight && others <= CONFIG.othersCurled && h.thumbOut >= CONFIG.thumbOut;
    });
    if (!hand) return undefined;
    handId = hand.id;

    const base = hand.points[5];
    const tip = hand.points[8];
    const length = Math.hypot(tip.x - base.x, tip.y - base.y) || 1;
    // Follow slowly while charging: the shot should go where you aimed, not where the flick ends.
    const pull = held ? 0.15 : 1;
    direction = {
      x: direction.x + ((tip.x - base.x) / length - direction.x) * pull,
      y: direction.y + ((tip.y - base.y) / length - direction.y) * pull,
    };
    return { at: tip, size: hand.size, direction };
  }

  return createChargeGesture(CONFIG, findAim, createFlickDetector(CONFIG));
}
