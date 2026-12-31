import { SpeedLines } from "./speed-lines";

/** Back to front, so each finger overlaps the one behind it. The thumb goes under the orb. */
const FINGERS = [
  "M64 152C46 116 48 84 68 56",
  "M76 138C64 90 82 52 118 30",
  "M90 130C84 78 112 42 158 30",
  "M104 132C106 92 132 64 172 60",
  "M104 184C132 210 154 214 184 206",
];
const PALM = "M90 158C78 200 58 250 36 340";

/** A hand cupped around something on its right: black strokes with thinner white ones on top. */
function CuppedHand() {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={PALM} className="stroke-black" strokeWidth={72} />
      {FINGERS.map((d) => (
        <g key={d}>
          <path d={d} className="stroke-black" strokeWidth={30} />
          <path d={d} className="stroke-white" strokeWidth={19} />
        </g>
      ))}
      <path d={PALM} className="stroke-white" strokeWidth={61} />
      {/* Palm creases. */}
      <path d="M78 142C92 148 102 160 104 176M72 164C86 172 90 188 84 204" className="stroke-black" strokeWidth={4} />
    </g>
  );
}

/** Sixteen flat spikes around the orb. */
const GLOW = Array.from({ length: 32 }, (_, i) => {
  const angle = (i / 32) * Math.PI * 2;
  const r = i % 2 ? 50 : 70;
  return `${(200 + Math.cos(angle) * r).toFixed(1)},${(130 + Math.sin(angle) * r).toFixed(1)}`;
}).join(" ");

/** The slanted panel on the start screen: two hands around a purple orb. */
export function StartArt() {
  return (
    <div aria-hidden className="relative min-h-56 w-full flex-1 bg-black [clip-path:polygon(0_3rem,100%_0,100%_calc(100%-3rem),0_100%)]">
      <div className="absolute inset-x-0 inset-y-3 overflow-hidden bg-accent [clip-path:inherit]">
        <SpeedLines className="fill-white" />
        <svg className="absolute inset-x-0 bottom-0 h-40 w-full fill-black">
          <pattern id="halftone" width="16" height="160" patternUnits="userSpaceOnUse">
            {Array.from({ length: 10 }, (_, row) =>
              (row % 2 ? [8] : [0, 16]).map((x) => <circle key={`${row} ${x}`} cx={x} cy={row * 16 + 8} r={0.8 + row * 0.7} />),
            )}
          </pattern>
          <rect width="100%" height="160" fill="url(#halftone)" />
        </svg>
        <svg viewBox="-30 -55 460 320" className="absolute inset-0 size-full overflow-visible">
          <g className="origin-[200px_130px] animate-pulse-orb">
            <polygon points={GLOW} className="fill-white stroke-black" strokeWidth={4} strokeLinejoin="round" />
            <circle cx="200" cy="130" r="40" className="fill-accent stroke-black" strokeWidth={6} />
            <path d="M176 124C178 112 186 104 198 103" fill="none" className="stroke-white" strokeWidth={7} strokeLinecap="round" />
          </g>
          <CuppedHand />
          <g transform="translate(400) scale(-1 1)">
            <CuppedHand />
          </g>
        </svg>
      </div>
    </div>
  );
}
