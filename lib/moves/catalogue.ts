import type { CSSProperties } from "react";
import { createChidori } from "./chidori";
import { createHollowPurple } from "./hollow-purple";
import { createKamehameha } from "./kamehameha";
import type { Move } from "./move";
import { createRasengan } from "./rasengan";
import { createSpiritGun } from "./spirit-gun";

export type MoveId = "hollow-purple" | "kamehameha" | "rasengan" | "chidori" | "spirit-gun";

export interface MoveInfo {
  id: MoveId;
  /** Slams in when the move is selected. Rename moves here; nothing else depends on it. */
  name: string;
  /** Always three: pose, build up, release. Keep them to about five words. */
  steps: [string, string, string];
  hands: 1 | 2;
  /** The accent colour while this move is selected. */
  colour: string;
  /** For colours too light for white text. */
  blackInk?: true;
  create: () => Move;
}

/** Sets the colours behind bg-accent and text-ink for everything inside. */
export const accentStyle = (move: MoveInfo) =>
  ({ "--accent": move.colour, "--ink": move.blackInk ? "#111111" : "#ffffff" }) as CSSProperties;

/** Every move, in picker order. */
export const MOVES: MoveInfo[] = [
  {
    id: "hollow-purple",
    name: "Hollow Purple",
    steps: ["Open both palms", "Bring them together", "Now push at the camera"],
    hands: 2,
    colour: "#7a1ff2",
    create: createHollowPurple,
  },
  {
    id: "kamehameha",
    name: "Kamehameha",
    steps: ["Hold both hands close", "Keep them there to charge", "Now push at the camera"],
    hands: 2,
    colour: "#2f8dff",
    blackInk: true,
    create: createKamehameha,
  },
  {
    id: "rasengan",
    name: "Rasengan",
    steps: ["Cup one hand, fingers up", "Hold it to spin up", "Now push at the camera"],
    hands: 1,
    colour: "#1c78ea",
    blackInk: true,
    create: createRasengan,
  },
  {
    id: "chidori",
    name: "Chidori",
    steps: ["Spread fingers, point them down", "Hold while lightning builds", "Now thrust at the camera"],
    hands: 1,
    colour: "#ffd23f",
    blackInk: true,
    create: createChidori,
  },
  {
    id: "spirit-gun",
    name: "Spirit Gun",
    steps: ["Finger gun, pointing sideways", "Hold while light gathers", "Now flick your finger up"],
    hands: 1,
    colour: "#0c7a62",
    create: createSpiritGun,
  },
];
