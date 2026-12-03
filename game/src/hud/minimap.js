// The circuit map in the corner: the whole track shape, the start line, the next corner, and every car as a dot.
export function buildMinimap(track, w, h, pad = 14) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of track.samples) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  const scale = Math.min((w - pad * 2) / (maxX - minX), (h - pad * 2) / (maxY - minY));
  const ox = pad + (w - pad * 2 - (maxX - minX) * scale) / 2 - minX * scale;
  const oy = pad + (h - pad * 2 - (maxY - minY) * scale) / 2 - minY * scale;
  const path = new Path2D();
  track.samples.forEach((p, i) => (i === 0 ? path.moveTo(p.x * scale + ox, p.y * scale + oy) : path.lineTo(p.x * scale + ox, p.y * scale + oy)));
  path.closePath();
  return { w, h, scale, ox, oy, path, map: (x, y) => [x * scale + ox, y * scale + oy] };
}

export function drawMinimap(ctx, mm, world, x, y) {
  const { track } = world;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(14,18,28,0.82)';
  ctx.beginPath();
  ctx.roundRect(0, 0, mm.w, mm.h, 12);
  ctx.fill();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#0b0d12';
  ctx.lineWidth = 9;
  ctx.stroke(mm.path);
  ctx.strokeStyle = '#e9e5da';
  ctx.lineWidth = 5;
  ctx.stroke(mm.path);
  // Next corner highlighted in yellow.
  const next = world.grader.next;
  if (next) {
    const p = track.samples[next.apexIndex];
    const [cx, cy] = mm.map(p.x, p.y);
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(cx, cy, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`T${next.number}`, cx, cy + 0.5);
  }
  // Start/finish tick.
  const s0 = track.samples[0];
  const [sx, sy] = mm.map(s0.x, s0.y);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(Math.atan2(s0.ny, s0.nx));
  ctx.fillStyle = '#111';
  ctx.fillRect(-8, -2.5, 16, 5);
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 4; i++) ctx.fillRect(-8 + i * 4, i % 2 ? -2.5 : 0, 4, 2.5);
  ctx.restore();
  for (const e of world.entrants) {
    if (e.isPlayer) continue;
    const [px, py] = mm.map(e.car.x, e.car.y);
    ctx.fillStyle = e.car.spec.colors[0];
    ctx.strokeStyle = '#0b0d12';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  const [px, py] = mm.map(world.player.car.x, world.player.car.y);
  ctx.fillStyle = '#ffe14d';
  ctx.strokeStyle = '#0b0d12';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(px, py, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
