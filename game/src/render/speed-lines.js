// Screen-space speed streaks: above 150 km/h thin white lines rush past the edges of the frame in the direction of
// travel, denser and longer the faster you go. A frozen screenshot still reads as fast.
export function drawSpeedLines(ctx, car, width, height, time) {
  const speed = Math.hypot(car.vx, car.vy);
  const k = Math.max(0, (speed - 40) / 35);
  if (k <= 0) return;
  const dirX = -car.vx / (speed || 1);
  const dirY = -car.vy / (speed || 1);
  const count = Math.floor(18 + k * 40);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    // A fixed pseudo-random layout per line index, scrolled by time, kept to the outer band of the frame.
    const h1 = Math.sin(i * 12.9898) * 43758.5453;
    const h2 = Math.sin(i * 78.233) * 12543.123;
    const fx = h1 - Math.floor(h1);
    const fy = h2 - Math.floor(h2);
    let x = fx * width;
    let y = fy * height;
    const cx = x - width / 2;
    const cy = y - height / 2;
    const edge = Math.max(Math.abs(cx) / (width / 2), Math.abs(cy) / (height / 2));
    if (edge < 0.55) continue;
    const phase = (time * (1.5 + k * 2) + fx) % 1;
    x += dirX * phase * 300;
    y += dirY * phase * 300;
    const len = 30 + k * 90;
    ctx.strokeStyle = `rgba(255,255,255,${(0.1 + 0.25 * k) * (1 - phase) * edge})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dirX * len, y + dirY * len);
    ctx.stroke();
  }
  ctx.restore();
}
