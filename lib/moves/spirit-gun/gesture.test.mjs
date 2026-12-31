// Run with: node --test
import assert from "node:assert/strict";
import { test } from "node:test";
import { hand, player } from "../shared/fake-hands.mjs";
import { createGesture } from "./gesture.ts";

const gun = (more) => hand(1, { fingers: [1.35, 0.6, 0.6, 0.65], tip: { x: 0.25, y: 0.55 }, ...more });
const stateAfter = (h) => {
  const p = player(createGesture());
  p.hold([h], 800);
  return p.gesture.state;
};

test("needs index out, thumb up and the rest curled", () => {
  assert.equal(stateAfter(gun()), "charging");
  assert.equal(stateAfter(gun({ thumbOut: 0.12 })), "idle", "thumb tucked in");
  assert.equal(stateAfter(gun({ fingers: [1.35, 1.35, 1.35, 1.35] })), "idle", "open hand");
});

test("raising the whole hand is not a flick", () => {
  const p = player(createGesture());
  p.hold([gun()], 5000, "ready");
  p.hold([gun()], 480);
  p.feed(...[0.5, 0.4, 0.3].map((y) => [gun({ y, tip: { x: 0.25, y: y - 0.05 } })]));
  assert.equal(p.gesture.state, "ready");
});

test("the shot goes where the finger pointed before the flick", () => {
  const p = player(createGesture());
  p.hold([gun()], 5000, "ready");
  p.feed([gun({ tip: { x: 0.2, y: 0.45 } })], [gun({ tip: { x: 0.02, y: 0.32 } })]);
  assert.equal(p.gesture.state, "blast");
  const { direction } = p.gesture.aim;
  assert.ok(direction.x > Math.abs(direction.y), "still mostly sideways");
});
