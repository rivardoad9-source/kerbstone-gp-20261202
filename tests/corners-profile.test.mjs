import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS, CUPS, buildTrack } from '../game/src/track/track-catalog.js';
import { findCorners } from '../game/src/track/corner-finder.js';
import { buildSpeedProfile } from '../game/src/ai/speed-profile.js';

const CAR = { grip: 1.2, topSpeed: 72, accel: 9, brake: 15 };

test('catalog holds 12 tracks in 4 cups of 3, every name unique', () => {
  assert.equal(TRACKS.length, 12);
  assert.equal(CUPS.length, 4);
  for (const cup of CUPS) assert.equal(cup.tracks.length, 3);
  assert.equal(new Set(TRACKS.map((t) => t.name)).size, 12);
});

test('every track is a 1.1-2.6 km loop that never runs onto itself', () => {
  for (const spec of TRACKS) {
    const t = buildTrack(spec);
    assert.ok(t.length > 1100 && t.length < 2600, `${spec.name} length ${t.length.toFixed(0)}`);
    const ss = t.samples;
    let worst = Infinity;
    for (let i = 0; i < ss.length; i += 2) {
      for (let j = i + 2; j < ss.length; j += 2) {
        const along = Math.min(Math.abs(ss[i].s - ss[j].s), t.length - Math.abs(ss[i].s - ss[j].s));
        if (along < 90) continue;
        worst = Math.min(worst, Math.hypot(ss[i].x - ss[j].x, ss[i].y - ss[j].y));
      }
    }
    assert.ok(worst > 44, `${spec.name}: two stretches only ${worst.toFixed(1)} m apart`);
  }
});

test('corner finder finds at least 5 corners with 3 brake boards each, before the apex', () => {
  for (const spec of TRACKS) {
    const t = buildTrack(spec);
    const profile = buildSpeedProfile(t, CAR);
    const corners = findCorners(t, profile);
    assert.ok(corners.length >= 5, `${spec.name}: ${corners.length} corners`);
    for (const c of corners) {
      assert.equal(c.boards.length, 3);
      const d = c.boards.map((b) => b.toApex);
      assert.ok(d[0] > d[1] && d[1] > d[2] && d[2] > 0, `${spec.name} ${c.name} boards ${d}`);
      assert.ok(c.dir === 'L' || c.dir === 'R');
      assert.ok(c.name.length > 0);
    }
  }
});

test('speed profile slows for a hairpin and never asks for more braking than the car has', () => {
  const t = buildTrack(TRACKS[0]);
  const v = buildSpeedProfile(t, CAR);
  const minV = Math.min(...v);
  const maxV = Math.max(...v);
  assert.ok(minV < 30, `slowest ${minV}`);
  assert.ok(maxV > 55, `fastest ${maxV}`);
  const n = v.length;
  for (let i = 0; i < n; i++) {
    const next = v[(i + 1) % n];
    const ds = 2;
    assert.ok(v[i] ** 2 <= next ** 2 + 2 * CAR.brake * ds + 1e-6, `braking too hard at ${i}`);
  }
});
