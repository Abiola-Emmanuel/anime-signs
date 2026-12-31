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
    update,
    draw: (scene) => drawEffect(scene, gesture),
  };
}
