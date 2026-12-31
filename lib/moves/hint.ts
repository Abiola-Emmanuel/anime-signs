import type { Hand } from "../hands";

/** Palm size, as a part of the picture height, above which fingers start to leave the picture. */
const TOO_CLOSE = 0.36;

export function hintFor(needed: 1 | 2, hands: Hand[]) {
  if (hands.some((hand) => hand.size > TOO_CLOSE)) return "Move back a little";
  if (hands.length >= needed) return null;
  return needed === 2 ? "Show both hands" : "Show your hand";
}
