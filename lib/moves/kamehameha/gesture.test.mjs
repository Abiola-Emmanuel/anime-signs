// Run with: node --test
import assert from "node:assert/strict";
import { test } from "node:test";
import { hand, player } from "../shared/fake-hands.mjs";
import { createGesture } from "./gesture.ts";

const left = hand(1, { x: -0.12 });
const right = hand(2, { x: 0.12 });

test("hands far apart do nothing", () => {
  const p = player(createGesture());
  p.hold([hand(1, { x: -0.4 }), hand(2, { x: 0.4 })], 1500);
  assert.equal(p.gesture.state, "idle");
});

test("one hand alone does nothing", () => {
  const p = player(createGesture());
  p.hold([left], 1500);
  assert.equal(p.gesture.state, "idle");
});

test("losing one close hand keeps charging, with the orb still in the middle", () => {
  const p = player(createGesture());
  p.hold([left, right], 800);
  assert.equal(p.gesture.state, "charging");
  p.hold([left], 5000, "ready");
  assert.equal(p.gesture.state, "ready");
  assert.ok(Math.abs(p.gesture.aim.at.x) < 1e-9);
});

test("losing one hand while the pose is still being held doesn't stop the start", () => {
  const p = player(createGesture());
  p.hold([left, right], 240);
  p.hold([left], 320);
  assert.equal(p.gesture.state, "charging");
});

test("pulling the hands apart ends it", () => {
  const p = player(createGesture());
  p.hold([left, right], 800);
  p.hold([hand(1, { x: -0.5 }), hand(2, { x: 0.5 })], 640);
  assert.equal(p.gesture.state, "idle");
});
