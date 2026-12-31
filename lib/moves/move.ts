import type { Hand } from "../hands";

/** What a move gets to draw one frame. The context is in screen space (see hands.ts). */
export interface Scene {
  ctx: CanvasRenderingContext2D;
  now: number;
  /** Milliseconds since the last frame. */
  dt: number;
  /** Width of the picture; x runs from -width / 2 to width / 2. The height is always 1. */
  width: number;
  reduceMotion: boolean;
  /** Set from 0 to 1 to shake the whole view this frame. */
  shake: number;
}

/** Every move is a folder with a gesture file and an effect file behind this interface. */
export interface Move {
  /** Current state, for the debug label. */
  readonly state: string;
  /** Instruction step to do now, starting at 0. 3 (the number of steps) from the blast until idle. */
  readonly step: number;
  /** Called once per tracking result, also when there are no hands. */
  update(hands: Hand[], now: number): void;
  /** Called once per screen frame. */
  draw(scene: Scene): void;
}
