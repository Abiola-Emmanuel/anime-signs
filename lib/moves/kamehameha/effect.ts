import { ease, type Point } from "../../hands";
import type { Scene } from "../move";
import { chargeLevel, type ChargeGesture } from "../shared/charge";
import { blastFlash, clamp, darken, followCharge, glow, makeGlow, newOrb, particles, smooth, TAU } from "../shared/draw";
import { CONFIG } from "./gesture";

const RAYS = 14;
/** The beam is a few see-through layers inside each other: blue outside, white inside. */
const BEAM_LAYERS = ["#0b3dff", "#0b5cff", "#1f7dff", "#3fa0ff", "#8fd0ff", "#e8f7ff"];

/** A blue-white orb with light rays between the hands, then a beam that widens towards the viewer. */
export function createEffect() {
  const core = makeGlow([[0, "255, 255, 255", 1], [0.3, "225, 245, 255", 1], [0.5, "80, 170, 255", 0.7], [1, "20, 80, 255", 0]]);
  const orb = newOrb();
  let darkness = 0;
  let radius = 0;

  /** Thin wedges of light that turn slowly around the orb. */
  function rays({ ctx, now }: Scene, at: Point, length: number, level: number) {
    ctx.globalAlpha = level * 0.3;
    ctx.fillStyle = "#9fdcff";
    ctx.beginPath();
    for (let i = 0; i < RAYS; i++) {
      const angle = (i / RAYS) * TAU + now / 2600;
      const reach = length * (0.75 + 0.25 * Math.sin(now / 260 + i * 2.3));
      // From the middle, so the blunt end hides in the orb: a slim diamond that is widest near it.
      ctx.moveTo(at.x, at.y);
      ctx.lineTo(at.x + Math.cos(angle - 0.05) * length * 0.2, at.y + Math.sin(angle - 0.05) * length * 0.2);
      ctx.lineTo(at.x + Math.cos(angle) * reach, at.y + Math.sin(angle) * reach);
      ctx.lineTo(at.x + Math.cos(angle + 0.05) * length * 0.2, at.y + Math.sin(angle + 0.05) * length * 0.2);
    }
    ctx.fill();
  }

  /** From the hands down past the bottom of the screen, like something flying out just under your chin. */
  function beam({ ctx, now, width }: Scene, from: Point, t: number, alpha: number) {
    const reach = smooth(t, 0, 0.25);
    const thin = 1 - smooth(t, 0.6, 1);
    const endY = from.y + (1.1 - from.y) * reach;
    const near = radius * 0.8 * thin;
    const far = near + Math.max(width * 0.55, 0.5) * reach * thin;

    BEAM_LAYERS.forEach((colour, i) => {
      const part = 1 - i / BEAM_LAYERS.length;
      ctx.globalAlpha = alpha * 0.55;
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(from.x - near * part, from.y);
      ctx.lineTo(from.x + near * part, from.y);
      ctx.lineTo(from.x + far * part, endY);
      // Rounded front, so the beam doesn't start as a flat edge.
      ctx.quadraticCurveTo(from.x, endY + far * part * 0.8, from.x - far * part, endY);
      ctx.fill();
    });

    // Streaks racing down the beam, faster as they come closer.
    ctx.globalAlpha = alpha * 0.6;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 0.004;
    ctx.beginPath();
    for (let i = 0; i < 18; i++) {
      const age = (now / 420 + i * 0.618) % 1;
      const side = ((i * 0.382) % 1) * 2 - 1;
      for (const [k, p] of [age * age, Math.min(1, age * age * 1.35 + 0.02)].entries()) {
        const x = from.x + side * (near + (far - near) * p);
        const y = from.y + (endY - from.y) * p;
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
  }

  return function draw(scene: Scene, gesture: ChargeGesture) {
    const { ctx, now, dt, reduceMotion } = scene;
    followCharge(orb, gesture, dt);
    const charge = chargeLevel(gesture, CONFIG, now);
    const blasting = gesture.state === "blast";
    if (charge > 0) radius = Math.min(orb.size, 0.25) * (0.35 + 0.75 * smooth(charge));

    ctx.save();
    darkness = ease(darkness, charge > 0 && !blasting ? 0.3 : 0, dt, 250);
    darken(scene, darkness);
    ctx.globalCompositeOperation = "lighter";

    if (blasting) {
      const t = clamp((now - gesture.since) / CONFIG.blastMs);
      const fade = 1 - smooth(t, 0.65, 1);
      beam(scene, orb, t, fade * (reduceMotion ? 0.5 : 1));
      glow(ctx, core, orb, radius * 2 * fade, fade);
      blastFlash(scene, t, "#dff1ff", 0.5);
    } else if (orb.level > 0.01) {
      rays(scene, orb, radius * 3.2, orb.level);
      particles(scene, core, orb, radius, orb.level * 0.7, true);
      glow(ctx, core, orb, radius * 1.5 * (1 + Math.sin(now / 120) * 0.04), orb.level);
    }
    ctx.restore();
  };
}
