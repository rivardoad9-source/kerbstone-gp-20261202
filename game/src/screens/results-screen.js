// After the chequered flag: the podium with the top three cars on their steps, the full classification with times,
// gaps and best laps, your corner report (CLEAN / EARLY / LATE, best streak, top speed) and the cup table.
import { drawCarBadge } from '../render/car-sprites.js';
import { carById } from '../physics/car-catalog.js';
import { formatTime } from '../hud/race-hud.js';
import { POINTS } from '../race/championship.js';

const INK = '#f4f1e8';
const MUTED = '#a9b0bf';

function text(ctx, s, x, y, size, color = INK, weight = 'bold', align = 'left') {
  ctx.font = `${weight} ${size}px system-ui, "Segoe UI", sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

export function drawResults(ctx, r, W, H, time) {
  r.hits = [];
  ctx.fillStyle = '#0f131d';
  ctx.fillRect(0, 0, W, H);
  // Chequered band.
  for (let i = 0; i < W / 20; i++) for (let j = 0; j < 2; j++) {
    ctx.fillStyle = (i + j) % 2 ? '#f8f8f8' : '#111';
    ctx.fillRect(i * 20, j * 20, 20, 20);
  }
  const you = r.results.find((x) => x.isPlayer);
  text(ctx, 'CHEQUERED FLAG', 36, 92, 44, INK, '900');
  text(ctx, `${r.trackName.toUpperCase()} · ${r.cupName.toUpperCase()}${r.cupRace ? ` · RACE ${r.cupRace} OF 3` : ''}`, 40, 122, 17, '#ffd23f', '900');
  text(ctx, `YOU FINISHED P${you.position} IN ${formatTime(you.time)}`, W - 36, 92, 26, you.position <= 3 ? '#4ade80' : INK, '900', 'right');
  text(ctx, `BEST LAP ${formatTime(you.bestLap)} · TOP ${Math.round(you.topSpeed * 3.6)} KM/H`, W - 36, 120, 16, MUTED, 'bold', 'right');

  // Podium.
  const steps = [
    { place: 2, x: 60, h: 120, color: '#c0c6d4' },
    { place: 1, x: 220, h: 170, color: '#ffd23f' },
    { place: 3, x: 380, h: 90, color: '#d08a4e' },
  ];
  const baseY = 470;
  for (const st of steps) {
    const res = r.results[st.place - 1];
    if (!res) continue;
    ctx.fillStyle = '#1f2638';
    ctx.fillRect(st.x, baseY - st.h, 150, st.h);
    ctx.fillStyle = st.color;
    ctx.fillRect(st.x, baseY - st.h, 150, 8);
    text(ctx, String(st.place), st.x + 75, baseY - st.h + 70, 54, st.color, '900', 'center');
    const bob = Math.sin(time * 2 + st.place) * 2;
    drawCarBadge(ctx, carById(res.carId), st.x + 75, baseY - st.h - 34 + bob, 15);
    text(ctx, res.isPlayer ? 'YOU' : res.name.split(' ')[0].toUpperCase(), st.x + 75, baseY - st.h - 70, 17, res.isPlayer ? '#ffe14d' : INK, '900', 'center');
    text(ctx, formatTime(res.time), st.x + 75, baseY - 14, 15, MUTED, 'bold', 'center');
  }

  // Classification.
  const tx = 580;
  text(ctx, 'CLASSIFICATION', tx, 170, 15, MUTED);
  const cols = [tx, tx + 46, tx + 250, tx + 380, tx + 500, tx + 610];
  ['P', 'DRIVER', 'CAR', 'TIME / GAP', 'BEST LAP', 'PTS'].forEach((h, i) => text(ctx, h, cols[i], 196, 12, MUTED));
  r.results.forEach((res, i) => {
    const y = 226 + i * 34;
    if (res.isPlayer) {
      ctx.fillStyle = 'rgba(255,225,77,0.14)';
      ctx.fillRect(tx - 10, y - 22, 680, 32);
    }
    const c = carById(res.carId);
    ctx.fillStyle = c.colors[0];
    ctx.fillRect(cols[1] - 14, y - 14, 8, 16);
    text(ctx, String(res.position), cols[0], y, 18, INK, '900');
    text(ctx, res.isPlayer ? 'YOU' : res.name, cols[1], y, 17, res.isPlayer ? '#ffe14d' : INK);
    text(ctx, c.name, cols[2], y, 15, MUTED);
    text(ctx, i === 0 ? formatTime(res.time) : res.finished ? `+${res.gap.toFixed(2)}s` : 'RUNNING', cols[3], y, 15, INK);
    text(ctx, formatTime(res.bestLap), cols[4], y, 15, MUTED);
    text(ctx, String(POINTS[i] ?? 0), cols[5], y, 17, '#ffd23f', '900');
  });

  // Corner report.
  const y0 = 530;
  ctx.fillStyle = '#1a2030';
  ctx.beginPath();
  ctx.roundRect(36, y0, 500, 150, 12);
  ctx.fill();
  text(ctx, 'YOUR CORNERS', 52, y0 + 26, 14, MUTED);
  const t = r.tally;
  [['CLEAN', t.CLEAN, '#4ade80'], ['FLAT', t.FLAT, '#7dd3fc'], ['EARLY', t.EARLY, '#facc15'], ['LATE', t.LATE, '#f87171']].forEach(([k, v, col], i) => {
    text(ctx, String(v), 64 + i * 118, y0 + 82, 44, col, '900');
    text(ctx, k, 64 + i * 118, y0 + 106, 13, MUTED);
  });
  text(ctx, `BEST STREAK x${r.bestStreak} · SURGES FIRED ${r.surges} · WALL SCRAPES ${r.scrapes}`, 52, y0 + 136, 13, INK);

  // Cup table.
  if (r.standings) {
    ctx.fillStyle = '#1a2030';
    ctx.beginPath();
    ctx.roundRect(570, y0, 360, 150, 12);
    ctx.fill();
    text(ctx, `CUP STANDINGS AFTER ${r.cupRace}`, 586, y0 + 26, 14, MUTED);
    r.standings.slice(0, 4).forEach((row, i) => {
      text(ctx, `${i + 1}. ${row.name}`, 586, y0 + 54 + i * 24, 15, row.id === 'you' ? '#ffe14d' : INK);
      text(ctx, `${row.points} pts`, 914, y0 + 54 + i * 24, 15, '#ffd23f', '900', 'right');
    });
  }
  const bx = 950;
  const button = (y, label, act, primary) => {
    ctx.fillStyle = primary ? '#c8102e' : '#24304a';
    ctx.beginPath();
    ctx.roundRect(bx, y, 294, 44, 10);
    ctx.fill();
    text(ctx, label, bx + 147, y + 29, 17, '#fff', '900', 'center');
    r.hits.push({ x: bx, y, w: 294, h: 44, act });
  };
  button(y0, r.nextLabel, () => (r.choice = 'next'), true);
  button(y0 + 53, 'RACE AGAIN  (R)', () => (r.choice = 'again'), false);
  button(y0 + 106, 'GARAGE  (G)', () => (r.choice = 'garage'), false);
}

export function handleResults(r, input) {
  let click;
  while ((click = input.takeClick())) {
    for (const h of r.hits ?? []) if (click.x >= h.x && click.x <= h.x + h.w && click.y >= h.y && click.y <= h.y + h.h) h.act();
  }
  if (input.hit('Enter')) r.choice = 'next';
  if (input.hit('KeyR')) r.choice = 'again';
  if (input.hit('KeyG', 'Escape')) r.choice = 'garage';
  const c = r.choice ?? null;
  r.choice = null;
  return c;
}
