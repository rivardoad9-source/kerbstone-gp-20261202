// Feel you can see without sound: black skid marks that stay on the tarmac (brown ruts on the grass), tyre smoke from a
// slide, orange sparks off the tyre-wall, dust kicked off the runoff and confetti at the finish.
const MAX_MARKS = 7000;
const MAX_PARTS = 900;

export function createFx() {
  return { marks: [], parts: [], lastRear: new Map() };
}

function rearWheels(car) {
  const c = Math.cos(car.heading);
  const s = Math.sin(car.heading);
  const back = -car.spec.length / 2 + 0.8;
  const side = car.spec.widthM / 2 - 0.3;
  return [
    [car.x + c * back - s * side, car.y + s * back + c * side],
    [car.x + c * back + s * side, car.y + s * back - c * side],
  ];
}

/** Lay marks and spawn particles for every car this step, and react to the world's events. */
export function updateFx(fx, world, dt, random = Math.random) {
  for (const e of world.entrants) {
    const car = e.car;
    const wheelsNow = rearWheels(car);
    const prev = fx.lastRear.get(e.id);
    const hardBrake = car.braking && car.forwardSpeed > 18 && (e.input?.brake ?? 0) > 0.6;
    const marking = car.sliding || Math.abs(car.driftAngle) > 0.12 || hardBrake || (e.surface === 'grass' && car.speed > 8);
    if (prev && marking) {
      const grass = e.surface === 'grass';
      const alpha = grass ? 0.35 : Math.min(0.5, 0.18 + Math.abs(car.slip) * 0.04);
      for (let w = 0; w < 2; w++) {
        fx.marks.push({ x1: prev[w][0], y1: prev[w][1], x2: wheelsNow[w][0], y2: wheelsNow[w][1], a: alpha, grass });
      }
      if (fx.marks.length > MAX_MARKS) fx.marks.splice(0, fx.marks.length - MAX_MARKS);
      if (!grass && Math.abs(car.driftAngle) > 0.3 && random() < 0.2) {
        const [wx, wy] = wheelsNow[random() < 0.5 ? 0 : 1];
        fx.parts.push({ kind: 'smoke', x: wx, y: wy, vx: car.vx * 0.15 + (random() - 0.5) * 2, vy: car.vy * 0.15 + (random() - 0.5) * 2, life: 1.1, max: 1.1, r: 1.0 + random() });
      }
      if (grass && random() < 0.5) {
        fx.parts.push({ kind: 'dust', x: wheelsNow[0][0], y: wheelsNow[0][1], vx: -car.vx * 0.1, vy: -car.vy * 0.1, life: 0.8, max: 0.8, r: 1.2 });
      }
    }
    fx.lastRear.set(e.id, wheelsNow);
  }
  for (const ev of world.events) {
    if (ev.type === 'scrape' && ev.intensity > 0.5) {
      const n = Math.min(14, 3 + Math.floor(ev.intensity * 1.5));
      for (let i = 0; i < n; i++) {
        const car = ev.entrant.car;
        fx.parts.push({
          kind: 'spark', x: ev.x, y: ev.y,
          vx: car.vx * 0.5 - ev.nx * (4 + random() * 10) + (random() - 0.5) * 12,
          vy: car.vy * 0.5 - ev.ny * (4 + random() * 10) + (random() - 0.5) * 12,
          life: 0.35 + random() * 0.3, max: 0.6, r: 0.25,
        });
      }
    }
    if (ev.type === 'contact' && ev.intensity > 2) {
      for (let i = 0; i < 8; i++) {
        fx.parts.push({ kind: 'spark', x: ev.x, y: ev.y, vx: (random() - 0.5) * 18, vy: (random() - 0.5) * 18, life: 0.4, max: 0.4, r: 0.22 });
      }
    }
    if (ev.type === 'finish' && ev.entrant.isPlayer) {
      for (let i = 0; i < 160; i++) {
        const car = ev.entrant.car;
        fx.parts.push({ kind: 'confetti', x: car.x + (random() - 0.5) * 30, y: car.y + (random() - 0.5) * 30, vx: (random() - 0.5) * 8, vy: (random() - 0.5) * 8, life: 2.5, max: 2.5, r: 0.5, hue: Math.floor(random() * 5) });
      }
    }
  }
  for (const p of fx.parts) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const drag = p.kind === 'spark' ? 2 : 1.2;
    p.vx *= Math.exp(-drag * dt);
    p.vy *= Math.exp(-drag * dt);
    p.life -= dt;
  }
  fx.parts = fx.parts.filter((p) => p.life > 0);
  if (fx.parts.length > MAX_PARTS) fx.parts.splice(0, fx.parts.length - MAX_PARTS);
}

export function drawSkidMarks(ctx, fx) {
  ctx.lineCap = 'round';
  ctx.lineWidth = 0.42;
  for (const m of fx.marks) {
    ctx.strokeStyle = m.grass ? `rgba(80,55,25,${m.a})` : `rgba(12,12,14,${m.a})`;
    ctx.beginPath();
    ctx.moveTo(m.x1, m.y1);
    ctx.lineTo(m.x2, m.y2);
    ctx.stroke();
  }
}

const CONFETTI = ['#e8412c', '#f5b301', '#2f6fdf', '#1f8a5b', '#ffffff'];

export function drawParticles(ctx, fx) {
  for (const p of fx.parts) {
    const k = p.life / p.max;
    if (p.kind === 'smoke') {
      ctx.fillStyle = `rgba(235,235,235,${0.26 * k})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (1.8 - k * 0.8), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'dust') {
      ctx.fillStyle = `rgba(160,130,80,${0.35 * k})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (2 - k), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.strokeStyle = `rgba(255,${180 + Math.floor(70 * k)},60,${k})`;
      ctx.lineWidth = 0.25;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
      ctx.stroke();
    } else if (p.kind === 'confetti') {
      ctx.fillStyle = CONFETTI[p.hue];
      ctx.fillRect(p.x, p.y, 0.7, 0.4);
    }
  }
}
