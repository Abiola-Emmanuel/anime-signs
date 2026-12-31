import { createChidori } from "./chidori";
import { createHollowPurple } from "./hollow-purple";
import { createKamehameha } from "./kamehameha";
import type { Move } from "./move";
import { createRasengan } from "./rasengan";
import { createSpiritGun } from "./spirit-gun";

export type MoveId = "hollow-purple" | "kamehameha" | "rasengan" | "chidori" | "spirit-gun";

export interface MoveInfo {
  id: MoveId;
  /** Shown in the picker and on the card. Rename moves here; nothing else depends on it. */
  name: string;
  /** Always three: pose, build up, release. Keep them to about five words. */
  steps: [string, string, string];
  hands: 1 | 2;
  create: () => Move;
}

/** Every move, in picker order. */
export const MOVES: MoveInfo[] = [
  {
    id: "hollow-purple",
    name: "Hollow Purple",
    steps: ["Raise both open palms", "Bring your hands together", "Push at the camera"],
    hands: 2,
    create: createHollowPurple,
  },
  {
    id: "kamehameha",
    name: "Kamehameha",
    steps: ["Hold both hands close", "Keep them there to charge", "Push at the camera"],
    hands: 2,
    create: createKamehameha,
  },
  {
    id: "rasengan",
    name: "Rasengan",
    steps: ["Cup one hand, fingers up", "Hold it to spin up", "Push at the camera"],
    hands: 1,
    create: createRasengan,
  },
  {
    id: "chidori",
    name: "Chidori",
    steps: ["Spread fingers, point them down", "Hold while lightning builds", "Thrust at the camera"],
    hands: 1,
    create: createChidori,
  },
  {
    id: "spirit-gun",
    name: "Spirit Gun",
    steps: ["Finger gun, pointing sideways", "Hold while light gathers", "Flick your finger up"],
    hands: 1,
    create: createSpiritGun,
  },
];
