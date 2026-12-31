// Run with: node --test
import assert from "node:assert/strict";
import { test } from "node:test";
import { hand, player } from "../shared/fake-hands.mjs";
import { createGesture } from "./gesture.ts";

const stateAfter = (h) => {
  const p = player(createGesture());
  p.hold([h], 800);
  return p.gesture.state;
};

test("only a spread hand pointing down counts", () => {
  assert.equal(stateAfter(hand(1, { up: -0.9 })), "charging");
  assert.equal(stateAfter(hand(1, { up: 0.9 })), "idle", "pointing up");
  assert.equal(stateAfter(hand(1, { up: -0.9, spread: 0.5 })), "idle", "fingers together");
});

test("turning the hand to the camera keeps the charge, lifting it ends it", () => {
  const p = player(createGesture());
  p.hold([hand(1, { up: -0.9 })], 800);
  p.hold([hand(1, { up: 0, spread: 0.4 })], 640);
  assert.equal(p.gesture.state, "charging");
  p.hold([hand(1, { up: 0.9 })], 640);
  assert.equal(p.gesture.state, "idle");
});
