// Car-to-car contact as overlapping circles: push the pair apart by their weights and trade the closing speed with a
// soft bounce. Heavy cars (Mule, Brick) shove; light ones (Pipit, Comet) get shoved.
const RESTITUTION = 0.25;

function radius(car) {
  return car.spec.length * 0.33;
}

export function resolveCarContacts(cars) {
  const hits = [];
  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i];
      const b = cars[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const minD = radius(a) + radius(b);
      const d2 = dx * dx + dy * dy;
      if (d2 >= minD * minD) continue;
      const d = Math.sqrt(d2) || 0.001;
      const nx = d2 > 0 ? dx / d : 1;
      const ny = d2 > 0 ? dy / d : 0;
      const ma = a.spec.mass;
      const mb = b.spec.mass;
      const overlap = minD - d;
      a.x -= nx * overlap * (mb / (ma + mb));
      a.y -= ny * overlap * (mb / (ma + mb));
      b.x += nx * overlap * (ma / (ma + mb));
      b.y += ny * overlap * (ma / (ma + mb));
      const closing = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (closing < 0) {
        const jImpulse = (-(1 + RESTITUTION) * closing) / (1 / ma + 1 / mb);
        a.vx -= (jImpulse / ma) * nx;
        a.vy -= (jImpulse / ma) * ny;
        b.vx += (jImpulse / mb) * nx;
        b.vy += (jImpulse / mb) * ny;
      }
      hits.push({ type: 'contact', a, b, x: a.x + nx * radius(a), y: a.y + ny * radius(a), intensity: Math.abs(closing) });
    }
  }
  return hits;
}
