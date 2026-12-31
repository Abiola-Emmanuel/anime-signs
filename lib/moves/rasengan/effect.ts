import type { Point } from "../../hands";
import type { Scene } from "../move";
import { chargeLevel, type ChargeGesture } from "../shared/charge";
import { blastFlash, clamp, followCharge, glow, makeGlow, newOrb, particles, smooth, TAU } from "../shared/draw";
import { CONFIG } from "./gesture";

/** A glassy blue ball full of swirling lines, then a spiral that opens across the screen. */
export function createEffect() {
  const haze = makeGlow([[0, "60, 150, 255", 0.9], [0.7, "20, 90, 240", 0.7], [0.85, "20, 90, 240", 0.35], [1, "20, 90, 240", 0]]);
  const spark = makeGlow([[0, "255, 255, 255", 1], [0.4, "120, 220, 255", 0.8], [1, "0, 120, 255", 0]]);
  const orb = newOrb();
  let radius = 0;
  /** Its own clock, so the ball can spin up without jumping. */
  let spin = 0;

  /** Spiral arms from the middle out to `reach`. */
  function spiral({ ctx }: Scene, at: Point, reach: number, arms: number, twist: number, turn: number) {
    ctx.beginPath();
    for (let arm = 0; arm < arms; arm++) {
      for (let step = 0; step <= 24; step++) {
        const p = step / 24;
        const angle = (arm / arms) * TAU + p * twist + turn;
        const x = at.x + Math.cos(angle) * reach * p;
        const y = at.y + Math.sin(angle) * reach * p;
        if (step === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
  }

  function sphere(scene: Scene, level: number) {
    const { ctx } = scene;
    glow(ctx, haze, orb, radius * 1.25, level);
    ctx.lineCap = "round";
    ctx.strokeStyle = "#c9efff";
    // Two layers of arms turning against each other look like churning wind.
    ctx.globalAlpha = level * 0.75;
    ctx.lineWidth = radius * 0.05;
    spiral(scene, orb, radius * 0.95, 5, 3.2, spin);
    ctx.globalAlpha = level * 0.45;
    ctx.lineWidth = radius * 0.03;
    spiral(scene, orb, radius * 0.95, 4, -2.6, -spin * 0.7);
    // Tilted rings and a rim make it a ball instead of a disc.
    ctx.globalAlpha = level * 0.6;
    for (let ring = 0; ring < 3; ring++) {
      ctx.beginPath();
      ctx.ellipse(orb.x, orb.y, radius, radius * (0.25 + ring * 0.2), ring * 1.05 + spin * 0.25, 0, TAU);
      ctx.stroke();
    }
    ctx.globalAlpha = level * 0.8;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, radius, 0, TAU);
    ctx.stroke();
    glow(ctx, spark, orb, radius * 0.4, level);
  }

  return function draw(scene: Scene, gesture: ChargeGesture) {
    const { ctx, now, dt, width, reduceMotion } = scene;
    followCharge(orb, gesture, dt);
    const charge = chargeLevel(gesture, CONFIG, now);
    if (charge > 0) radius = orb.size * (0.35 + 0.35 * smooth(charge));
    spin += (dt / 1000) * (reduceMotion ? 2 : 4 + charge * 7);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    if (gesture.state === "blast") {
      const t = clamp((now - gesture.since) / CONFIG.blastMs);
      const fade = 1 - smooth(t, 0.45, 1);
      const reach = radius + smooth(t, 0, 0.7) * (reduceMotion ? radius * 2 : Math.max(width, 1) * 0.8);
      glow(ctx, haze, orb, reach, fade * 0.7);
      ctx.lineCap = "round";
      ctx.strokeStyle = "#7fd0ff";
      ctx.globalAlpha = fade * 0.5;
      ctx.lineWidth = reach * 0.06;
      spiral(scene, orb, reach, 6, 5, spin);
      ctx.strokeStyle = "#f2fcff";
      ctx.globalAlpha = fade;
      ctx.lineWidth = reach * 0.014;
      spiral(scene, orb, reach, 6, 5, spin);
      particles(scene, spark, orb, reach * 0.4, fade, false);
      blastFlash(scene, t, "#bfe4ff", 0.35);
    } else if (orb.level > 0.01) {
      sphere(scene, orb.level);
    }
    ctx.restore();
  };
}
