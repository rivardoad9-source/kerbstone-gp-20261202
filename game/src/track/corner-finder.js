// Finds the corners of a track from its curvature and gives each its apex, direction, recommended apex speed and
// three brake boards (3-2-1). Board 2 stands where the speed profile starts to fall: brake there and you arrive at the
// apex at the right speed. Boards 3 and 1 bracket that point, so the window between them is a "clean" brake.
import { SAMPLE_STEP } from './spline-track.js';

const MIN_CURVATURE = 1 / 140; // radius under 140 m counts as a corner
const MIN_TURN_RADIANS = (22 * Math.PI) / 180;
const BOARD_SPACING = 35; // metres between boards

export function findCorners(track, profile) {
  const { samples, length } = track;
  const n = samples.length;
  const smooth = samples.map((_, i) => {
    let sum = 0;
    for (let d = -3; d <= 3; d++) sum += samples[(i + d + n) % n].curvature;
    return sum / 7;
  });
  // Start the scan on a straight-ish sample so no corner is split by the wrap.
  let start = 0;
  for (let i = 0; i < n; i++) if (Math.abs(smooth[i]) < Math.abs(smooth[start])) start = i;
  const ranges = [];
  let open = null;
  for (let k = 0; k < n; k++) {
    const i = (start + k) % n;
    const bending = Math.abs(smooth[i]) > MIN_CURVATURE;
    const sameSide = open && Math.sign(smooth[i]) === open.sign;
    if (bending && (!open || sameSide)) {
      if (!open) open = { from: k, to: k, sign: Math.sign(smooth[i]) };
      else open.to = k;
    } else if (open && k - open.to > 22) {
      ranges.push(open);
      open = bending ? { from: k, to: k, sign: Math.sign(smooth[i]) } : null;
    } else if (bending && open && !sameSide) {
      ranges.push(open);
      open = { from: k, to: k, sign: Math.sign(smooth[i]) };
    }
  }
  if (open) ranges.push(open);

  const corners = [];
  for (const r of ranges) {
    let turn = 0;
    let apexK = r.from;
    for (let k = r.from; k <= r.to; k++) {
      const i = (start + k) % n;
      turn += smooth[i] * SAMPLE_STEP;
      if (profile[i] < profile[(start + apexK) % n]) apexK = k;
    }
    if (Math.abs(turn) < MIN_TURN_RADIANS) continue;
    const apex = (start + apexK) % n;
    const entry = (start + r.from) % n;
    const exit = (start + r.to) % n;
    // Walk back from the apex while the profile keeps rising: that is where braking must begin.
    let b = apex;
    let steps = 0;
    while (steps < n / 3) {
      const prev = (b - 1 + n) % n;
      if (profile[prev] <= profile[b] + 0.05) break;
      b = prev;
      steps++;
    }
    const brakeToApex = Math.max(steps * SAMPLE_STEP, 30);
    const boards = [brakeToApex + BOARD_SPACING, brakeToApex, Math.max(brakeToApex - BOARD_SPACING, 12)].map((toApex) => {
      const s = (((samples[apex].s - toApex) % length) + length) % length;
      return { toApex, s, label: String(Math.round(toApex / 10) * 10) };
    });
    corners.push({
      dir: turn > 0 ? 'R' : 'L',
      turnDegrees: Math.round((Math.abs(turn) * 180) / Math.PI),
      apexS: samples[apex].s,
      entryS: samples[entry].s,
      exitS: samples[exit].s,
      apexSpeed: profile[apex],
      apexIndex: apex,
      radius: Math.round(1 / Math.max(Math.abs(smooth[apex]), 1e-4)),
      boards,
      brakeNeeded: brakeToApex > 30 || profile[apex] < Math.max(...profile) * 0.9,
    });
  }
  corners.sort((a, b) => a.apexS - b.apexS);
  const names = track.spec?.corners ?? [];
  corners.forEach((c, i) => {
    c.number = i + 1;
    c.name = names[i] ?? `Turn ${i + 1}`;
  });
  return corners;
}
