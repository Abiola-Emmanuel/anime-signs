// Run with: node --test
import assert from "node:assert/strict";
import { test } from "node:test";
import { createHandFollower } from "./hands.ts";

/** Upright hand with its wrist at x, y in camera coordinates (0 to 1, not mirrored). */
function landmarks(x, y, fist = false) {
  const points = [{ x, y }];
  for (let finger = 0; finger < 5; finger++) {
    const reach = fist ? [0.1, 0.13, 0.09, 0.07] : [0.1, 0.15, 0.18, 0.21];
    for (const r of reach) points.push({ x: x + (finger - 2) * 0.02, y: y - r });
  }
  return points;
}

test("positions are mirrored and centred", () => {
  const [hand] = createHandFollower()([landmarks(0.25, 0.8)], 4 / 3, 0);
  assert.ok(Math.abs(hand.points[0].x - 1 / 3) < 1e-9);
});

test("an open hand measures as open, a fist does not", () => {
  const follow = createHandFollower();
  assert.ok(follow([landmarks(0.3, 0.8)], 4 / 3, 0)[0].openness > 1.15);
  assert.ok(follow([landmarks(0.3, 0.8, true)], 4 / 3, 60)[0].openness < 0.95);
});

test("ids survive reordering and a short dropout, but not a long one", () => {
  const follow = createHandFollower();
  const [a, b] = follow([landmarks(0.2, 0.8), landmarks(0.8, 0.8)], 4 / 3, 0);
  const swapped = follow([landmarks(0.78, 0.8), landmarks(0.22, 0.8)], 4 / 3, 60);
  assert.deepEqual(swapped.map((h) => h.id), [b.id, a.id]);
  follow([landmarks(0.2, 0.8)], 4 / 3, 120);
  assert.equal(follow([landmarks(0.2, 0.8), landmarks(0.8, 0.8)], 4 / 3, 300)[1].id, b.id);
  follow([landmarks(0.2, 0.8)], 4 / 3, 800);
  assert.notEqual(follow([landmarks(0.2, 0.8), landmarks(0.8, 0.8)], 4 / 3, 860)[1].id, b.id);
});
