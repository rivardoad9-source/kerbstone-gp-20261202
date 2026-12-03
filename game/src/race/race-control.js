// Race control: the start lights, lap counting and the running order.
// A lap counts only when the car crosses the line after passing both checkpoints (a third and two thirds round), so
// reversing over the line or cutting back across it never scores.
export function createLapCounter(length) {
  let prev = null;
  let cp1 = false;
  let cp2 = false;
  return {
    laps: 0,
    /** Feed the car's distance along the track; returns true on the step a lap completes. */
    update(s) {
      let done = false;
      if (s > length * 0.25 && s < length * 0.5) cp1 = true;
      if (cp1 && s > length * 0.55 && s < length * 0.8) cp2 = true;
      if (prev !== null && prev > length * 0.75 && s < length * 0.25) {
        if (cp1 && cp2) {
          this.laps += 1;
          done = true;
        }
        cp1 = false;
        cp2 = false;
      }
      prev = s;
      return done;
    },
    /** Total distance raced, counting a grid slot behind the line as negative. */
    progress(s) {
      const behindLine = !cp1 && s > length * 0.75;
      return this.laps * length + (behindLine ? s - length : s);
    },
  };
}

/** Five red lights, one every LIGHT_STEP seconds, then a seeded pause before they all go out. */
export const LIGHT_STEP = 0.7;
export function createStartLights(random) {
  const hold = 0.35 + random() * 0.8;
  const outAt = LIGHT_STEP * 5 + hold;
  return {
    outAt,
    lit(t) {
      if (t >= outAt) return 0;
      return Math.min(5, Math.floor(t / LIGHT_STEP) + (t >= LIGHT_STEP * 0.0 ? 1 : 0));
    },
    isOut(t) {
      return t >= outAt;
    },
  };
}

/** Running order: finishers by finish time, then everyone else by distance raced. */
export function runningOrder(entrants) {
  return [...entrants].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
}
