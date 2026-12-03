import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRandom } from '../game/src/core/seeded-random.js';
import { createFixedTimestep, STEP_SECONDS } from '../game/src/core/fixed-timestep-120hz.js';
import { buildSplineTrack, projectOntoTrack, pointAt } from '../game/src/track/spline-track.js';

test('seeded random repeats the same sequence for the same seed', () => {
  const a = createRandom(42);
  const b = createRandom(42);
  const seqA = [a(), a(), a()];
  const seqB = [b(), b(), b()];
  assert.deepEqual(seqA, seqB);
  assert.ok(seqA.every((v) => v >= 0 && v < 1));
  assert.notDeepEqual(seqA, [createRandom(7)(), 0, 0]);
});

test('fixed timestep runs whole 120 Hz steps and keeps the remainder', () => {
  const steps = [];
  const loop = createFixedTimestep((dt) => steps.push(dt));
  loop.advance(0.02); // 2.4 steps
  assert.equal(steps.length, 2);
  assert.equal(steps[0], STEP_SECONDS);
  loop.advance(0.005); // remainder 0.00333 + 0.005 = 1 more step
  assert.equal(steps.length, 3);
  loop.advance(5); // a stall is clamped, never a spiral of death
  assert.ok(steps.length < 3 + 40);
});

// A 200 m x 100 m rounded rectangle, counter-clockwise.
const box = { points: [[0, 0], [200, 0], [200, 100], [0, 100]], width: 14 };

test('spline track is closed and its length is near the loop perimeter', () => {
  const t = buildSplineTrack(box);
  // A 4-point Catmull-Rom loop bulges past a 600 m rectangle's corners: allow 90-112% of the perimeter.
  assert.ok(t.length > 540 && t.length < 672, `length ${t.length}`);
  const first = t.samples[0];
  const last = t.samples[t.samples.length - 1];
  assert.ok(Math.hypot(first.x - last.x, first.y - last.y) < 5, 'ends meet');
  assert.ok(t.samples.every((s, i) => i === 0 || s.s > t.samples[i - 1].s), 'distance grows');
});

test('projecting a point gives its distance along the track and side offset', () => {
  const t = buildSplineTrack(box);
  const p = pointAt(t, 30);
  const onLine = projectOntoTrack(t, p.x, p.y);
  assert.ok(Math.abs(onLine.s - 30) < 2, `s ${onLine.s}`);
  assert.ok(Math.abs(onLine.offset) < 0.5);
  const side = projectOntoTrack(t, p.x + p.nx * 5, p.y + p.ny * 5);
  assert.ok(Math.abs(side.offset - 5) < 0.5, `offset ${side.offset}`);
});

test('projection with a hint follows a moving car without jumping across the loop', () => {
  const t = buildSplineTrack(box);
  let hint = 0;
  for (let s = 0; s < t.length; s += 7) {
    const p = pointAt(t, s);
    const r = projectOntoTrack(t, p.x, p.y, hint);
    assert.ok(Math.abs(r.s - s) < 2 || Math.abs(r.s - s) > t.length - 2, `s ${s} got ${r.s}`);
    hint = r.index;
  }
});
