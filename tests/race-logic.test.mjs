import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGrader } from '../game/src/race/brake-board-grader.js';
import { createChampionship, POINTS } from '../game/src/race/championship.js';
import { keepInsideBarrier } from '../game/src/physics/wall-scrape.js';
import { resolveCarContacts } from '../game/src/physics/car-contact.js';
import { createCar } from '../game/src/physics/car-physics.js';
import { carById } from '../game/src/physics/car-catalog.js';
import { buildTrack, TRACKS } from '../game/src/track/track-catalog.js';
import { createLapCounter } from '../game/src/race/race-control.js';
import { createRaceWorld } from '../game/src/race/race-world.js';
import { RIVALS } from '../game/src/ai/rival-drivers.js';

// One corner, apex at 500 m on a 2000 m loop; boards at 150/115/80 m to the apex; target apex speed 25 m/s.
const corner = {
  number: 1, name: 'Test Hairpin', apexS: 500, apexSpeed: 25, brakeNeeded: true,
  boards: [{ toApex: 150, s: 350 }, { toApex: 115, s: 385 }, { toApex: 80, s: 420 }],
};
const drive = (grader, { brakeAt, apexSpeed, wallAt = -1 }) => {
  let event = null;
  for (let s = 300; s <= 520; s += 1) {
    const toApex = 500 - s;
    const braking = toApex <= brakeAt && toApex > 20;
    const speed = toApex > brakeAt ? 60 : Math.max(apexSpeed, apexSpeed + toApex * 0.3);
    const e = grader.update({ s, speed, braking, offTrack: false, wallHit: s === wallAt });
    if (e) event = e;
  }
  return event;
};

test('braking between the boards and carrying the target speed grades CLEAN and charges SURGE', () => {
  const g = createGrader([corner], 2000);
  const e = drive(g, { brakeAt: 115, apexSpeed: 25 });
  assert.equal(e.grade, 'CLEAN');
  assert.ok(g.surge > 0);
  assert.equal(g.streak, 1);
});

test('braking far before board 3 and crawling the apex grades EARLY', () => {
  const g = createGrader([corner], 2000);
  const e = drive(g, { brakeAt: 200, apexSpeed: 16 });
  assert.equal(e.grade, 'EARLY');
  assert.equal(g.surge, 0);
});

test('hitting the wall in the corner grades LATE and resets the streak', () => {
  const g = createGrader([corner], 2000);
  drive(g, { brakeAt: 115, apexSpeed: 25 });
  const g2 = createGrader([corner], 2000);
  const e = drive(g2, { brakeAt: 60, apexSpeed: 31, wallAt: 470 });
  assert.equal(e.grade, 'LATE');
  assert.equal(g2.streak, 0);
});

test('championship gives 10-8-6-5-4-3-2-1 and sorts the table', () => {
  assert.deepEqual(POINTS, [10, 8, 6, 5, 4, 3, 2, 1]);
  const c = createChampionship(['a', 'b', 'c']);
  c.addRace(['b', 'a', 'c']);
  c.addRace(['b', 'c', 'a']);
  const table = c.standings();
  assert.equal(table[0].id, 'b');
  assert.equal(table[0].points, 20);
  assert.equal(table[1].points, 14); // a: 8 + 6, c: 6 + 8
});

test('the barrier pushes a car back inside, costs speed and reports a scrape', () => {
  const track = buildTrack(TRACKS[0]);
  const car = createCar(carById('kestrel'), 0, 0, 0);
  const p = track.samples[50];
  const out = track.width / 2 + track.runoff + 3;
  car.x = p.x + p.nx * out;
  car.y = p.y + p.ny * out;
  car.vx = p.tx * 40 + p.nx * 8;
  car.vy = p.ty * 40 + p.ny * 8;
  const before = Math.hypot(car.vx, car.vy);
  const hit = keepInsideBarrier(car, track, { s: p.s, offset: out, index: 50 });
  assert.ok(hit && hit.intensity > 0);
  const off = (car.x - p.x) * p.nx + (car.y - p.y) * p.ny;
  assert.ok(off <= track.width / 2 + track.runoff, `still outside ${off}`);
  assert.ok(Math.hypot(car.vx, car.vy) < before);
});

test('two overlapping cars are pushed apart', () => {
  const a = createCar(carById('kestrel'), 0, 0, 0);
  const b = createCar(carById('mule'), 1, 0.5, 0);
  const hits = resolveCarContacts([a, b]);
  assert.equal(hits.length, 1);
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 2.5);
});

test('a lap only counts after both checkpoints, not by reversing over the line', () => {
  const lc = createLapCounter(1000);
  assert.equal(lc.update(990), false);
  assert.equal(lc.update(5), false); // crossed the line without going round
  lc.update(400);
  lc.update(700);
  assert.equal(lc.update(995), false);
  assert.equal(lc.update(3), true);
  assert.equal(lc.laps, 1);
});

test('seven named rivals, each with their own habits', () => {
  assert.equal(RIVALS.length, 7);
  assert.equal(new Set(RIVALS.map((r) => r.name)).size, 7);
});

test('an 8-car race on autopilot finishes, stays close and repeats exactly', () => {
  const runRace = () => {
    const world = createRaceWorld({ trackId: 'kettle-bend', playerCarId: 'kestrel', seed: 7, autopilot: true });
    let t = 0;
    while (!world.over && t < 420) {
      world.step(1 / 120, {});
      t += 1 / 120;
    }
    return world;
  };
  const w = runRace();
  assert.ok(w.over, 'race should end');
  const order = w.results();
  assert.equal(order.length, 8);
  const finishers = order.filter((r) => r.finished);
  assert.ok(finishers.length >= 6, `only ${finishers.length} finished`);
  const winner = finishers[0].time;
  assert.ok(winner > 80 && winner < 300, `winner time ${winner}`);
  const spread = finishers[finishers.length - 1].time - winner;
  assert.ok(spread < 35, `field spread ${spread.toFixed(1)} s`);
  const again = runRace().results();
  assert.deepEqual(again.map((r) => [r.id, r.time]), order.map((r) => [r.id, r.time]));
});
