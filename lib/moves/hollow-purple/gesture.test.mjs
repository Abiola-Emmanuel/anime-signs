// Run with: node --test
import assert from "node:assert/strict";
import { test } from "node:test";
import { CONFIG, createGesture } from "./gesture.ts";

const STEP = 60; // about 17 tracking results per second
const hand = (id, x, { size = 0.15, openness = 1.35 } = {}) => ({
  id, points: [], palm: { x, y: 0.6 }, top: 0.4, size, openness,
});

/** Feeds hands for `ms`; `at` gets progress from 0 to 1. Stops early at state `until`. */
function player() {
  const { gesture, update } = createGesture();
  let now = 1000;
  const states = [];
  return {
    gesture,
    states,
    play(ms, at, until) {
      for (let t = STEP; t <= ms; t += STEP) {
        now += STEP;
        update(at(t / ms), now);
        if (states.at(-1) !== gesture.state) states.push(gesture.state);
        if (gesture.state === until) return;
      }
    },
  };
}

const apart = () => [hand(1, -0.45), hand(2, 0.45)];
const together = () => [hand(1, -0.12), hand(2, 0.12)];

function readyPlayer() {
  const p = player();
  p.play(900, apart);
  p.play(2000, together, "ready");
  assert.equal(p.gesture.state, "ready");
  return p;
}

test("full move without a push: every state in order, then idle", () => {
  const p = player();
  p.play(120, () => []);
  p.play(900, apart);
  p.play(1500, together, "ready");
  p.play(CONFIG.autoFireMs - 200, together);
  assert.equal(p.gesture.state, "ready");
  p.play(400, together, "blast");
  p.play(CONFIG.blastMs + CONFIG.cooldownMs + 300, () => []);
  assert.deepEqual(p.states, ["idle", "charging", "merging", "ready", "blast", "cooldown", "idle"]);
});

test("a palm must be open and held; a fist does nothing", () => {
  const p = player();
  p.play(1000, () => [hand(1, -0.3, { openness: 0.7 })]);
  assert.equal(p.gesture.state, "idle");
  p.play(240, () => [hand(1, -0.3)]);
  assert.equal(p.gesture.state, "idle");
  p.play(240, () => [hand(1, -0.3)]);
  assert.equal(p.gesture.state, "charging");
});

test("left of the screen is blue, right is red, and colours stay when hands cross", () => {
  const p = player();
  p.play(600, () => apart().reverse());
  assert.equal(p.gesture.orbs.blue.handId, 1);
  assert.equal(p.gesture.orbs.red.handId, 2);
  p.play(180, () => [hand(1, 0.45), hand(2, -0.45)]);
  assert.equal(p.gesture.orbs.blue.handId, 1);
  assert.equal(p.gesture.orbs.red.handId, 2);
});

test("one hand alone uses the screen middle", () => {
  const p = player();
  p.play(600, () => [hand(1, 0.3)]);
  assert.equal(p.gesture.orbs.red.handId, 1);
  assert.equal(p.gesture.orbs.blue, undefined);
});

test("a hand lost while the hands move together counts as a merge", () => {
  const p = player();
  p.play(900, apart);
  p.play(360, (t) => [hand(1, -0.45 + 0.2 * t), hand(2, 0.45 - 0.2 * t)]);
  assert.equal(p.gesture.state, "charging");
  p.play(STEP, () => [hand(1, -0.25)]);
  assert.equal(p.gesture.state, "merging");
});

test("a hand lost while still keeps its orb for a moment, then loses only that orb", () => {
  const p = player();
  p.play(900, apart);
  p.play(CONFIG.orbGraceMs - STEP, () => [hand(1, -0.45)]);
  assert.ok(p.gesture.orbs.red);
  p.play(STEP * 3, () => [hand(1, -0.45)]);
  assert.equal(p.gesture.orbs.red, undefined);
  assert.ok(p.gesture.orbs.blue);
  assert.equal(p.gesture.state, "charging");
});

test("distances scale with palm size", () => {
  const p = player();
  // Same screen distance as `together`, but small far-away hands: not close at all.
  p.play(1500, () => [hand(1, -0.12, { size: 0.05 }), hand(2, 0.12, { size: 0.05 })]);
  assert.equal(p.gesture.state, "charging");
});

test("a quick push fires early", () => {
  const p = readyPlayer();
  p.play(300, together);
  p.play(300, (t) => [hand(1, -0.12, { size: 0.15 * (1 + 0.6 * t) }), hand(2, 0.12)], "blast");
  assert.equal(p.gesture.state, "blast");
});

test("one bad frame or slow growth is not a push", () => {
  const p = readyPlayer();
  p.play(300, together);
  p.play(STEP, () => [hand(1, -0.12, { size: 0.25 }), hand(2, 0.12)]);
  p.play(900, (t) => [hand(1, -0.12, { size: 0.15 * (1 + 0.3 * t) }), hand(2, 0.12)]);
  assert.equal(p.gesture.state, "ready");
});
