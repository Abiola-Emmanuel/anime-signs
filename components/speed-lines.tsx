/** Thin wedges from outside the picture towards the middle, on a -50 to 50 square. */
const LINES = Array.from({ length: 56 }, (_, i) => {
  const angle = ((i + ((i * 3) % 5) / 8) / 56) * Math.PI * 2;
  const inner = 33 + ((i * 7) % 5) * 3;
  const half = 0.012 + ((i * 5) % 4) * 0.007;
  const point = (a: number, r: number) => `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`;
  return `M${point(angle, inner)}L${point(angle - half, 80)}L${point(angle + half, 80)}Z`;
}).join("");

/** Stretches to fill its box. */
export function SpeedLines({ className }: { className: string }) {
  return (
    <svg viewBox="-50 -50 100 100" preserveAspectRatio="none" className={`absolute inset-0 size-full ${className}`} aria-hidden>
      <path d={LINES} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
