// Trackside scenery placed once per circuit from a seed: each cup's own props (cacti and flags on the salt pan, palms and
// paddies on the terraces, containers and cranes in the harbour, rocks and lava in the cinder fields), a grandstand
// by the start, all kept clear of every stretch of road.
import { createRandom } from '../core/seeded-random.js';
import { pointAt, projectOntoTrack } from '../track/spline-track.js';

export function placeScenery(track, seed = 11) {
  const random = createRandom(seed);
  const theme = track.theme;
  const props = [];
  const half = track.width / 2;
  const clear = half + track.runoff + 5;
  for (let s = 10; s < track.length; s += 13) {
    for (const side of [-1, 1]) {
      if (random() < 0.35) continue;
      const p = pointAt(track, s + random() * 8);
      const off = side * (clear + 2 + random() * 26);
      const x = p.x + p.nx * off;
      const y = p.y + p.ny * off;
      const near = projectOntoTrack(track, x, y);
      if (Math.abs(near.offset) < clear) continue;
      const kind = theme.props[Math.floor(random() * theme.props.length)];
      props.push({ kind, x, y, r: 1.6 + random() * 2.2, rot: random() * Math.PI * 2, hue: random() });
    }
  }
  // Grandstand facing the start/finish straight.
  const st = pointAt(track, track.length - 40);
  const standOff = -(clear + 9);
  props.push({ kind: 'grandstand', x: st.x + st.nx * standOff, y: st.y + st.ny * standOff, r: 1, rot: Math.atan2(st.ty, st.tx), hue: 0.5 });
  return props;
}

const TAU = Math.PI * 2;

function shadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(x + 1.2, y + 1.6, rx, ry, 0, 0, TAU);
  ctx.fill();
}

export function drawScenery(ctx, props, cam, time) {
  for (const p of props) {
    if (!cam.visible(p.x, p.y, 40)) continue;
    const { x, y, r } = p;
    switch (p.kind) {
      case 'cactus':
        shadow(ctx, x, y, r * 0.8, r * 0.5);
        ctx.fillStyle = '#4f8f4a';
        ctx.fillRect(x - 0.6, y - r, 1.2, r * 2);
        ctx.fillRect(x - r * 0.7, y - 0.4, r * 0.7, 0.9);
        ctx.fillRect(x - r * 0.7, y - r * 0.6, 0.8, r * 0.6);
        break;
      case 'flag':
        ctx.fillStyle = '#555';
        ctx.fillRect(x, y - 4, 0.3, 4);
        ctx.fillStyle = ['#d1372c', '#2f4b7c', '#f1b51c'][Math.floor(p.hue * 3)];
        ctx.beginPath();
        ctx.moveTo(x + 0.3, y - 4);
        ctx.lineTo(x + 3 + Math.sin(time * 6 + p.rot) * 0.4, y - 3.3);
        ctx.lineTo(x + 0.3, y - 2.6);
        ctx.fill();
        break;
      case 'tyres':
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = '#1d1d1f';
          ctx.beginPath();
          ctx.arc(x + i * 1.3, y, 0.7, 0, TAU);
          ctx.fill();
          ctx.fillStyle = i % 2 ? '#d1372c' : '#f4f4f4';
          ctx.beginPath();
          ctx.arc(x + i * 1.3, y, 0.3, 0, TAU);
          ctx.fill();
        }
        break;
      case 'tent':
        shadow(ctx, x, y, 3, 2);
        ctx.fillStyle = p.hue > 0.5 ? '#f2efe6' : '#e2532d';
        ctx.fillRect(x - 2.6, y - 2.6, 5.2, 5.2);
        ctx.strokeStyle = 'rgba(0,0,0,0.25)';
        ctx.lineWidth = 0.2;
        ctx.beginPath();
        ctx.moveTo(x - 2.6, y - 2.6);
        ctx.lineTo(x + 2.6, y + 2.6);
        ctx.moveTo(x + 2.6, y - 2.6);
        ctx.lineTo(x - 2.6, y + 2.6);
        ctx.stroke();
        break;
      case 'palm':
        shadow(ctx, x, y, r * 1.3, r);
        ctx.fillStyle = '#2f7d3a';
        for (let i = 0; i < 6; i++) {
          const a = p.rot + (i * TAU) / 6;
          ctx.beginPath();
          ctx.ellipse(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, r * 0.75, r * 0.28, a, 0, TAU);
          ctx.fill();
        }
        ctx.fillStyle = '#7a5a2e';
        ctx.beginPath();
        ctx.arc(x, y, 0.5, 0, TAU);
        ctx.fill();
        break;
      case 'paddy':
        ctx.fillStyle = '#5f9e3a';
        ctx.fillRect(x - 6, y - 4, 12, 8);
        ctx.strokeStyle = '#9fd36a';
        ctx.lineWidth = 0.25;
        for (let i = -5; i <= 5; i += 1.5) {
          ctx.beginPath();
          ctx.moveTo(x + i, y - 3.6);
          ctx.lineTo(x + i, y + 3.6);
          ctx.stroke();
        }
        ctx.strokeStyle = '#c9b27a';
        ctx.lineWidth = 0.6;
        ctx.strokeRect(x - 6, y - 4, 12, 8);
        break;
      case 'bamboo':
        for (let i = 0; i < 5; i++) {
          ctx.fillStyle = i % 2 ? '#7fb43c' : '#5e9330';
          ctx.beginPath();
          ctx.arc(x + Math.cos(p.rot + i) * 1.4, y + Math.sin(p.rot + i) * 1.4, 0.9, 0, TAU);
          ctx.fill();
        }
        break;
      case 'container': {
        const cols = ['#d1372c', '#2f6fdf', '#1f8a5b', '#f5b301', '#8b2fd6'];
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.round(p.rot / (Math.PI / 2)) * (Math.PI / 2));
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(-5.2, -1.0, 12.2, 3.0);
        ctx.fillStyle = cols[Math.floor(p.hue * cols.length)];
        ctx.fillRect(-6.1, -1.2, 12.2, 2.5);
        ctx.strokeStyle = 'rgba(0,0,0,0.3)';
        ctx.lineWidth = 0.15;
        for (let i = -5.5; i < 6; i += 1) {
          ctx.beginPath();
          ctx.moveTo(i, -1.2);
          ctx.lineTo(i, 1.3);
          ctx.stroke();
        }
        ctx.restore();
        break;
      }
      case 'crane':
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(p.rot);
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(-2, -1, 26, 2.4);
        ctx.fillStyle = '#ffb000';
        ctx.fillRect(-3, -1.5, 26, 1.6);
        ctx.fillRect(-3, -3, 4, 4.5);
        ctx.restore();
        break;
      case 'lamp': {
        const g = ctx.createRadialGradient(x, y, 0, x, y, 9);
        g.addColorStop(0, 'rgba(255,214,120,0.45)');
        g.addColorStop(1, 'rgba(255,214,120,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, 9, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#ffe7a8';
        ctx.beginPath();
        ctx.arc(x, y, 0.6, 0, TAU);
        ctx.fill();
        break;
      }
      case 'bollard':
        ctx.fillStyle = '#ffb000';
        ctx.beginPath();
        ctx.arc(x, y, 0.6, 0, TAU);
        ctx.fill();
        break;
      case 'rock':
        shadow(ctx, x, y, r, r * 0.7);
        ctx.fillStyle = '#4a3c37';
        ctx.beginPath();
        for (let i = 0; i < 7; i++) {
          const a = p.rot + (i * TAU) / 7;
          const rr = r * (0.75 + 0.25 * Math.sin(i * 2.3 + p.hue * 9));
          if (i === 0) ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
          else ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        }
        ctx.fill();
        break;
      case 'lava': {
        const pulse = 0.75 + 0.25 * Math.sin(time * 2 + p.hue * 6);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.2);
        g.addColorStop(0, `rgba(255,200,60,${0.95 * pulse})`);
        g.addColorStop(0.45, `rgba(255,90,20,${0.8 * pulse})`);
        g.addColorStop(1, 'rgba(120,20,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(x, y, r * 2.2, r * 1.4, p.rot, 0, TAU);
        ctx.fill();
        break;
      }
      case 'vent':
        ctx.fillStyle = '#2a201d';
        ctx.beginPath();
        ctx.arc(x, y, 1.2, 0, TAU);
        ctx.fill();
        ctx.fillStyle = 'rgba(210,200,190,0.18)';
        for (let i = 0; i < 3; i++) {
          const k = (time * 0.6 + i / 3 + p.hue) % 1;
          ctx.beginPath();
          ctx.arc(x + k * 4, y - k * 6, 1 + k * 3, 0, TAU);
          ctx.fill();
        }
        break;
      case 'grandstand': {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(p.rot);
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(-29, -4, 60, 11);
        ctx.fillStyle = '#d9d4c7';
        ctx.fillRect(-30, -5, 60, 10);
        const crowd = ['#e8412c', '#2f6fdf', '#f5b301', '#1f8a5b', '#ffffff', '#8b2fd6'];
        for (let i = 0; i < 90; i++) {
          ctx.fillStyle = crowd[(i * 7) % crowd.length];
          ctx.fillRect(-29 + (i % 30) * 1.95, -4.2 + Math.floor(i / 30) * 2.8, 1.1, 1.1);
        }
        ctx.fillStyle = '#c8102e';
        ctx.fillRect(-30, 5, 60, 1.2);
        ctx.restore();
        break;
      }
      default:
        break;
    }
  }
}
