// Top-down car physics at 120 Hz. Velocity lives in the world; each step the car turns by its steering, which leaves
// part of the velocity sideways to the new heading, and the tyres can remove at most grip * g of that sideways speed
// per second. Ask for more than the tyres have (too fast for the corner, or the handbrake) and the remainder stays:
// the car slides, leaves skid marks and scrubs speed. That is why braking before a corner is faster than after it.
const G = 9.81;

export const ROAD = { name: 'road', grip: 1, drag: 0, topSpeed: 1 };
export const KERB = { name: 'kerb', grip: 0.92, drag: 0.05, topSpeed: 0.98 };
export const GRASS = { name: 'grass', grip: 0.62, drag: 0.55, topSpeed: 0.6 };

export function createCar(spec, x, y, heading) {
  return {
    spec, x, y, heading, vx: 0, vy: 0,
    speed: 0, forwardSpeed: 0, slip: 0, driftAngle: 0, sliding: false, yawRate: 0,
    gear: 1, rpm: 0.2, boosting: false, throttle: 0, braking: false,
  };
}

/**
 * @param {ReturnType<typeof createCar>} car
 * @param {{throttle?:number, brake?:number, steer?:number, handbrake?:boolean, boost?:boolean}} input
 * @param {{grip:number, drag:number, topSpeed:number}} surface
 */
export function stepCar(car, input, surface, dt) {
  const spec = car.spec;
  const throttle = Math.max(0, Math.min(1, input.throttle ?? 0));
  const brake = Math.max(0, Math.min(1, input.brake ?? 0));
  const steer = Math.max(-1, Math.min(1, input.steer ?? 0));
  const boost = !!input.boost;
  const grassFactor = surface.name === 'grass' ? spec.grass : 1;
  const top = spec.topSpeed * (surface.name === 'grass' ? Math.min(surface.topSpeed, grassFactor + 0.05) : surface.topSpeed) * (boost ? 1.16 : 1);

  let c = Math.cos(car.heading);
  let s = Math.sin(car.heading);
  let vF = car.vx * c + car.vy * s;

  // Engine, brakes, drag along the heading.
  if (throttle > 0 && vF < top) {
    const accel = spec.accel * (boost ? 1.55 : 1) * throttle * Math.max(0, 1 - (vF / top) ** 2);
    vF = Math.min(top, vF + accel * dt);
  }
  if (vF > top) vF = Math.max(top, vF - 18 * dt);
  if (brake > 0) {
    if (vF > 0.5) vF = Math.max(0, vF - spec.brake * brake * dt);
    else vF = Math.max(-9, vF - 5 * brake * dt); // reverse
  }
  const drag = 0.15 + 0.00018 * vF * vF + surface.drag * Math.abs(vF) * (1 - grassFactor + 0.3);
  if (vF > 0) vF = Math.max(0, vF - drag * dt);
  else if (vF < 0) vF = Math.min(0, vF + drag * dt);

  // Steering: full lock is a tight turn at walking pace and a gentle one at 250 km/h.
  const speedAbs = Math.abs(vF);
  const steerScale = Math.min(1, speedAbs / 9) / (1 + speedAbs / 40);
  let yawRate = steer * spec.steer * steerScale * Math.sign(vF || 1);
  if (input.handbrake && speedAbs > 6) yawRate *= 1.35;
  car.heading += yawRate * dt;
  car.yawRate = yawRate;

  // Re-express the world velocity against the new heading: the sideways part is what the tyres must cancel.
  const oldVR = -car.vx * s + car.vy * c;
  c = Math.cos(car.heading);
  s = Math.sin(car.heading);
  const vxF = vF * Math.cos(car.heading - yawRate * dt);
  const vyF = vF * Math.sin(car.heading - yawRate * dt);
  // Velocity after the engine/brake, before grip: forward part along the old heading plus the old sideways part.
  const wx = vxF - oldVR * Math.sin(car.heading - yawRate * dt);
  const wy = vyF + oldVR * Math.cos(car.heading - yawRate * dt);
  let newF = wx * c + wy * s;
  let newR = -wx * s + wy * c;
  const gripLimit = spec.grip * surface.grip * (input.handbrake ? spec.handbrakeGrip : 1) * G * dt;
  car.sliding = Math.abs(newR) > gripLimit * 1.4 && Math.abs(newF) > 5;
  if (Math.abs(newR) <= gripLimit) newR = 0;
  else {
    newR -= Math.sign(newR) * gripLimit;
    // Sliding tyres scrub forward speed too.
    newF -= Math.sign(newF) * Math.min(Math.abs(newF), Math.abs(newR) * 0.9 * dt * 60 * dt);
  }
  car.vx = newF * c - newR * s;
  car.vy = newF * s + newR * c;
  car.x += car.vx * dt;
  car.y += car.vy * dt;

  car.forwardSpeed = newF;
  car.slip = newR;
  car.speed = Math.hypot(car.vx, car.vy);
  car.driftAngle = car.speed > 3 ? Math.atan2(newR, Math.abs(newF)) : 0;
  car.boosting = boost && throttle > 0;
  car.throttle = throttle;
  car.braking = brake > 0.2 && newF > 1;
  // A six-speed box for the HUD and the engine sound.
  const ratio = Math.max(0, newF) / spec.topSpeed;
  car.gear = Math.min(6, 1 + Math.floor(ratio * 6.2));
  const bandLo = (car.gear - 1) / 6.2;
  car.rpm = Math.min(1, 0.25 + 0.75 * ((ratio - bandLo) * 6.2));
  return car;
}
