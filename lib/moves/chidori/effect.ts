import { ease, type Point } from "../../hands";
import type { Scene } from "../move";
import { chargeLevel, type ChargeGesture } from "../shared/charge";
import { blastFlash, clamp, darken, followCharge, glow, makeGlow, newOrb, noise, smooth, TAU } from "../shared/draw";
import { CONFIG } from "./gesture";

const BOLTS = 11;

interface Segment {
  from: Point;
  to: Point;
  /** When the burst reaches this piece, 0 to 1. */
  start: number;
  width: number;
}

/** One jagged branch that sometimes splits. Lengths are in screen heights. */
function growBranch(from: Point, angle: number, length: number, start: number, width: number, into: Segment[]) {
  const steps = 9;
  let at = from;
  for (let i = 0; i < steps; i++) {
    const heading = angle + (Math.random() - 0.5) * 1.3;
    const to = { x: at.x + (Math.cos(heading) * length) / steps, y: at.y + (Math.sin(heading) * length) / steps };
    const reached = start + ((1 - start) * i) / steps;
    into.push({ from: at, to, start: reached, width });
    if (width > 0.4 && i > 0 && Math.random() < 0.45) {
      growBranch(to, angle + (Math.random() < 0.5 ? -0.7 : 0.7), length * 0.45, reached, width * 0.5, into);
    }
    at = to;
  }
}

/** Jagged lightning around the hand, then branches that race across the whole screen. */
export function createEffect() {
  const light = makeGlow([[0, "255, 255, 255", 0.9], [0.3, "150, 205, 255", 0.5], [1, "60, 120, 255", 0]]);
  const orb = newOrb();
  let darkness = 0;
  let burst: Segment[] = [];
  let burstSince = 0;

  /** Every bolt twice: a wide blue one, and a thin white one on top. */
  function strokeTwice(ctx: CanvasRenderingContext2D, width: number, alpha: number) {
    ctx.lineJoin = "miter";
    ctx.globalAlpha = alpha * 0.45;
    ctx.strokeStyle = "#3d86ff";
    ctx.lineWidth = width * 3.5;
    ctx.stroke();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = "#f3faff";
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function aroundHand({ ctx, now, reduceMotion }: Scene, charge: number, level: number) {
    const count = Math.round(BOLTS * (0.45 + 0.55 * charge));
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      // Each bolt changes shape at its own moment, so it crackles but never blinks as a whole.
      const seed = Math.floor(now / (reduceMotion ? 400 : 90) + i * 0.37) * 31 + i * 7;
      const angle = noise(seed) * TAU;
      const length = orb.size * (0.7 + noise(seed + 1) * (0.5 + charge * 0.8));
      const side = { x: -Math.sin(angle), y: Math.cos(angle) };
      for (let step = 0; step <= 7; step++) {
        const along = orb.size * 0.2 + (length * step) / 7;
        const off = step === 0 ? 0 : (noise(seed + step * 3) - 0.5) * orb.size * 0.35;
        const x = orb.x + Math.cos(angle) * along + side.x * off;
        const y = orb.y + Math.sin(angle) * along + side.y * off;
        if (step === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    }
    strokeTwice(ctx, 0.0035, level);
  }

  function drawBurst({ ctx }: Scene, t: number) {
    const reached = smooth(t, 0, 0.35);
    const fade = 1 - smooth(t, 0.45, 1);
    for (const width of [1, 0.5, 0.25]) {
      ctx.beginPath();
      for (const s of burst) {
        if (s.width !== width || s.start > reached) continue;
        ctx.moveTo(s.from.x, s.from.y);
        ctx.lineTo(s.to.x, s.to.y);
      }
      strokeTwice(ctx, 0.009 * width, fade);
    }
  }

  return function draw(scene: Scene, gesture: ChargeGesture) {
    const { ctx, now, dt, width, reduceMotion } = scene;
    followCharge(orb, gesture, dt);
    const charge = chargeLevel(gesture, CONFIG, now);
    const blasting = gesture.state === "blast";

    ctx.save();
    darkness = ease(darkness, charge > 0 && !blasting ? 0.35 : 0, dt, 250);
    darken(scene, darkness);
    ctx.globalCompositeOperation = "lighter";

    if (blasting) {
      // Grown once per blast and then only faded, so the big bolts never flicker.
      if (burstSince !== gesture.since) {
        burstSince = gesture.since;
        burst = [];
        const reach = reduceMotion ? orb.size * 2.5 : Math.max(width, 1) * 0.95;
        for (let i = 0; i < 9; i++) growBranch({ x: orb.x, y: orb.y }, ((i + Math.random() * 0.6) / 9) * TAU, reach, 0, 1, burst);
      }
      const t = clamp((now - gesture.since) / CONFIG.blastMs);
      glow(ctx, light, orb, orb.size * (1.5 + t * 2), 1 - smooth(t, 0.2, 0.9));
      drawBurst(scene, t);
      blastFlash(scene, t, "#d6e6ff", 0.3);
    } else if (orb.level > 0.01) {
      glow(ctx, light, orb, orb.size * (1 + charge * 0.6), orb.level * 0.6);
      aroundHand(scene, charge, orb.level);
    }
    ctx.restore();
  };
}
