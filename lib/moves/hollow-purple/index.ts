import type { Move } from "../move";
import { createEffect } from "./effect";
import { createGesture } from "./gesture";

export function createHollowPurple(): Move {
  const { gesture, update } = createGesture();
  const drawEffect = createEffect();
  return {
    get state() {
      return gesture.state;
    },
    get step() {
      const { state, orbs } = gesture;
      if (state === "idle") return 0;
      if (state === "charging") return orbs.blue && orbs.red ? 1 : 0;
      return state === "merging" || state === "ready" ? 2 : 3;
    },
    update,
    draw: (scene) => drawEffect(scene, gesture),
  };
}
