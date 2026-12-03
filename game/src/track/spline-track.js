// A closed circuit from a handful of control points: a centripetal Catmull-Rom spline resampled every SAMPLE_STEP
// metres, with arc length, unit normals and signed curvature at every sample. Everything else (kerbs, corners, the
// racing line, lap progress) is read from these samples.
export const SAMPLE_STEP = 2;

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

// Uniform Catmull-Rom overshoots (and can loop) where a 20 m edge meets a 500 m one, so long control edges are first
// split into pieces of at most MAX_EDGE metres: straights stay straight and corners keep the radius the points give.
const MAX_EDGE = 55;

function evenControlPoints(points) {
  const out = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const parts = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / MAX_EDGE));
    for (let k = 0; k < parts; k++) out.push([a[0] + ((b[0] - a[0]) * k) / parts, a[1] + ((b[1] - a[1]) * k) / parts]);
  }
  return out;
}

function denseLoop(rawPoints) {
  const points = evenControlPoints(rawPoints);
  const n = points.length;
  const dense = [];
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    const segLen = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const parts = Math.max(8, Math.ceil(segLen / 0.5));
    for (let k = 0; k < parts; k++) dense.push(catmull(p0, p1, p2, p3, k / parts));
  }
  return dense;
}

/**
 * @param {{points:number[][], width:number}} spec control points in metres (closed loop, driving order) and road width.
 * @returns {{samples:{x:number,y:number,s:number,tx:number,ty:number,nx:number,ny:number,curvature:number}[], length:number, width:number}}
 */
/** Box-filter a closed polyline `passes` times over +-half points: sharp control vertices become real arcs. */
function smoothLoop(points, half, passes) {
  let cur = points;
  const n = cur.length;
  for (let p = 0; p < passes; p++) {
    const next = new Array(n);
    let sx = 0;
    let sy = 0;
    for (let d = -half; d <= half; d++) {
      const q = cur[(d + n) % n];
      sx += q[0];
      sy += q[1];
    }
    const w = 2 * half + 1;
    for (let i = 0; i < n; i++) {
      next[i] = [sx / w, sy / w];
      const out = cur[(i - half + n) % n];
      const inn = cur[(i + half + 1) % n];
      sx += inn[0] - out[0];
      sy += inn[1] - out[1];
    }
    cur = next;
  }
  return cur;
}

export function buildSplineTrack(spec) {
  const dense = smoothLoop(denseLoop(spec.points), spec.smoothing ?? 64, 2);
  // Resample by arc length.
  const samples = [];
  let acc = 0;
  let nextAt = 0;
  for (let i = 0; i < dense.length; i++) {
    const a = dense[i];
    const b = dense[(i + 1) % dense.length];
    const seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
    while (nextAt <= acc + seg && seg > 0) {
      const f = (nextAt - acc) / seg;
      samples.push({ x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, s: nextAt });
      nextAt += SAMPLE_STEP;
    }
    acc += seg;
  }
  const length = acc;
  // Drop a last sample that sits on top of the first.
  while (samples.length > 2 && length - samples[samples.length - 1].s < SAMPLE_STEP * 0.5) samples.pop();
  const n = samples.length;
  for (let i = 0; i < n; i++) {
    const a = samples[(i - 1 + n) % n];
    const b = samples[(i + 1) % n];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d = Math.hypot(dx, dy) || 1;
    samples[i].tx = dx / d;
    samples[i].ty = dy / d;
    // Normal points to the driver's right in a y-down screen (x right): rotate the tangent +90 degrees.
    samples[i].nx = -samples[i].ty;
    samples[i].ny = samples[i].tx;
  }
  for (let i = 0; i < n; i++) {
    const a = samples[(i - 2 + n) % n];
    const b = samples[(i + 2) % n];
    let dh = Math.atan2(b.ty, b.tx) - Math.atan2(a.ty, a.tx);
    while (dh > Math.PI) dh -= 2 * Math.PI;
    while (dh < -Math.PI) dh += 2 * Math.PI;
    samples[i].curvature = dh / (SAMPLE_STEP * 4); // radians per metre, + turns right on screen
  }
  return { samples, length, width: spec.width };
}

/** The point, tangent and normal at distance s (wraps around the loop). */
export function pointAt(track, s) {
  const { samples, length } = track;
  const n = samples.length;
  const w = ((s % length) + length) % length;
  const i = Math.min(n - 1, Math.floor(w / SAMPLE_STEP));
  const a = samples[i];
  const b = samples[(i + 1) % n];
  const span = i === n - 1 ? length - a.s : b.s - a.s;
  const f = span > 0 ? (w - a.s) / span : 0;
  return {
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
    tx: a.tx,
    ty: a.ty,
    nx: a.nx,
    ny: a.ny,
    curvature: a.curvature,
    index: i,
  };
}

/**
 * Nearest point of the centreline to (x, y): distance along the track, signed side offset (+ = right of travel) and
 * the sample index. With `hint` (last frame's index) only a window around it is searched, so a car never jumps to a
 * parallel stretch of the same circuit.
 */
export function projectOntoTrack(track, x, y, hint = -1) {
  const { samples } = track;
  const n = samples.length;
  let best = 0;
  let bestD = Infinity;
  const scan = (i) => {
    const p = samples[((i % n) + n) % n];
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = ((i % n) + n) % n;
    }
  };
  if (hint >= 0) for (let k = -30; k <= 30; k++) scan(hint + k);
  else for (let i = 0; i < n; i++) scan(i);
  // Refine between the neighbours of the best sample.
  const p = samples[best];
  const along = (x - p.x) * p.tx + (y - p.y) * p.ty;
  const offset = (x - p.x) * p.nx + (y - p.y) * p.ny;
  const length = track.length;
  const s = (((p.s + along) % length) + length) % length;
  return { s, offset, index: best };
}
