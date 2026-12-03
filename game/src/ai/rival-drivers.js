// The seven rivals. Each drives the racing line to its own speed profile, with its own habits: how close to the limit
// it runs (pace), where it brakes against the boards (brakeBias, metres: + early, - late), which side it likes to
// pass on (lane) and how wild its line is (wobble). A gentle pack pull keeps the field together for the whole race.
import { SAMPLE_STEP } from '../track/spline-track.js';

export const RIVALS = [
  { id: 'vesna', name: 'Vesna Kroll', tag: 'VKR', car: 'comet', pace: 0.975, brakeBias: -6, lane: 1.2, wobble: 0.3, trait: 'Brakes last, never lifts on kinks' },
  { id: 'teo', name: 'Teo Marangoni', tag: 'TMA', car: 'marlin', pace: 0.965, brakeBias: 0, lane: -1.5, wobble: 0.5, trait: 'Pure power, slides out of hairpins' },
  { id: 'ayu', name: 'Ayu Prameswari', tag: 'APR', car: 'pipit', pace: 0.985, brakeBias: 6, lane: 0.6, wobble: 0.2, trait: 'Tidy apexes, early brakes, late surge' },
  { id: 'bram', name: 'Bram Okonkwo', tag: 'BOK', car: 'mule', pace: 0.955, brakeBias: 4, lane: -2.2, wobble: 0.6, trait: 'Leans on you in the braking zone' },
  { id: 'lin', name: 'Lin Haoyu', tag: 'LHY', car: 'longtail', pace: 0.97, brakeBias: -3, lane: 2, wobble: 0.4, trait: 'Gone on the straights' },
  { id: 'rosa', name: 'Rosa Quill', tag: 'RQU', car: 'sprocket', pace: 0.96, brakeBias: 2, lane: -0.8, wobble: 0.7, trait: 'Cuts the grass when it pays' },
  { id: 'otto', name: 'Otto Brandvold', tag: 'OBR', car: 'brick', pace: 0.95, brakeBias: 8, lane: 1.6, wobble: 0.9, trait: 'Drifts the van everywhere, somehow fast' },
];

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

/**
 * Inputs for one rival this step.
 * @param {{car:any, proj:{s:number,index:number}, rival:any, profile:number[]}} e
 * @param {{samples:any[], length:number}} track
 * @param {number[]} line racing-line offsets per sample
 * @param {number} pull pack pull, 0.95..1.05
 */
export function driveRival(e, track, line, pull, time) {
  const { car, proj, rival, profile } = e;
  const n = track.samples.length;
  const speed = Math.max(0, car.forwardSpeed);
  const lookM = 7 + speed * 0.42;
  const ti = (proj.index + Math.round(lookM / SAMPLE_STEP)) % n;
  const tp = track.samples[ti];
  const laneDrift = rival.lane + Math.sin(time * 0.35 + rival.lane * 3) * rival.wobble + (e.dodge ?? 0);
  const off = line[ti] + laneDrift;
  const half = track.width / 2 - 1.2;
  const clamped = Math.max(-half, Math.min(half, off));
  const tx = tp.x + tp.nx * clamped;
  const ty = tp.y + tp.ny * clamped;
  const want = Math.atan2(ty - car.y, tx - car.x);
  const steer = Math.max(-1, Math.min(1, angleDiff(want, car.heading) * 2.6 - car.driftAngle * 0.6));

  const brakeAhead = Math.max(0, Math.round((10 - rival.brakeBias) / SAMPLE_STEP));
  // Never ask for more than 99% of the grip limit: past it the car slides wide instead of going faster.
  const target = Math.min(profile[(proj.index + brakeAhead) % n], profile[proj.index]) * Math.min(0.99, rival.pace * pull);
  let throttle = 0;
  let brake = 0;
  if (speed < target - 0.4) throttle = 1;
  else if (speed < target + 0.8) throttle = 0.35;
  else brake = Math.min(1, (speed - target) / 5);
  return { throttle, brake, steer, handbrake: false, boost: e.boostTimer > 0 };
}
