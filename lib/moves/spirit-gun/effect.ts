import type { Point } from "../../hands";
import type { Scene } from "../move";
import { chargeLevel, type ChargeGesture } from "../shared/charge";
import { blastFlash, clamp, followCharge, glow, makeGlow, newOrb, particles, smooth, TAU } from "../shared/draw";
import { CONFIG, type FingerAim } from "./gesture";

/** A small star at the fingertip that sucks in light, then a comet with a tapering trail. */
export function createEffect() {
  const light = makeGlow([[0, "255, 255, 255", 1], [0.25, "215, 255, 235", 0.9], [0.5, "40, 230, 170", 0.45], [1, "0, 180, 140", 0]]);
  const orb = newOrb();

  /** Four-pointed twinkle. */
  function star({ ctx }: Scene, at: Point, reach: number, level: number, turn: number) {
    ctx.globalAlpha = clamp(level);
    ctx.fillStyle = "#f4fffa";
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? reach : reach * 0.12;
      ctx.lineTo(at.x + Math.cos((i / 8) * TAU + turn) * r, at.y + Math.sin((i / 8) * TAU + turn) * r);
    }
    ctx.fill();
  }

  function shot(scene: Scene, aim: FingerAim, t: number) {
    const { ctx, reduceMotion } = scene;
    const long = Math.hypot(aim.direction.x, aim.direction.y) || 1;
    const dir = { x: aim.direction.x / long, y: aim.direction.y / long };
    // Far enough to leave the screen from any corner.
    const travelled = 2.4 * smooth(t, 0, reduceMotion ? 1 : 0.6);
    const trail = Math.min(travelled, 0.9);
    const fade = 1 - smooth(t, 0.6, 1);
    const head = { x: orb.x + dir.x * travelled, y: orb.y + dir.y * travelled };
    const tail = { x: head.x - dir.x * trail, y: head.y - dir.y * trail };

    for (const [colour, width, alpha] of [["#12c890", 0.05, 0.35], ["#9dffdb", 0.026, 0.6], ["#ffffff", 0.01, 1]] as const) {
      ctx.globalAlpha = fade * alpha;
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(tail.x, tail.y);
      ctx.lineTo(head.x - dir.y * width, head.y + dir.x * width);
      ctx.lineTo(head.x + dir.y * width, head.y - dir.x * width);
      ctx.fill();
    }
    glow(ctx, light, head, 0.16, fade);

    // A ring at the fingertip, like a muzzle flash.
    ctx.globalAlpha = 1 - smooth(t, 0, 0.6);
    ctx.strokeStyle = "#c8ffe9";
    ctx.lineWidth = 0.006;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.size * (0.2 + smooth(t, 0, 0.6) * 1.1), 0, TAU);
    ctx.stroke();
  }

  return function draw(scene: Scene, gesture: ChargeGesture<FingerAim>) {
    const { ctx, now, dt } = scene;
    followCharge(orb, gesture, dt);
    const charge = smooth(chargeLevel(gesture, CONFIG, now));

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    if (gesture.state === "blast" && gesture.aim) {
      const t = clamp((now - gesture.since) / CONFIG.blastMs);
      shot(scene, gesture.aim, t);
      blastFlash(scene, t, "#d8fff0", 0.15);
    } else if (orb.level > 0.01) {
      const radius = orb.size * (0.15 + charge * 0.2);
      particles(scene, light, orb, orb.size * 0.5, orb.level * 0.9, true);
      glow(ctx, light, orb, radius * 1.8, orb.level);
      star(scene, orb, radius * (2 + Math.sin(now / 150) * 0.25), orb.level, now / 1500);
    }
    ctx.restore();
  };
}
