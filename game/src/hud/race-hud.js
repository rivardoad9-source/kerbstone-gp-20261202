// The race HUD. Over the track only small chips sit in the corners (position, lap and times top-left, the map top-right,
// a grade pop-up when you clear a corner); everything else lives in the dashboard strip under the road: the one rule
// and the SURGE bar, the next corner and its brake boards, how the last corner went, the gaps, and the big speedometer.
import { drawMinimap } from './minimap.js';
import { drawStartLights } from './start-lights.js';
import { SURGE_FULL } from '../race/brake-board-grader.js';

export const DASH_H = 124;
const INK = '#f4f1e8';
const MUTED = '#a9b0bf';
const PANEL = 'rgba(14,18,28,0.82)';
const GRADE_COLOURS = { CLEAN: '#4ade80', FLAT: '#7dd3fc', EARLY: '#facc15', LATE: '#f87171' };

export function formatTime(t) {
  if (t === null || t === undefined || !Number.isFinite(t)) return '--:--.--';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

function panel(ctx, x, y, w, h, r = 12, fill = PANEL) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function text(ctx, str, x, y, size, color = INK, weight = 'bold', align = 'left') {
  ctx.font = `${weight} ${size}px system-ui, "Segoe UI", sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

/** Time gap to the car ahead and behind the player, from distance and speed. */
export function playerGaps(world) {
  const order = world.order;
  const i = order.indexOf(world.player);
  const v = Math.max(15, world.player.car.speed);
  const gap = (o) => (o ? (o.progress - world.player.progress) / v : null);
  return { ahead: order[i - 1] ?? null, behind: order[i + 1] ?? null, aheadGap: gap(order[i - 1]), behindGap: gap(order[i + 1]) };
}

export function drawRaceHud(ctx, world, ui, W, H) {
  const p = world.player;
  const viewH = H - DASH_H;
  // Top-left: position and lap.
  panel(ctx, 16, 16, 300, 108);
  const pos = world.positionOf(p);
  text(ctx, 'POS', 32, 46, 16, MUTED);
  text(ctx, `${pos}`, 32, 104, 64, '#ffe14d', '900');
  text(ctx, `/${world.entrants.length}`, 32 + (pos >= 10 ? 74 : 40), 104, 26, INK);
  const lapNow = Math.min(world.totalLaps, p.lapCounter.laps + 1);
  text(ctx, 'LAP', 132, 46, 16, MUTED);
  text(ctx, `${lapNow}`, 132, 104, 64, INK, '900');
  text(ctx, `/${world.totalLaps}`, 172, 104, 26, INK);
  const lapTime = world.phase === 'lights' ? 0 : world.raceTime - p.lapStart;
  text(ctx, formatTime(p.finished ? p.lapTimes.at(-1) : lapTime), 300, 70, 20, INK, 'bold', 'right');
  const best = p.lapTimes.length ? Math.min(...p.lapTimes) : null;
  text(ctx, `BEST ${formatTime(best)}`, 300, 96, 15, MUTED, 'bold', 'right');
  if (lapNow === world.totalLaps && !p.finished && world.phase === 'racing') {
    panel(ctx, 16, 132, 300, 34, 10, 'rgba(200,16,46,0.92)');
    text(ctx, 'FINAL LAP · FLAG NEXT TIME BY', 166, 155, 15, '#fff', '900', 'center');
  }
  // Top-right: the map with the track name.
  const mmX = W - ui.minimap.w - 16;
  panel(ctx, mmX, 16 + ui.minimap.h - 6, ui.minimap.w, 58, 12);
  drawMinimap(ctx, ui.minimap, world, mmX, 16);
  text(ctx, world.spec.name.toUpperCase(), mmX + 14, 16 + ui.minimap.h + 20, 17, INK, '900');
  text(ctx, `${world.track.theme.label.toUpperCase()} CUP · ${(world.track.length / 1000).toFixed(2)} KM · ${world.corners.length} CORNERS`, mmX + 14, 16 + ui.minimap.h + 40, 12, MUTED);

  // The grade pop-up for the corner just taken.
  if (ui.lastGrade && ui.gradeAge < 2.2) {
    const g = ui.lastGrade;
    const a = Math.min(1, (2.2 - ui.gradeAge) * 2);
    ctx.globalAlpha = a;
    const w = 470;
    panel(ctx, (W - w) / 2, 22, w, 62, 14, 'rgba(14,18,28,0.88)');
    text(ctx, `T${g.corner.number} ${g.corner.name.toUpperCase()}`, (W - w) / 2 + 20, 47, 15, MUTED);
    text(ctx, `${g.grade}${g.grade === 'CLEAN' || g.grade === 'FLAT' ? ' APEX' : ' BRAKE'}`, (W - w) / 2 + 20, 75, 26, GRADE_COLOURS[g.grade], '900');
    const right = g.gain > 0 ? `+${g.gain} SURGE${g.streak > 1 ? ` · STREAK x${g.streak}` : ''}` : g.grade === 'LATE' ? 'STREAK LOST' : 'NO SURGE';
    text(ctx, right, (W + w) / 2 - 20, 75, 18, INK, 'bold', 'right');
    ctx.globalAlpha = 1;
  }
  if (p.boostTimer > 0) {
    text(ctx, 'SURGE!', W / 2, viewH - 30, 40, '#7dd3fc', '900', 'center');
  }
  drawStartLights(ctx, world, W);
  drawDashboard(ctx, world, ui, W, H);
}

function drawDashboard(ctx, world, ui, W, H) {
  const y = H - DASH_H;
  const p = world.player;
  ctx.fillStyle = '#10141e';
  ctx.fillRect(0, y, W, DASH_H);
  ctx.fillStyle = '#c8102e';
  ctx.fillRect(0, y, W, 4);
  const pad = 12;
  const cardY = y + 14;
  const cardH = DASH_H - 24;
  const cards = [244, 292, 232, 196];
  let x = pad;
  const card = (w, title, color = MUTED) => {
    panel(ctx, x, cardY, w, cardH, 10, '#1a2030');
    text(ctx, title, x + 14, cardY + 22, 13, color);
    const left = x;
    x += w + 10;
    return left;
  };

  // 1. The rule and SURGE.
  let cx = card(cards[0], 'ONE RULE', '#ffd23f');
  text(ctx, 'BRAKE AT THE BOARD,', cx + 14, cardY + 46, 17, INK, '900');
  text(ctx, 'OWN THE APEX', cx + 14, cardY + 67, 17, INK, '900');
  const surge = world.grader.surge / SURGE_FULL;
  ctx.fillStyle = '#0b0d12';
  ctx.fillRect(cx + 14, cardY + 76, cards[0] - 28, 14);
  ctx.fillStyle = surge >= 1 ? '#7dd3fc' : '#3b82f6';
  ctx.fillRect(cx + 14, cardY + 76, (cards[0] - 28) * surge, 14);
  text(ctx, surge >= 1 ? 'SURGE READY · SHIFT' : `SURGE ${Math.round(surge * 100)}%`, cx + cards[0] - 14, cardY + 22, 13, surge >= 1 ? '#7dd3fc' : INK, 'bold', 'right');

  // 2. The next corner with its boards.
  const next = world.grader.next;
  cx = card(cards[1], 'NEXT CORNER');
  if (next) {
    text(ctx, `T${next.number} ${next.name.toUpperCase()}`, cx + 14, cardY + 46, 17, INK, '900');
    text(ctx, `${next.dir === 'R' ? 'RIGHT' : 'LEFT'} ${next.turnDegrees}° · TARGET ${Math.round(next.apexSpeed * 3.6)} KM/H`, cx + 14, cardY + 66, 14, MUTED);
    const toApex = (((next.apexS - p.proj.s) % world.track.length) + world.track.length) % world.track.length;
    next.boards.forEach((b, i) => {
      const bx = cx + 14 + i * 64;
      const passed = toApex < b.toApex;
      panel(ctx, bx, cardY + 74, 56, 22, 5, passed ? (i === 1 ? '#ffd23f' : '#f4f1e8') : '#2a3142');
      text(ctx, `${3 - i} · ${b.label}m`, bx + 28, cardY + 90, 12, passed ? '#111' : MUTED, 'bold', 'center');
    });
    text(ctx, `${Math.round(toApex)} m`, cx + cards[1] - 14, cardY + 22, 13, INK, 'bold', 'right');
  }

  // 3. How the last corner went.
  const last = world.grader.history.at(-1);
  cx = card(cards[2], 'LAST CORNER');
  if (last) {
    text(ctx, last.grade, cx + 14, cardY + 50, 26, GRADE_COLOURS[last.grade], '900');
    text(ctx, last.gain > 0 ? `+${last.gain}` : '', cx + cards[2] - 14, cardY + 50, 20, INK, '900', 'right');
    text(ctx, last.brakeAt === null ? 'NO BRAKE' : `BRAKED AT ${last.brakeAt} M`, cx + 14, cardY + 72, 13, MUTED);
    text(ctx, `APEX ${Math.round(last.apexSpeed * 3.6)} / ${Math.round(last.targetSpeed * 3.6)} KM/H`, cx + 14, cardY + 90, 13, MUTED);
  } else {
    text(ctx, 'NO CORNER YET', cx + 14, cardY + 50, 17, MUTED);
  }
  const t = world.grader.tally;
  text(ctx, `${t.CLEAN}✓ ${t.EARLY}E ${t.LATE}L`, cx + cards[2] - 14, cardY + 22, 13, MUTED, 'bold', 'right');

  // 4. Gaps.
  const g = playerGaps(world);
  cx = card(cards[3], 'GAPS');
  text(ctx, g.ahead ? `▲ ${g.ahead.tag}  +${g.aheadGap.toFixed(1)}s` : '▲ LEADING', cx + 14, cardY + 50, 18, g.ahead ? '#f87171' : '#4ade80', '900');
  text(ctx, g.behind ? `▼ ${g.behind.tag}  -${Math.abs(g.behindGap).toFixed(1)}s` : '▼ NOBODY', cx + 14, cardY + 78, 18, '#4ade80', '900');

  // 5. Speedometer.
  const sx = x + 8;
  const sw = W - sx - pad;
  panel(ctx, sx, cardY, sw, cardH, 10, '#1a2030');
  const kmh = Math.round(p.car.speed * 3.6);
  const gx = sx + sw - 64;
  const gy = cardY + cardH - 16;
  const frac = Math.min(1, p.car.speed / (p.car.spec.topSpeed * 1.16));
  ctx.lineCap = 'round';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#2a3142';
  ctx.beginPath();
  ctx.arc(gx, gy, 48, Math.PI, 2 * Math.PI);
  ctx.stroke();
  ctx.strokeStyle = p.boostTimer > 0 ? '#7dd3fc' : frac > 0.85 ? '#f87171' : '#ffe14d';
  ctx.beginPath();
  ctx.arc(gx, gy, 48, Math.PI, Math.PI + Math.PI * frac);
  ctx.stroke();
  text(ctx, `G${p.car.gear}`, gx, gy - 6, 18, MUTED, '900', 'center');
  text(ctx, 'SPEED', sx + 14, cardY + 22, 13, MUTED);
  text(ctx, String(kmh), sx + 128, cardY + 78, 60, INK, '900', 'right');
  text(ctx, 'KM/H', sx + 14, cardY + 96, 14, MUTED);
  text(ctx, `TOP ${Math.round(p.topSpeed * 3.6)}`, sx + 128, cardY + 96, 12, MUTED, 'bold', 'right');
}
