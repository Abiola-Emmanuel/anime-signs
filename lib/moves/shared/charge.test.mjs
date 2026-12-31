// Run with: node --test
// Everything the four hold-and-charge moves have in common, checked for each of them.
import assert from "node:assert/strict";
import { test } from "node:test";
import * as chidori from "../chidori/gesture.ts";
import * as kamehameha from "../kamehameha/gesture.ts";
import * as rasengan from "../rasengan/gesture.ts";
import * as spiritGun from "../spirit-gun/gesture.ts";
import { createPushDetector } from "./detect.ts";
import { hand, player } from "./fake-hands.mjs";

const cup = [1, 1.05, 1.05, 1];
const curled = [1.35, 0.6, 0.6, 0.65];
const pushed = (pose) => (scale) => pose(0.15 * scale);
const flicked = (rise) => [hand(1, { fingers: curled, tip: { x: 0.25, y: 0.55 - rise } })];

const MOVES = {
  kamehameha: {
    ...kamehameha,
    pose: [hand(1, { x: -0.12 }), hand(2, { x: 0.12 })],
    release: [1.15, 1.45, 1.7].map(pushed((size) => [hand(1, { x: -0.15, size }), hand(2, { x: 0.15, size })])),
  },
  rasengan: {
    ...rasengan,
    pose: [hand(1, { fingers: cup })],
    release: [1.15, 1.45, 1.7].map(pushed((size) => [hand(1, { size })])),
  },
  chidori: {
    ...chidori,
    pose: [hand(1, { up: -0.9 })],
    release: [1.15, 1.45, 1.7].map(pushed((size) => [hand(1, { up: -0.2, spread: 0.5, size })])),
  },
  "spirit gun": {
    ...spiritGun,
    pose: flicked(0),
    release: [flicked(0.05), flicked(0.15)],
  },
};

for (const [name, { createGesture, CONFIG, pose, release }] of Object.entries(MOVES)) {
  const charged = () => {
    const p = player(createGesture());
    p.hold(pose, 5000, "ready");
    assert.equal(p.gesture.state, "ready");
    return p;
  };

  test(`${name}: the pose must be held`, () => {
    const p = player(createGesture());
    p.hold(pose, CONFIG.holdMs - 80);
    assert.equal(p.gesture.state, "forming");
    p.hold([], 400);
    assert.equal(p.gesture.state, "idle");
    p.hold(pose, CONFIG.holdMs + 160);
    assert.equal(p.gesture.state, "charging");
  });

  test(`${name}: a fist never starts it`, () => {
    const p = player(createGesture());
    const fist = (id) => hand(id, { x: id * 0.6, fingers: [0.65, 0.65, 0.65, 0.65], up: -1, thumbOut: 0.1 });
    p.hold([fist(1), fist(2)], 2000);
    assert.deepEqual(p.states, ["idle"]);
  });

  test(`${name}: fires by itself after waiting at full charge, then returns to idle`, () => {
    const p = charged();
    p.hold(pose, CONFIG.autoFireMs - 160);
    assert.equal(p.gesture.state, "ready");
    p.hold(pose, 400, "blast");
    p.hold([], CONFIG.blastMs + CONFIG.cooldownMs + 400);
    assert.deepEqual(p.states, ["idle", "forming", "charging", "ready", "blast", "cooldown", "idle"]);
  });

  test(`${name}: a fast release fires with only ${release.length} samples`, () => {
    const p = charged();
    p.hold(pose, 480);
    p.feed(...release);
    assert.equal(p.gesture.state, "blast");
  });

  test(`${name}: holding still never fires early`, () => {
    const p = charged();
    for (let i = 0; i < 25; i++) {
      p.feed(pose.map((h) => ({ ...h, size: h.size * (1 + 0.05 * Math.sin(i * 2)) })));
    }
    assert.equal(p.gesture.state, "ready");
  });

  test(`${name}: a short dropout keeps the charge, a long one ends it`, () => {
    const p = charged();
    p.hold([], CONFIG.graceMs - 80);
    assert.equal(p.gesture.state, "ready");
    p.hold(pose, 160);
    p.hold([], CONFIG.graceMs + 160);
    assert.equal(p.gesture.state, "idle");
  });
}

for (const name of ["kamehameha", "rasengan", "chidori"]) {
  const { createGesture, pose, release } = MOVES[name];

  test(`${name}: a hand that blurs away in the middle of the push still fires`, () => {
    const p = player(createGesture());
    p.hold(pose, 5000, "ready");
    p.hold(pose, 480);
    p.feed(release[1], []);
    assert.equal(p.gesture.state, "blast");
  });
}

// Palm sizes recorded from the real tracker during a 0.3 s push. It lags, so the growth is gradual.
const RECORDED = {
  "about 7 FPS": [[0.191, 0], [0.191, 134], [0.208, 140], [0.254, 141], [0.276, 145], [0.283, 138], [0.302, 191]],
  "about 5 FPS": [[0.199, 0], [0.198, 185], [0.215, 175], [0.272, 189], [0.274, 249], [0.291, 196], [0.303, 181]],
};
for (const [speed, trace] of Object.entries(RECORDED)) {
  for (const name of ["kamehameha", "rasengan", "chidori"]) {
    test(`${name}: fires on a recorded push at ${speed}`, () => {
      const { CONFIG } = MOVES[name];
      const push = createPushDetector(CONFIG);
      let now = 0;
      const fired = trace.map(([size, wait]) => push.detect([hand(1, { size })], (now += wait)));
      assert.ok(fired.includes(true));
    });
  }
}
