import type { Hand, Point } from "../../hands";

/** Times are in milliseconds. Distances are in palm sizes, so they work near and far. */
export const CONFIG = {
  // --- Charging an orb ---
  /** How straight the fingers must be to start an orb. Lower = easier. A flat hand is about 1.3. */
  openPalm: 1.15,
  /** Below this the hand counts as a fist and the orb goes away. Keep it under openPalm. */
  closedPalm: 0.95,
  /** How long the open palm must be held. */
  holdMs: 300,
  /** How long an orb stays after its hand disappears or closes. */
  orbGraceMs: 400,

  // --- Merging ---
  /** Both orbs must be up for this long first, so you always see them before they merge. */
  bothOrbsMs: 300,
  /** Merge when the palms are closer than this. Higher = easier. */
  mergeDistance: 2.2,
  /** A hand vanished: how fast the palms must have been closing in, in palm sizes per second. Lower = easier. */
  lostApproachSpeed: 1,
  /** A hand vanished: the palms must have been closer than this. Higher = easier. */
  lostMaxDistance: 5,
  /** How far back to look when measuring that speed. */
  approachWindowMs: 300,
  /** Length of the spiral. */
  mergeMs: 800,

  // --- Blast ---
  /** Push: how much the palm must grow within pushWindowMs. 1.25 = 25% bigger. Lower = easier. */
  pushGrowth: 1.25,
  pushWindowMs: 350,
  /** Tracking results in a row that must show the push. Guards against one bad frame. */
  pushResults: 2,
  /** Fires by itself after this long without a push. */
  autoFireMs: 2000,
  blastMs: 1000,
  cooldownMs: 1000,
};

export type State = "idle" | "charging" | "merging" | "ready" | "blast" | "cooldown";
export type Colour = "blue" | "red";

export interface Orb {
  handId: number;
  since: number;
  /** Last time its hand was visible and not a fist. */
  heldAt: number;
  /** Where the orb floats, just above the hand. */
  at: Point;
  size: number;
}

export interface Gesture {
  state: State;
  /** When the current state started. */
  since: number;
  orbs: Partial<Record<Colour, Orb>>;
  /** Middle of the hands and their palm size. The purple orb lives here. */
  center: Point;
  size: number;
}

const COLOURS: Colour[] = ["blue", "red"];
const gapBetween = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Hollow Purple as a state machine. Plain data in, plain data out, so it can be tested without a camera. */
export function createGesture() {
  const gesture: Gesture = { state: "idle", since: 0, orbs: {}, center: { x: 0, y: 0.5 }, size: 0.15 };
  /** Hand id -> when its palm opened. */
  const openSince = new Map<number, number>();
  /** Recent gaps between the two orb hands, in palm sizes. */
  let gaps: { t: number; gap: number }[] = [];
  /** Recent palm sizes per hand id. */
  const sizes = new Map<number, { t: number; size: number }[]>();
  let pushResults = 0;

  function go(state: State, now: number) {
    gesture.state = state;
    gesture.since = now;
    openSince.clear();
    sizes.clear();
    gaps = [];
    pushResults = 0;
  }

  function followHands(hands: Hand[]) {
    if (hands.length === 0) return;
    const mean = (pick: (hand: Hand) => number) => hands.reduce((sum, hand) => sum + pick(hand), 0) / hands.length;
    // With one hand left, keep the old middle instead of jumping onto that hand.
    if (hands.length > 1) gesture.center = { x: mean((h) => h.palm.x), y: mean((h) => h.palm.y) };
    gesture.size = mean((h) => h.size);
  }

  function chargeOrbs(hands: Hand[], now: number) {
    const { orbs } = gesture;

    for (const colour of COLOURS) {
      const orb = orbs[colour];
      if (!orb) continue;
      const hand = hands.find((h) => h.id === orb.handId);
      if (hand) Object.assign(orb, orbPlace(hand));
      if (hand && hand.openness >= CONFIG.closedPalm) orb.heldAt = now;
      else if (now - orb.heldAt > CONFIG.orbGraceMs) delete orbs[colour];
    }

    for (const id of openSince.keys()) if (!hands.some((h) => h.id === id)) openSince.delete(id);
    const free = hands.filter((h) => h.id !== orbs.blue?.handId && h.id !== orbs.red?.handId);
    for (const hand of free) {
      if (hand.openness < CONFIG.openPalm) {
        openSince.delete(hand.id);
        continue;
      }
      if (!openSince.has(hand.id)) openSince.set(hand.id, now);
      if (now - openSince.get(hand.id)! < CONFIG.holdMs) continue;

      // Left or right of the other hand, or of the screen middle when it is alone.
      const other = hands.find((h) => h !== hand);
      const side: Colour = hand.palm.x < (other?.palm.x ?? 0) ? "blue" : "red";
      const colour = orbs[side] ? COLOURS.find((c) => !orbs[c]) : side;
      if (!colour) continue;
      orbs[colour] = { handId: hand.id, since: now, heldAt: now, ...orbPlace(hand) };
      openSince.delete(hand.id);
    }
  }

  function shouldMerge(hands: Hand[], now: number) {
    const { blue, red } = gesture.orbs;
    if (!blue || !red) {
      gaps = [];
      return false;
    }
    const a = hands.find((h) => h.id === blue.handId);
    const b = hands.find((h) => h.id === red.handId);
    const bothUp = now - Math.max(blue.since, red.since) >= CONFIG.bothOrbsMs;

    if (a && b) {
      const gap = gapBetween(a.palm, b.palm) / ((a.size + b.size) / 2);
      gaps = [...gaps.filter((g) => now - g.t <= CONFIG.approachWindowMs), { t: now, gap }];
      return bothUp && gap < CONFIG.mergeDistance;
    }

    // MediaPipe often drops a hand when they meet: closing in just before that counts as a merge.
    const first = gaps[0];
    const last = gaps.at(-1);
    if (!bothUp || !first || !last || last.t === first.t) return false;
    const speed = ((first.gap - last.gap) / (last.t - first.t)) * 1000;
    return speed >= CONFIG.lostApproachSpeed && last.gap <= CONFIG.lostMaxDistance;
  }

  function wasPushed(hands: Hand[], now: number) {
    const grew = hands.map((hand) => {
      const recent = (sizes.get(hand.id) ?? []).filter((s) => now - s.t <= CONFIG.pushWindowMs);
      sizes.set(hand.id, [...recent, { t: now, size: hand.size }]);
      return recent.some((s) => hand.size >= s.size * CONFIG.pushGrowth);
    });
    pushResults = grew.includes(true) ? pushResults + 1 : 0;
    return pushResults >= CONFIG.pushResults;
  }

  /** Feed every tracking result, also empty ones. */
  function update(hands: Hand[], now: number) {
    const elapsed = now - gesture.since;

    switch (gesture.state) {
      case "idle":
      case "charging": {
        chargeOrbs(hands, now);
        const active = Boolean(gesture.orbs.blue || gesture.orbs.red);
        if (active && gesture.state === "idle") {
          // Not go(): that would forget how long the other palm has been open.
          gesture.state = "charging";
          gesture.since = now;
        } else if (!active && gesture.state === "charging") {
          go("idle", now);
        } else if (shouldMerge(hands, now)) {
          const { blue, red } = gesture.orbs as Record<Colour, Orb>;
          gesture.center = { x: (blue.at.x + red.at.x) / 2, y: (blue.at.y + red.at.y) / 2 };
          followHands(hands);
          go("merging", now);
        }
        break;
      }
      case "merging":
        followHands(hands);
        if (elapsed >= CONFIG.mergeMs) {
          gesture.orbs = {};
          go("ready", now);
        }
        break;
      case "ready":
        followHands(hands);
        if (wasPushed(hands, now) || elapsed >= CONFIG.autoFireMs) go("blast", now);
        break;
      case "blast":
        if (elapsed >= CONFIG.blastMs) go("cooldown", now);
        break;
      case "cooldown":
        if (elapsed >= CONFIG.cooldownMs) go("idle", now);
        break;
    }
  }

  return { gesture: gesture as Readonly<Gesture>, update };
}

function orbPlace(hand: Hand) {
  // Wide screens crop the top of the picture, so don't let the orb float out of view.
  return { at: { x: hand.palm.x, y: Math.max(hand.top - hand.size * 0.5, 0.2) }, size: hand.size };
}
