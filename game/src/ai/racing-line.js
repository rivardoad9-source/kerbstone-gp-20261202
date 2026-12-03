// The racing line as a side offset at every sample: wide on the way in, clipping the inside at the apex, wide again on
// the exit. Built by pushing toward the inside of each bend (by curvature) and smoothing that over 70 m, so the line
// starts to move across before the corner begins.
export function buildRacingLine(track) {
  const { samples, width } = track;
  const n = samples.length;
  const half = width / 2 - 1.6;
  const raw = samples.map((p) => Math.sign(p.curvature) * Math.min(1, Math.abs(p.curvature) * 70));
  // Wide-before-apex: subtract a smoothed, forward-shifted copy so entry and exit swing to the outside.
  const smooth = (arr, w) => arr.map((_, i) => {
    let sum = 0;
    for (let d = -w; d <= w; d++) sum += arr[(i + d + n) % n];
    return sum / (2 * w + 1);
  });
  const inside = smooth(raw, 6);
  const broad = smooth(raw, 26);
  return inside.map((v, i) => Math.max(-1, Math.min(1, v * 1.6 - broad[i] * 0.9)) * half);
}
