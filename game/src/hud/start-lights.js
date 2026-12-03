// The start gantry over the top of the screen: five red lights fill one by one, a held breath, then all out and GO.
export function drawStartLights(ctx, world, width) {
  const t = world.time;
  const lit = world.lights.lit(t);
  const out = world.phase !== 'lights';
  const sinceOut = t - world.lights.outAt;
  if (out && sinceOut > 1.2) return;
  const w = 430;
  const x = (width - w) / 2;
  const y = 96;
  ctx.save();
  ctx.fillStyle = 'rgba(12,14,20,0.9)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 96, 16);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const cx = x + 55 + i * 80;
    const on = !out && i < lit;
    for (const row of [30, 66]) {
      ctx.fillStyle = on ? '#ff2a2a' : '#2a2d36';
      if (on) {
        ctx.shadowColor = '#ff2a2a';
        ctx.shadowBlur = 22;
      }
      ctx.beginPath();
      ctx.arc(cx, y + row, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }
  if (out) {
    ctx.fillStyle = `rgba(80,230,120,${1 - sinceOut / 1.2})`;
    ctx.font = '900 64px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GO!', width / 2, y + 48);
  }
  ctx.fillStyle = '#f4f1e8';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(out ? 'LIGHTS OUT' : 'HOLD THROTTLE FOR THE LAUNCH · LIGHTS OUT AND AWAY', width / 2, y + 118);
  ctx.restore();
}
