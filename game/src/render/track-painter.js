// Paints a circuit from its samples: mown ground, runoff, tyre-wall, tarmac with edge lines, red-and-white kerbs on
// every corner, the chequered start/finish line under its gantry, the grid boxes, the 3-2-1 brake boards on the
// outside of each corner and the corner's name painted on the runoff. Paths are built once per track and reused.
import { pointAt } from '../track/spline-track.js';

function offsetPath(track, offset, from = 0, to = null) {
  const path = new Path2D();
  const { samples, length } = track;
  const n = samples.length;
  if (to === null) {
    samples.forEach((p, i) => {
      const x = p.x + p.nx * offset;
      const y = p.y + p.ny * offset;
      if (i === 0) path.moveTo(x, y);
      else path.lineTo(x, y);
    });
    path.closePath();
    return path;
  }
  const span = (((to - from) % length) + length) % length;
  const steps = Math.max(2, Math.ceil(span / 2));
  for (let k = 0; k <= steps; k++) {
    const q = pointAt(track, from + (span * k) / steps);
    const x = q.x + q.nx * offset;
    const y = q.y + q.ny * offset;
    if (k === 0) path.moveTo(x, y);
    else path.lineTo(x, y);
  }
  void n;
  return path;
}

export function buildTrackArt(track, corners) {
  const half = track.width / 2;
  const centre = offsetPath(track, 0);
  const kerbs = [];
  for (const c of corners) {
    const from = c.entryS - 12;
    const to = c.exitS + 12;
    // Inside kerb always; outside kerb on the exit where cars run wide.
    const inside = c.dir === 'R' ? 1 : -1;
    kerbs.push({ path: offsetPath(track, inside * (half + 0.9), from, to) });
    kerbs.push({ path: offsetPath(track, -inside * (half + 0.9), c.apexS, to + 10) });
  }
  return {
    centre,
    edgeL: offsetPath(track, -(half - 0.5)),
    edgeR: offsetPath(track, half - 0.5),
    wallL: offsetPath(track, -(half + track.runoff + 0.6)),
    wallR: offsetPath(track, half + track.runoff + 0.6),
    kerbs,
  };
}

function drawGroundStripes(ctx, cam, theme) {
  ctx.fillStyle = theme.ground;
  const w = cam.width / cam.zoom + 80;
  const h = cam.height / cam.zoom + 80;
  const x0 = cam.x - w / 2;
  const y0 = cam.y - h / 2;
  ctx.fillRect(x0, y0, w, h);
  ctx.fillStyle = theme.groundStripe;
  const band = 14;
  const start = Math.floor(x0 / (band * 2)) * band * 2;
  for (let x = start; x < x0 + w; x += band * 2) ctx.fillRect(x, y0, band, h);
}

export function drawTrack(ctx, world, art, cam) {
  const { track, corners } = world;
  const theme = track.theme;
  const half = track.width / 2;
  drawGroundStripes(ctx, cam, theme);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'butt';
  // Tyre-wall, runoff, road, in that order: each stroke is narrower than the last.
  ctx.strokeStyle = theme.barrier;
  ctx.lineWidth = 2 * (half + track.runoff) + 2.4;
  ctx.stroke(art.centre);
  ctx.strokeStyle = theme.runoff;
  ctx.lineWidth = 2 * (half + track.runoff);
  ctx.stroke(art.centre);
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2 * half + 1.2;
  ctx.stroke(art.centre);
  ctx.strokeStyle = theme.road;
  ctx.lineWidth = 2 * half;
  ctx.stroke(art.centre);
  // Tyre-wall blocks.
  ctx.setLineDash([2.2, 1.2]);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 0.9;
  ctx.stroke(art.wallL);
  ctx.stroke(art.wallR);
  ctx.setLineDash([]);
  // Kerbs: solid colour A with dashes of colour B.
  for (const k of art.kerbs) {
    ctx.strokeStyle = theme.kerbA;
    ctx.lineWidth = 1.8;
    ctx.stroke(k.path);
    ctx.setLineDash([2.5, 2.5]);
    ctx.strokeStyle = theme.kerbB;
    ctx.stroke(k.path);
    ctx.setLineDash([]);
  }
  ctx.strokeStyle = theme.roadEdge;
  ctx.lineWidth = 0.35;
  ctx.stroke(art.edgeL);
  ctx.stroke(art.edgeR);
  drawStartFinish(ctx, world);
  drawBrakeBoards(ctx, world);
  drawCornerNames(ctx, world, cam);
  void corners;
}

/** Chequered band across the road at s = 0, the grid boxes behind it and the gantry over it. */
export function drawStartFinish(ctx, world) {
  const { track } = world;
  const p = pointAt(track, 0);
  const half = track.width / 2;
  const ang = Math.atan2(p.ty, p.tx);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(ang);
  const cells = 10;
  const cell = track.width / cells;
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < cells; i++) {
      ctx.fillStyle = (i + r) % 2 === 0 ? '#111' : '#f8f8f8';
      ctx.fillRect(-cell + r * cell, -half + i * cell, cell, cell);
    }
  }
  // Grid boxes.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 0.3;
  for (let slot = 0; slot < 8; slot++) {
    const row = Math.floor(slot / 2);
    const side = slot % 2 === 0 ? -3.6 : 3.6;
    const back = -14 - row * 9 - (slot % 2) * 3;
    ctx.beginPath();
    ctx.moveTo(back + 2.4, side - 1.6);
    ctx.lineTo(back + 3.2, side - 1.6);
    ctx.lineTo(back + 3.2, side + 1.6);
    ctx.lineTo(back + 2.4, side + 1.6);
    ctx.stroke();
  }
  // Gantry: two pylons on the runoff and a beam across with the FINISH board and lights.
  const reach = half + 4;
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(3.5, -reach, 2.6, reach * 2);
  ctx.fillStyle = '#2b2f3a';
  ctx.fillRect(1.2, -reach, 2.2, reach * 2);
  ctx.fillStyle = '#e8e4da';
  ctx.fillRect(0.4, -reach - 1.5, 3.8, 3);
  ctx.fillRect(0.4, reach - 1.5, 3.8, 3);
  ctx.fillStyle = '#c8102e';
  ctx.fillRect(1.0, -5.2, 3.0, 10.4);
  ctx.save();
  ctx.translate(2.5, 0);
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 1.9px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FINISH', 0, 0);
  ctx.restore();
  ctx.restore();
}

/** Boards 3-2-1 on the outside of each corner, labelled with metres to the apex. */
export function drawBrakeBoards(ctx, world) {
  const { track, corners } = world;
  const half = track.width / 2;
  for (const c of corners) {
    if (!c.brakeNeeded) continue;
    const outside = c.dir === 'R' ? -1 : 1;
    c.boards.forEach((b, i) => {
      const p = pointAt(track, b.s);
      const off = outside * (half + 4.2);
      const x = p.x + p.nx * off;
      const y = p.y + p.ny * off;
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(-2.2, -1.2, 5.2, 3.4);
      ctx.fillStyle = i === 1 ? '#ffd23f' : '#ffffff';
      ctx.fillRect(-2.6, -1.7, 5.2, 3.4);
      ctx.strokeStyle = '#1b1b1b';
      ctx.lineWidth = 0.25;
      ctx.strokeRect(-2.6, -1.7, 5.2, 3.4);
      ctx.fillStyle = '#1b1b1b';
      ctx.font = 'bold 2.2px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(3 - i), 0, 0.1);
      ctx.restore();
    });
  }
}

function drawCornerNames(ctx, world, cam) {
  const { track, corners } = world;
  const half = track.width / 2;
  ctx.font = 'bold 3.4px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const c of corners) {
    const inside = c.dir === 'R' ? 1 : -1;
    const p = pointAt(track, c.apexS);
    const x = p.x + p.nx * inside * (half + track.runoff * 0.55);
    const y = p.y + p.ny * inside * (half + track.runoff * 0.55);
    if (!cam.visible(x, y, 60)) continue;
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillText(`T${c.number} ${c.name.toUpperCase()}`, x, y);
  }
}
