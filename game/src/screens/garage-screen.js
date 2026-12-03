// The garage: pick one of 8 cars (silhouette, numbers, what it is good at) and a circuit from the 4 cups, then a single
// race or the whole cup. Every card is a mouse target; arrows, Tab and Enter work too.
import { CARS } from '../physics/car-catalog.js';
import { CUPS, TRACKS, buildTrack, trackById } from '../track/track-catalog.js';
import { drawCarBadge } from '../render/car-sprites.js';
import { buildMinimap } from '../hud/minimap.js';
import { RIVALS } from '../ai/rival-drivers.js';

const INK = '#f4f1e8';
const MUTED = '#a9b0bf';

function text(ctx, s, x, y, size, color = INK, weight = 'bold', align = 'left') {
  ctx.font = `${weight} ${size}px system-ui, "Segoe UI", sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

export function createGarage() {
  const thumbs = new Map(TRACKS.map((t) => [t.id, buildMinimap(buildTrack(t), 104, 66, 6)]));
  return { car: 0, cup: 0, track: 0, mouseSteer: false, thumbs, hits: [] };
}

const STATS = [
  ['TOP', (c) => (c.topSpeed - 55) / 22],
  ['ACCEL', (c) => (c.accel - 7) / 6],
  ['GRIP', (c) => (c.grip - 0.95) / 0.55],
  ['BRAKE', (c) => (c.brake - 11) / 9],
  ['DRIFT', (c) => (0.6 - c.handbrakeGrip) / 0.3],
];

export function drawGarage(ctx, g, W, H, time) {
  g.hits = [];
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#151a27');
  bg.addColorStop(1, '#0c0f17');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  // A kerb stripe across the top.
  for (let x = 0; x < W; x += 40) {
    ctx.fillStyle = (x / 40) % 2 ? '#f6f1e6' : '#d1372c';
    ctx.fillRect(x, 0, 40, 10);
  }
  text(ctx, 'KERBSTONE GP', 36, 74, 52, INK, '900');
  text(ctx, 'BRAKE AT THE BOARD · OWN THE APEX', 40, 104, 20, '#ffd23f', '900');
  const cornerTotal = g.cornerTotal ?? 0;
  text(ctx, `8 CARS · 12 CIRCUITS · 4 CUPS · 7 RIVALS · ${cornerTotal} GRADED CORNERS`, W - 36, 74, 17, INK, 'bold', 'right');
  text(ctx, 'Brake between the 3-2-1 boards, carry the target speed: CLEAN corners charge SURGE.', W - 36, 100, 15, MUTED, 'bold', 'right');

  // Cars: 4 x 2 cards.
  text(ctx, 'PICK YOUR CAR', 36, 146, 15, MUTED);
  const cw = 170;
  const ch = 150;
  CARS.forEach((c, i) => {
    const x = 36 + (i % 4) * (cw + 10);
    const y = 158 + Math.floor(i / 4) * (ch + 10);
    const sel = i === g.car;
    ctx.fillStyle = sel ? '#24304a' : '#1a2030';
    ctx.beginPath();
    ctx.roundRect(x, y, cw, ch, 12);
    ctx.fill();
    if (sel) {
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    drawCarBadge(ctx, c, x + cw / 2, y + 36, 13 + (sel ? Math.sin(time * 3) * 0.4 : 0));
    text(ctx, c.name.toUpperCase(), x + 12, y + 76, 17, INK, '900');
    text(ctx, c.silhouette.toUpperCase(), x + cw - 12, y + 76, 11, MUTED, 'bold', 'right');
    STATS.forEach(([label, f], k) => {
      const v = Math.max(0.08, Math.min(1, f(c)));
      const yy = y + 90 + k * 11;
      text(ctx, label, x + 12, yy + 8, 10, MUTED);
      ctx.fillStyle = '#0b0d12';
      ctx.fillRect(x + 58, yy, cw - 70, 7);
      ctx.fillStyle = sel ? '#ffd23f' : '#6b7a99';
      ctx.fillRect(x + 58, yy, (cw - 70) * v, 7);
    });
    g.hits.push({ x, y, w: cw, h: ch, act: () => (g.car = i) });
  });
  const car = CARS[g.car];
  text(ctx, `${car.name.toUpperCase()}: ${car.blurb}`, 36, 500, 15, INK);
  text(ctx, `${Math.round(car.topSpeed * 3.6)} km/h top · ${car.accel} m/s² · grip ${car.grip} · ${car.mass > 1.2 ? 'heavy, shoves rivals' : car.mass < 0.8 ? 'light, gets shoved' : 'mid weight'}`, 36, 522, 14, MUTED);

  // Rivals.
  text(ctx, 'THE FIELD', 36, 560, 15, MUTED);
  RIVALS.forEach((r, i) => {
    const x = 36 + (i % 2) * 350;
    const y = 584 + Math.floor(i / 2) * 26;
    const rc = CARS.find((c) => c.id === r.car);
    ctx.fillStyle = rc.colors[0];
    ctx.fillRect(x, y - 12, 12, 12);
    text(ctx, `${r.name}`, x + 20, y, 15, INK);
    text(ctx, `${rc.name} · ${r.trait}`, x + 150, y, 12, MUTED, 'normal');
  });

  // Circuits: 4 cups x 3.
  const rx = 760;
  text(ctx, 'PICK A CIRCUIT', rx, 146, 15, MUTED);
  CUPS.forEach((cup, ci) => {
    const y = 158 + ci * 128;
    text(ctx, cup.name.toUpperCase(), rx, y + 16, 15, ci === g.cup ? '#ffd23f' : INK, '900');
    text(ctx, cup.blurb, rx + 150, y + 16, 12, MUTED, 'normal');
    cup.tracks.forEach((id, ti) => {
      const x = rx + ti * 164;
      const yy = y + 26;
      const sel = ci === g.cup && ti === g.track;
      const spec = trackById(id);
      ctx.fillStyle = sel ? '#24304a' : '#1a2030';
      ctx.beginPath();
      ctx.roundRect(x, yy, 156, 96, 10);
      ctx.fill();
      if (sel) {
        ctx.strokeStyle = '#ffd23f';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      const mm = g.thumbs.get(id);
      ctx.save();
      ctx.translate(x + 26, yy + 4);
      ctx.strokeStyle = sel ? '#ffd23f' : '#d9d4c7';
      ctx.lineWidth = 3.5;
      ctx.lineJoin = 'round';
      ctx.stroke(mm.path);
      ctx.restore();
      text(ctx, spec.name, x + 10, yy + 86, 13, INK);
      text(ctx, `${(g.lengths?.[id] ?? 0).toFixed(2)} km`, x + 146, yy + 86, 11, MUTED, 'bold', 'right');
      g.hits.push({ x, y: yy, w: 156, h: 96, act: () => { g.cup = ci; g.track = ti; } });
    });
  });

  // Buttons.
  const by = H - 150;
  const button = (x, w, label, sub, act, primary) => {
    ctx.fillStyle = primary ? '#c8102e' : '#24304a';
    ctx.beginPath();
    ctx.roundRect(x, by, w, 62, 12);
    ctx.fill();
    text(ctx, label, x + w / 2, by + 30, 20, '#fff', '900', 'center');
    text(ctx, sub, x + w / 2, by + 50, 12, '#f4d9dc', 'bold', 'center');
    g.hits.push({ x, y: by, w, h: 62, act });
  };
  button(rx, 236, 'SINGLE RACE  ▶', 'ENTER · 3 LAPS · 8 CARS', () => (g.start = 'race'), true);
  button(rx + 248, 236, 'START CUP  ▶', 'C · 3 RACES · POINTS 10-8-6-5-4-3-2-1', () => (g.start = 'cup'), false);
  text(ctx, `MOUSE STEERING: ${g.mouseSteer ? 'ON' : 'OFF'} (click or T)`, rx, by + 88, 13, g.mouseSteer ? '#4ade80' : MUTED);
  g.hits.push({ x: rx, y: by + 72, w: 300, h: 22, act: () => (g.mouseSteer = !g.mouseSteer) });
  text(ctx, '↑/W THROTTLE · ↓/S BRAKE · ←→/AD STEER · SPACE HANDBRAKE · SHIFT SURGE · R RESTART · ESC PAUSE · M MUTE', W / 2, H - 22, 13, MUTED, 'bold', 'center');
}

/** Keyboard and mouse handling for the garage; returns 'race' | 'cup' | null. */
export function handleGarage(g, input) {
  if (input.hit('ArrowRight', 'KeyD')) g.car = (g.car + 1) % CARS.length;
  if (input.hit('ArrowLeft', 'KeyA')) g.car = (g.car + CARS.length - 1) % CARS.length;
  if (input.hit('ArrowDown', 'KeyS')) {
    g.track += 1;
    if (g.track > 2) { g.track = 0; g.cup = (g.cup + 1) % CUPS.length; }
  }
  if (input.hit('ArrowUp', 'KeyW')) {
    g.track -= 1;
    if (g.track < 0) { g.track = 2; g.cup = (g.cup + CUPS.length - 1) % CUPS.length; }
  }
  if (input.hit('KeyT')) g.mouseSteer = !g.mouseSteer;
  let click;
  while ((click = input.takeClick())) {
    for (const h of g.hits) if (click.x >= h.x && click.x <= h.x + h.w && click.y >= h.y && click.y <= h.y + h.h) h.act();
  }
  if (input.hit('Enter')) g.start = 'race';
  if (input.hit('KeyC')) g.start = 'cup';
  const start = g.start ?? null;
  g.start = null;
  return start;
}
