// The eight cars drawn from code, each with a silhouette you can tell apart from above: wedge, pickup truck, dune buggy
// with exposed wheels, long-nose roadster, wide GT, tiny kei box, open-wheeler with wings, and a delivery van.
// Brake lights glow when braking, a flame shows under SURGE, and the player's car wears a pointer ring.
const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wheels(ctx, L, W, inset = 0.75, exposed = false) {
  ctx.fillStyle = '#121214';
  const ww = exposed ? 0.55 : 0.4;
  const wl = exposed ? 1.0 : 0.85;
  for (const fx of [L / 2 - inset - wl / 2, -L / 2 + inset - wl / 2]) {
    for (const fy of [-W / 2 - (exposed ? ww * 0.6 : ww * 0.2), W / 2 - (exposed ? ww * 0.4 : ww * 0.8)]) {
      ctx.fillRect(fx, fy, wl, ww);
    }
  }
}

const BODIES = {
  wedge(ctx, L, W, [a, b]) {
    wheels(ctx, L, W);
    ctx.fillStyle = a;
    ctx.beginPath();
    ctx.moveTo(L / 2, 0);
    ctx.lineTo(L / 2 - 1.1, -W / 2);
    ctx.lineTo(-L / 2, -W / 2 + 0.1);
    ctx.lineTo(-L / 2, W / 2 - 0.1);
    ctx.lineTo(L / 2 - 1.1, W / 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = b;
    ctx.fillRect(-L / 2 + 0.2, -0.25, L - 1, 0.5);
    ctx.fillStyle = 'rgba(20,30,45,0.85)';
    ctx.beginPath();
    ctx.moveTo(0.8, 0);
    ctx.lineTo(-0.2, -W / 2 + 0.35);
    ctx.lineTo(-0.9, -W / 2 + 0.35);
    ctx.lineTo(-0.9, W / 2 - 0.35);
    ctx.lineTo(-0.2, W / 2 - 0.35);
    ctx.closePath();
    ctx.fill();
  },
  truck(ctx, L, W, [a, b]) {
    wheels(ctx, L, W, 0.9);
    ctx.fillStyle = a;
    rr(ctx, -L / 2, -W / 2, L, W, 0.4);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(-L / 2 + 0.3, -W / 2 + 0.3, L * 0.45, W - 0.6); // open bed
    ctx.strokeStyle = b;
    ctx.lineWidth = 0.15;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-L / 2 + 0.3 + i * 0.5, -W / 2 + 0.35);
      ctx.lineTo(-L / 2 + 0.3 + i * 0.5, W / 2 - 0.35);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(20,30,45,0.85)';
    ctx.fillRect(0.2, -W / 2 + 0.3, 1.1, W - 0.6);
    ctx.fillStyle = b;
    ctx.fillRect(L / 2 - 0.35, -W / 2 + 0.2, 0.25, W - 0.4);
  },
  buggy(ctx, L, W, [a, b]) {
    wheels(ctx, L, W, 0.55, true);
    ctx.fillStyle = a;
    rr(ctx, -L / 2 + 0.4, -W / 2 + 0.45, L - 0.8, W - 0.9, 0.5);
    ctx.fill();
    ctx.strokeStyle = b;
    ctx.lineWidth = 0.22;
    ctx.strokeRect(-0.9, -W / 2 + 0.55, 1.6, W - 1.1); // roll cage
    ctx.beginPath();
    ctx.moveTo(-0.9, -W / 2 + 0.55);
    ctx.lineTo(0.7, W / 2 - 0.55);
    ctx.stroke();
  },
  roadster(ctx, L, W, [a, b]) {
    wheels(ctx, L, W, 0.8);
    ctx.fillStyle = a;
    ctx.beginPath();
    ctx.ellipse(0.2, 0, L / 2, W / 2, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = b;
    ctx.fillRect(0.3, -0.18, L / 2 - 0.4, 0.36); // long bonnet stripe
    ctx.fillStyle = '#2a1d14';
    ctx.beginPath();
    ctx.ellipse(-0.9, 0, 0.9, W / 2 - 0.35, 0, 0, TAU); // open cockpit
    ctx.fill();
  },
  gt(ctx, L, W, [a, b]) {
    wheels(ctx, L, W, 0.8);
    ctx.fillStyle = a;
    rr(ctx, -L / 2, -W / 2, L, W, 0.9);
    ctx.fill();
    ctx.fillStyle = 'rgba(20,30,45,0.85)';
    rr(ctx, -1.2, -W / 2 + 0.35, 2.2, W - 0.7, 0.4);
    ctx.fill();
    ctx.fillStyle = b;
    ctx.fillRect(-L / 2 + 0.1, -W / 2 + 0.1, 0.45, W - 0.2); // rear wing
    ctx.fillRect(L / 2 - 1.5, -0.55, 1.2, 0.3);
    ctx.fillRect(L / 2 - 1.5, 0.25, 1.2, 0.3);
  },
  kei(ctx, L, W, [a, b]) {
    wheels(ctx, L, W, 0.55);
    ctx.fillStyle = a;
    rr(ctx, -L / 2, -W / 2, L, W, 0.35);
    ctx.fill();
    ctx.fillStyle = b;
    rr(ctx, -L / 2 + 0.4, -W / 2 + 0.2, L - 0.9, W - 0.4, 0.3); // white roof
    ctx.fill();
    ctx.fillStyle = 'rgba(20,30,45,0.85)';
    ctx.fillRect(L / 2 - 0.75, -W / 2 + 0.25, 0.35, W - 0.5);
  },
  openwheel(ctx, L, W, [a, b]) {
    wheels(ctx, L, W, 0.5, true);
    ctx.fillStyle = b;
    ctx.fillRect(L / 2 - 0.45, -W / 2 + 0.05, 0.4, W - 0.1); // front wing
    ctx.fillRect(-L / 2 + 0.05, -W / 2 + 0.25, 0.5, W - 0.5); // rear wing
    ctx.fillStyle = a;
    ctx.beginPath();
    ctx.moveTo(L / 2 - 0.2, 0);
    ctx.lineTo(L / 2 - 1.2, -0.35);
    ctx.lineTo(-0.3, -0.62);
    ctx.lineTo(-L / 2 + 0.6, -0.5);
    ctx.lineTo(-L / 2 + 0.6, 0.5);
    ctx.lineTo(-0.3, 0.62);
    ctx.lineTo(L / 2 - 1.2, 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(-0.2, 0, 0.32, 0, TAU);
    ctx.fill();
  },
  van(ctx, L, W, [a, b]) {
    wheels(ctx, L, W, 0.8);
    ctx.fillStyle = a;
    rr(ctx, -L / 2, -W / 2, L, W, 0.3);
    ctx.fill();
    ctx.fillStyle = b;
    ctx.fillRect(-L / 2 + 0.4, -W / 2, L - 1.6, 0.35);
    ctx.fillRect(-L / 2 + 0.4, W / 2 - 0.35, L - 1.6, 0.35);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let i = 0; i < 3; i++) ctx.fillRect(-L / 2 + 0.6 + i * 1.0, -W / 2 + 0.5, 0.08, W - 1); // roof ribs
    ctx.fillStyle = 'rgba(20,30,45,0.85)';
    ctx.fillRect(L / 2 - 0.9, -W / 2 + 0.25, 0.45, W - 0.5);
  },
};

export const SILHOUETTES = Object.keys(BODIES);

/** Draw one car in world units at its position and heading. */
export function drawCar(ctx, car, opts = {}) {
  const spec = car.spec;
  const L = spec.length;
  const W = spec.widthM;
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.heading);
  // Shadow, then the boost flame under the body, then the body.
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  rr(ctx, -L / 2 + 0.5, -W / 2 + 0.6, L, W, 0.6);
  ctx.fill();
  if (car.boosting) {
    const f = 1.6 + Math.random() * 1.4;
    const g = ctx.createLinearGradient(-L / 2, 0, -L / 2 - f * 2, 0);
    g.addColorStop(0, 'rgba(255,255,220,0.95)');
    g.addColorStop(0.4, 'rgba(90,200,255,0.85)');
    g.addColorStop(1, 'rgba(90,120,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-L / 2, -0.5);
    ctx.lineTo(-L / 2 - f * 2, 0);
    ctx.lineTo(-L / 2, 0.5);
    ctx.fill();
  }
  BODIES[spec.silhouette](ctx, L, W, opts.colors ?? spec.colors);
  if (car.braking) {
    ctx.fillStyle = '#ff2a2a';
    ctx.shadowColor = '#ff2a2a';
    ctx.shadowBlur = 6;
    ctx.fillRect(-L / 2 - 0.05, -W / 2 + 0.25, 0.25, 0.5);
    ctx.fillRect(-L / 2 - 0.05, W / 2 - 0.75, 0.25, 0.5);
    ctx.shadowBlur = 0;
  }
  if (opts.number) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-0.2, 0, 0.62, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.font = 'bold 0.85px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.rotate(Math.PI / 2);
    ctx.fillText(String(opts.number), 0, 0.2);
  }
  ctx.restore();
  if (opts.player) {
    ctx.strokeStyle = 'rgba(255,230,80,0.95)';
    ctx.lineWidth = 0.35;
    ctx.beginPath();
    ctx.arc(car.x, car.y, L * 0.75, 0, TAU);
    ctx.stroke();
  }
}

/** Draw a car into a UI box (garage cards), facing right, centred at (x, y) with `scale` px per metre. */
export function drawCarBadge(ctx, spec, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  BODIES[spec.silhouette](ctx, spec.length, spec.widthM, spec.colors);
  ctx.restore();
}
