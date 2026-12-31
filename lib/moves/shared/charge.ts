import type { Hand, Point } from "../../hands";
import type { Move, Scene } from "../move";
import { isGone, type Detector } from "./detect.ts";

/** Timing every "hold a pose, charge, release" move needs. All in milliseconds. */
export interface ChargeConfig {
  holdMs: number;
  holdGapMs: number;
  graceMs: number;
  minChargeMs: number;
  chargeMs: number;
  autoFireMs: number;
  blastMs: number;
  cooldownMs: number;
}

export type ChargeState = "idle" | "forming" | "charging" | "ready" | "blast" | "cooldown";

/** Where the effect sits and how big it is. Moves can add more, like a direction. */
export interface Aim {
  at: Point;
  size: number;
}

export interface ChargeGesture<A extends Aim = Aim> {
  state: ChargeState;
  /** When the current state started. */
  since: number;
  /** Last place the pose was seen. Stays put during the blast. */
  aim?: A;
}

/**
 * idle -> forming (pose seen) -> charging (held long enough) -> ready (full) -> blast -> cooldown.
 * Plain data in, plain data out, so it can be tested without a camera.
 *
 * findAim returns where the effect goes, or undefined when the pose isn't there. `held` is true
 * once charging: moves should be less strict then, so a wobble doesn't lose the charge.
 */
export function createChargeGesture<A extends Aim>(
  config: ChargeConfig,
  findAim: (hands: Hand[], held: boolean, now: number) => A | undefined,
  release: Detector,
) {
  const gesture: ChargeGesture<A> = { state: "idle", since: 0 };
  let seenAt = 0;

  function go(state: ChargeState, now: number) {
    gesture.state = state;
    gesture.since = now;
  }

  /** Feed every tracking result, also empty ones. */
  function update(hands: Hand[], now: number) {
    const { state } = gesture;
    const elapsed = now - gesture.since;

    if (state === "blast") {
      if (elapsed >= config.blastMs) go("cooldown", now);
      return;
    }
    if (state === "cooldown") {
      if (elapsed >= config.cooldownMs) go("idle", now);
      return;
    }

    const held = state === "charging" || state === "ready";
    const aim = findAim(hands, held, now);
    if (aim) {
      gesture.aim = aim;
      seenAt = now;
    }

    if (!held) {
      if (state === "idle" && aim) go("forming", now);
      else if (state === "forming" && aim && elapsed >= config.holdMs) {
        release.reset();
        go("charging", now);
      } else if (state === "forming" && !aim && isGone(seenAt, now, config.holdGapMs)) go("idle", now);
      return;
    }

    // Always feed the detector, so it knows what came just before the movement.
    const released = release.detect(hands, now);
    if (released && (state === "ready" || elapsed >= config.minChargeMs)) go("blast", now);
    else if (state === "ready" && elapsed >= config.autoFireMs) go("blast", now);
    else if (!aim && isGone(seenAt, now, config.graceMs)) go("idle", now);
    else if (state === "charging" && elapsed >= config.chargeMs) go("ready", now);
  }

  return { gesture: gesture as Readonly<ChargeGesture<A>>, update };
}

/** Which instruction step is current: pose, hold, release. 3 = all done. */
const STEPS: Record<ChargeState, number> = { idle: 0, forming: 0, charging: 1, ready: 2, blast: 3, cooldown: 3 };

/** Joins a charge gesture and its effect into a move. */
export function createChargeMove<A extends Aim>(
  { gesture, update }: ReturnType<typeof createChargeGesture<A>>,
  drawEffect: (scene: Scene, gesture: Readonly<ChargeGesture<A>>) => void,
): Move {
  return {
    get state() {
      return gesture.state;
    },
    get step() {
      return STEPS[gesture.state];
    },
    update,
    draw: (scene) => drawEffect(scene, gesture),
  };
}

/** How full the charge is right now, 0 to 1. */
export function chargeLevel(gesture: ChargeGesture, config: ChargeConfig, now: number) {
  if (gesture.state === "charging") return Math.min(1, (now - gesture.since) / config.chargeMs);
  return gesture.state === "ready" || gesture.state === "blast" ? 1 : 0;
}

/** The hand we were already following if it still fits, else any hand that does. */
export function pickHand(hands: Hand[], id: number | undefined, fits: (hand: Hand) => boolean) {
  return hands.find((hand) => hand.id === id && fits(hand)) ?? hands.find(fits);
}
