// Run with: node --test
import assert from "node:assert/strict";
import { test } from "node:test";
import { hand, player } from "../shared/fake-hands.mjs";
import { createGesture } from "./gesture.ts";

const cup = [1, 1.05, 1.05, 1];
const stateAfter = (h) => {
  const p = player(createGesture());
  p.hold([h], 800);
  return p.gesture.state;
};

test("only a half curled hand pointing up counts", () => {
  assert.equal(stateAfter(hand(1, { fingers: cup })), "charging");
  assert.equal(stateAfter(hand(1)), "idle", "flat hand");
  assert.equal(stateAfter(hand(1, { fingers: [1.43, 1.48, 0.3, 0.43] })), "idle", "victory sign");
  assert.equal(stateAfter(hand(1, { fingers: cup, up: -0.8 })), "idle", "pointing down");
});

test("the sphere floats above the hand", () => {
  const p = player(createGesture());
  const h = hand(1, { fingers: cup, y: 0.8 });
  p.hold([h], 800);
  assert.ok(p.gesture.aim.at.y < h.top);
});
