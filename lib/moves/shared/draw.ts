import { ease, type Point } from "../../hands";
import type { Scene } from "../move";
import type { ChargeGesture } from "./charge";

/** Particles per call of particles(). No move calls it more than twice a frame, so this caps the total. */
const PARTICLES = 45;
/** How quickly drawn positions catch up with the tracked hand. Higher = smoother but laggier. */
const SMOOTH_MS = 70;
export const TAU = Math.PI * 2;

export const clamp = (n: number) => Math.min(1, Math.max(0, n));
/** 0 to 1 with a soft start and end, while t goes from `from` to `to`. */
export const smooth = (t: number, from = 0, to = 1) => {
  const n = clamp((t - from) / (to - from));
  return n * n * (3 - 2 * n);
};
/** Random-looking number from 0 to 1 that is always the same for the same input. */
export const noise = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

/** Pre-drawn glow, much cheaper than shadowBlur. Stops are [position, "r, g, b", alpha]. */
export function makeGlow(stops: [number, string, number][]) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [at, rgb, alpha] of stops) gradient.addColorStop(at, `rgba(${rgb}, ${alpha})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  return canvas;
}

export function glow(ctx: CanvasRenderingContext2D, sprite: HTMLCanvasElement, at: Point, radius: number, alpha: number) {
  if (alpha <= 0.01) return;
  ctx.globalAlpha = clamp(alpha);
  ctx.drawImage(sprite, at.x - radius, at.y - radius, radius * 2, radius * 2);
}

export interface DrawnOrb extends Point {
  size: number;
  /** 0 = invisible, 1 = fully there. */
  level: number;
}

export const newOrb = (): DrawnOrb => ({ x: 0, y: 0, size: 0, level: 0 });

/** Follows the target smoothly, but starts right on it when the orb was invisible. */
export function follow(orb: DrawnOrb, at: Point, size: number, dt: number) {
  const ms = orb.level < 0.02 ? 0.001 : SMOOTH_MS;
  orb.x = ease(orb.x, at.x, dt, ms);
  orb.y = ease(orb.y, at.y, dt, ms);
  orb.size = ease(orb.size, size, dt, ms);
}

/** Same for a hold-and-charge move: follows its aim, and fades in and out with its state. */
export function followCharge(orb: DrawnOrb, gesture: ChargeGesture, dt: number) {
  const on = gesture.state === "charging" || gesture.state === "ready";
  if (on && gesture.aim) follow(orb, gesture.aim.at, gesture.aim.size, dt);
  orb.level = ease(orb.level, on ? 1 : 0, dt, 130);
}

/** Each particle's place follows from the clock, so there is no list to grow or clean up. */
export function particles(
  { ctx, now }: Scene,
  sprite: HTMLCanvasElement,
  at: Point,
  radius: number,
  level: number,
  inwards: boolean,
) {
  for (let i = 0; i < PARTICLES; i++) {
    const turns = now / (700 + (i % 7) * 90) + i * 0.618;
    const age = turns % 1;
    const reach = radius * (0.4 + 2.2 * (inwards ? 1 - age : age));
    const angle = i * 2.4 + Math.floor(turns) * 1.7 + (inwards ? age * 1.8 : age * 0.3);
    const dot = { x: at.x + Math.cos(angle) * reach, y: at.y + Math.sin(angle) * reach };
    glow(ctx, sprite, dot, radius * (0.1 + (i % 4) * 0.03), level * Math.sin(age * Math.PI));
  }
}

/** Darkens the whole camera view a little. */
export function darken({ ctx, width }: Scene, amount: number) {
  ctx.globalAlpha = amount;
  ctx.fillStyle = "#05000c";
  ctx.fillRect(-width / 2, 0, width, 1);
}

/**
 * One single swell of light, up once and down once, with a short shake. t is the blast's
 * progress from 0 to 1. With reduced motion there is no shake and a third of the light.
 */
export function blastFlash(scene: Scene, t: number, colour = "#f1e2ff", strength = 0.9) {
  const { ctx, width, reduceMotion } = scene;
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = smooth(t, 0.2, 0.42) * (1 - smooth(t, 0.42, 1)) * (reduceMotion ? strength / 3 : strength);
  ctx.fillStyle = colour;
  ctx.fillRect(-width / 2, 0, width, 1);
  if (!reduceMotion) scene.shake = (smooth(t, 0.1, 0.35) * (1 - smooth(t, 0.35, 0.8)) * strength) / 0.9;
}
