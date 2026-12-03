// The fastest speed a car can hold at every metre of a track: limited by grip in corners (v = sqrt(mu g R)), by its
// brakes before them (a backward pass) and by its engine after them (a forward pass). Rivals drive to this profile and
// the brake boards are placed where it starts to fall.
import { SAMPLE_STEP } from '../track/spline-track.js';

const G = 9.81;

export function cornerLimit(curvature, grip, topSpeed) {
  const k = Math.abs(curvature);
  if (k < 1e-5) return topSpeed;
  return Math.min(topSpeed, Math.sqrt((grip * G) / k));
}

/** @param {{samples:{curvature:number}[]}} track @param {{grip:number, topSpeed:number, accel:number, brake:number}} car */
export function buildSpeedProfile(track, car) {
  const n = track.samples.length;
  // Smooth curvature a little so one noisy sample does not make a phantom corner.
  const k = track.samples.map((_, i) => {
    let sum = 0;
    for (let d = -2; d <= 2; d++) sum += Math.abs(track.samples[(i + d + n) % n].curvature);
    return sum / 5;
  });
  const v = k.map((c) => cornerLimit(c, car.grip, car.topSpeed));
  const ds = SAMPLE_STEP;
  // Two laps of each pass so the start/finish wrap settles.
  for (let lap = 0; lap < 2; lap++) {
    for (let i = n - 1; i >= 0; i--) {
      const next = v[(i + 1) % n];
      v[i] = Math.min(v[i], Math.sqrt(next * next + 2 * car.brake * ds));
    }
  }
  const forward = v.slice();
  for (let lap = 0; lap < 2; lap++) {
    for (let i = 0; i < n; i++) {
      const prev = forward[(i - 1 + n) % n];
      forward[i] = Math.min(forward[i], Math.sqrt(prev * prev + 2 * car.accel * ds));
    }
  }
  // Forward-limited speeds still respect braking because they only ever go lower.
  return forward;
}
