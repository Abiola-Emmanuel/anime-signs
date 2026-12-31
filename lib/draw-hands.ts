import type { Hand } from "./hands";

// Each path is a line through landmark indices: thumb, index + palm edge, middle, ring, pinky + wrist.
const BONES = [
  [0, 1, 2, 3, 4],
  [0, 5, 6, 7, 8],
  [5, 9, 10, 11, 12],
  [9, 13, 14, 15, 16],
  [13, 17, 18, 19, 20],
  [0, 17],
];

/** Debug skeleton. The context must already be in screen space (see hands.ts). */
export function drawHands(ctx: CanvasRenderingContext2D, hands: Hand[]) {
  ctx.lineWidth = 0.004;
  ctx.strokeStyle = "#22d3ee";
  ctx.fillStyle = "#ffffff";

  for (const { points } of hands) {
    ctx.beginPath();
    for (const [first, ...rest] of BONES) {
      ctx.moveTo(points[first].x, points[first].y);
      for (const i of rest) ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.stroke();

    for (const { x, y } of points) {
      ctx.beginPath();
      ctx.arc(x, y, 0.006, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
