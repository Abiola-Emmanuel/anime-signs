/** Fake hands and a clock for the gesture tests. */
const STEP = 80; // about 12 tracking results per second, like a slow laptop

/** An open hand pointing up, unless told otherwise. */
export function hand(id, { x = 0, y = 0.6, size = 0.15, fingers = [1.35, 1.35, 1.35, 1.35], tip = { x: 0, y: 0.35 }, ...rest } = {}) {
  const points = Array.from({ length: 21 }, () => ({ x, y }));
  points[8] = points[12] = tip;
  return {
    id, points, palm: { x, y }, top: y - size * 1.8, size, fingers, openness: Math.min(...fingers),
    up: 1, spread: 1.2, thumbOut: 0.7, ...rest,
  };
}

export function player({ gesture, update }) {
  let now = 1000;
  const states = [gesture.state];
  /** One tracking result per item in `frames`. */
  const feed = (...frames) => {
    for (const hands of frames) {
      now += STEP;
      update(hands, now);
      if (states.at(-1) !== gesture.state) states.push(gesture.state);
    }
  };
  /** The same hands for `ms`, or until the gesture reaches a state. */
  const hold = (hands, ms, until) => {
    for (let t = 0; t < ms && gesture.state !== until; t += STEP) feed(hands);
  };
  return { gesture, states, feed, hold };
}
