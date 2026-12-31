import { ease, type Point } from "../../hands";
import type { Scene } from "../move";
import { blastFlash, clamp, darken, follow, glow, makeGlow, newOrb, particles, smooth, TAU, type DrawnOrb } from "../shared/draw";
import { CONFIG, type Colour, type Gesture } from "./gesture";

const makeSprites = () => ({
  blue: makeGlow([[0, "255, 255, 255", 1], [0.15, "170, 225, 255", 1], [0.35, "30, 120, 255", 0.75], [1, "0, 40, 255", 0]]),
  red: makeGlow([[0, "255, 255, 255", 1], [0.15, "255, 205, 180", 1], [0.35, "255, 45, 30", 0.75], [1, "255, 0, 20", 0]]),
  purple: makeGlow([[0, "255, 255, 255", 1], [0.18, "240, 205, 255", 1], [0.42, "165, 50, 255", 0.8], [1, "90, 0, 220", 0]]),
  dark: makeGlow([[0, "12, 0, 28", 0.95], [0.6, "12, 0, 28", 0.85], [1, "12, 0, 28", 0]]),
});

export function createEffect() {
  const sprites = makeSprites();
  const orbs: Record<Colour, DrawnOrb> = {
    blue: newOrb(),
    red: newOrb(),
  };
  const purple: DrawnOrb = newOrb();
  let darkness = 0;
  /** Radius of the purple orb when it fires. */
  let blastFrom = 0;

  function drawOrb(scene: Scene, colour: Colour, at: Point, radius: number, level: number) {
    const { ctx, now } = scene;
    const pulse = 1 + Math.sin(now / 180) * 0.05;
    ctx.globalCompositeOperation = "source-over";
    // Light only shows on something dark, so shade the background a little first.
    glow(ctx, sprites.dark, at, radius * 1.9, level * 0.45);
    ctx.globalCompositeOperation = "lighter";
    particles(scene, sprites[colour], at, radius, level, colour === "blue");
    glow(ctx, sprites[colour], at, radius * 1.7 * pulse, level);
  }

  function lightning({ ctx, now }: Scene, at: Point, radius: number, level: number) {
    ctx.globalAlpha = clamp(level) * 0.8;
    ctx.strokeStyle = "#e9c8ff";
    ctx.lineWidth = Math.min(radius * 0.02, 0.006);
    ctx.beginPath();
    for (let arc = 0; arc < 5; arc++) {
      const start = (arc / 5) * TAU + now / 900;
      for (let step = 0; step <= 8; step++) {
        // Smoothly wandering kinks instead of random ones, so the arcs crawl and don't flicker.
        const kink = Math.sin(now / 70 + arc * 5 + step * 9) * 0.12;
        const angle = start + step * 0.08 + kink;
        const reach = radius * (0.5 + step * 0.075);
        const x = at.x + Math.cos(angle) * reach;
        const y = at.y + Math.sin(angle) * reach;
        if (step === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
  }

  function drawPurple(scene: Scene, at: Point, radius: number, level: number) {
    if (level <= 0.01) return;
    const { ctx } = scene;
    ctx.globalCompositeOperation = "source-over";
    glow(ctx, sprites.dark, at, radius * 1.7, level);
    ctx.globalCompositeOperation = "lighter";
    particles(scene, sprites.purple, at, radius, level * 0.8, true);
    glow(ctx, sprites.purple, at, radius * 1.25, level);
    lightning(scene, at, radius, level);
  }

  return function draw(scene: Scene, gesture: Gesture) {
    const { ctx, now, dt, width, reduceMotion } = scene;
    const { state } = gesture;
    const elapsed = now - gesture.since;
    const charging = state === "charging";
    const merge = state === "merging" ? clamp(elapsed / CONFIG.mergeMs) : 0;

    ctx.save();

    darkness = ease(darkness, state === "merging" || state === "ready" ? 0.45 : 0, dt, 250);
    darken(scene, darkness);

    // Blue and red: float above the hands, then spiral into the middle.
    for (const colour of ["blue", "red"] as const) {
      const orb = orbs[colour];
      const source = gesture.orbs[colour];
      if (charging && source) follow(orb, source.at, source.size, dt);
      const visible = (charging && source) || state === "merging";
      orb.level = ease(orb.level, visible ? 1 : 0, dt, state === "ready" ? 60 : 130);
      if (orb.level <= 0.01) continue;

      let at: Point = orb;
      if (state === "merging" || state === "ready") {
        const pull = state === "ready" ? 0 : 1 - smooth(merge);
        const turn = merge * merge * TAU * 1.5;
        const dx = (orb.x - purple.x) * pull;
        const dy = (orb.y - purple.y) * pull;
        at = {
          x: purple.x + dx * Math.cos(turn) - dy * Math.sin(turn),
          y: purple.y + dx * Math.sin(turn) + dy * Math.cos(turn),
        };
      }
      drawOrb(scene, colour, at, orb.size * 0.6, orb.level);
    }

    // Purple: appears as the spiral closes, then grows and shakes.
    if (state === "merging" || state === "ready") {
      follow(purple, gesture.center, gesture.size, dt);
      // Never quite 0 here, so the middle keeps moving smoothly from the first merge frame.
      purple.level = state === "ready" ? 1 : Math.max(0.021, smooth(merge, 0.55, 1));
      const growth = state === "ready" ? smooth(elapsed / CONFIG.autoFireMs) : 0;
      const tremble = reduceMotion || state !== "ready" ? 0 : purple.size * (0.03 + growth * 0.07);
      const at = {
        x: purple.x + Math.sin(now / 23) * tremble,
        y: purple.y + Math.cos(now / 17) * tremble,
      };
      blastFrom = purple.size * (0.8 + growth * 0.8);
      drawPurple(scene, at, blastFrom, purple.level);
    } else if (state === "blast") {
      const t = clamp(elapsed / CONFIG.blastMs);
      const rush = clamp(t / 0.4) ** 3;
      // Drifts to the middle of the screen while it rushes at the viewer.
      const at = { x: purple.x * (1 - rush), y: purple.y + (0.5 - purple.y) * rush };
      // Starts at the size the orb had. With reduced motion it only swells a little and fades,
      // because its bright core filling the screen would be a hard flash by itself.
      const reach = reduceMotion ? purple.size * 0.5 : Math.max(width, 1) * 1.3;
      drawPurple(scene, at, blastFrom + rush * reach, 1 - (reduceMotion ? smooth(t, 0, 0.6) : smooth(t, 0.4, 0.8)));

      blastFlash(scene, t);
    } else {
      purple.level = 0;
    }

    ctx.restore();
  };
}
