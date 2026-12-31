import type { MoveId } from "./moves/catalogue";

const key = (id: MoveId) => `seen-steps:${id}`;

// Storage can be blocked or full. Then the steps just open again next time.
export function hasSeenSteps(id: MoveId) {
  try {
    return localStorage.getItem(key(id)) !== null;
  } catch {
    return false;
  }
}

export function rememberSteps(id: MoveId) {
  try {
    localStorage.setItem(key(id), "1");
  } catch {}
}
