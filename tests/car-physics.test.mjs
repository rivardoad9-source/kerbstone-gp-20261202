import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARS, carById } from '../game/src/physics/car-catalog.js';
import { createCar, stepCar, ROAD, GRASS } from '../game/src/physics/car-physics.js';

const DT = 1 / 120;
const run = (car, input, surface, seconds) => {
  for (let t = 0; t < seconds; t += DT) stepCar(car, input, surface, DT);
};

test('catalog has 8 cars, each with its own silhouette and handling numbers', () => {
  assert.equal(CARS.length, 8);
  assert.equal(new Set(CARS.map((c) => c.silhouette)).size, 8);
  assert.equal(new Set(CARS.map((c) => `${c.topSpeed}/${c.grip}/${c.accel}`)).size, 8);
});

test('full throttle on tarmac nears top speed and never passes it', () => {
  const spec = carById('kestrel');
  const car = createCar(spec, 0, 0, 0);
  run(car, { throttle: 1 }, ROAD, 25);
  assert.ok(car.speed > spec.topSpeed * 0.9, `speed ${car.speed}`);
  assert.ok(car.speed <= spec.topSpeed + 0.01);
});

test('grass caps the speed well below tarmac', () => {
  const spec = carById('kestrel');
  const car = createCar(spec, 0, 0, 0);
  run(car, { throttle: 1 }, GRASS, 25);
  assert.ok(car.speed < spec.topSpeed * 0.65, `grass speed ${car.speed}`);
});

test('brakes stop the car in about v^2 / 2a', () => {
  const spec = carById('kestrel');
  const car = createCar(spec, 0, 0, 0);
  car.vx = 50;
  const x0 = car.x;
  // Held brakes stop the car, then select reverse: measure where it first stops.
  let t = 0;
  while (car.forwardSpeed > 0.5 || t === 0) {
    stepCar(car, { brake: 1 }, ROAD, DT);
    t += DT;
    assert.ok(t < 6, `still moving ${car.speed}`);
  }
  const dist = car.x - x0;
  assert.ok(dist < (50 * 50) / (2 * spec.brake) * 1.3, `stopping distance ${dist}`);
});

test('full lock at high speed slides; the same lock at low speed grips', () => {
  const spec = carById('kestrel');
  const fast = createCar(spec, 0, 0, 0);
  fast.vx = 55;
  let slid = false;
  for (let t = 0; t < 1; t += DT) {
    stepCar(fast, { throttle: 1, steer: 1 }, ROAD, DT);
    slid ||= fast.sliding;
  }
  assert.ok(slid, 'fast car should slide');
  const slow = createCar(spec, 0, 0, 0);
  slow.vx = 7; // about 25 km/h
  let slowSlid = false;
  for (let t = 0; t < 1; t += DT) {
    stepCar(slow, { throttle: 0, steer: 1 }, ROAD, DT); // coasting, so it stays slow
    slowSlid ||= slow.sliding;
  }
  assert.ok(!slowSlid, 'slow car should grip');
});

test('handbrake breaks traction into a drift at medium speed', () => {
  const car = createCar(carById('brick'), 0, 0, 0);
  car.vx = 28;
  let maxAngle = 0;
  for (let t = 0; t < 0.8; t += DT) {
    stepCar(car, { throttle: 0.6, steer: 1, handbrake: true }, ROAD, DT);
    maxAngle = Math.max(maxAngle, Math.abs(car.driftAngle));
  }
  assert.ok(maxAngle > 0.2, `drift angle ${maxAngle}`);
});

test('physics is deterministic for the same inputs', () => {
  const a = createCar(CARS[3], 0, 0, 0.3);
  const b = createCar(CARS[3], 0, 0, 0.3);
  for (let i = 0; i < 600; i++) {
    const input = { throttle: 1, steer: Math.sin(i / 50), handbrake: i % 200 < 20 };
    stepCar(a, input, ROAD, DT);
    stepCar(b, input, ROAD, DT);
  }
  assert.deepEqual([a.x, a.y, a.heading], [b.x, b.y, b.heading]);
});
