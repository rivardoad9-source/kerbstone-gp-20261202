// Physics runs at a fixed 120 Hz whatever the display rate: same input, same race, and no tunnelling at 250 km/h.
export const STEP_SECONDS = 1 / 120;
const MAX_FRAME_SECONDS = 0.25;

export function createFixedTimestep(step) {
  let carry = 0;
  return {
    /** Feed real elapsed seconds; runs as many whole steps as fit and keeps the rest. Returns the blend 0..1. */
    advance(seconds) {
      carry += Math.min(Math.max(seconds, 0), MAX_FRAME_SECONDS);
      while (carry >= STEP_SECONDS - 1e-9) {
        step(STEP_SECONDS);
        carry -= STEP_SECONDS;
      }
      return carry / STEP_SECONDS;
    },
    reset() {
      carry = 0;
    },
  };
}
