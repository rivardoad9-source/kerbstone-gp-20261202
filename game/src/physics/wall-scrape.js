// The tyre-wall at the edge of the runoff. A car past it is put back on the inside face, loses the part of its
// velocity that drove into the wall (with a little bounce) and some of the rest to friction, and the scrape is
// reported with its strength so the renderer can throw sparks and the camera can shake.
export function barrierDistance(track) {
  return track.width / 2 + track.runoff;
}

export function keepInsideBarrier(car, track, proj) {
  const limit = barrierDistance(track);
  if (Math.abs(proj.offset) <= limit) return null;
  const p = track.samples[proj.index];
  const side = Math.sign(proj.offset);
  const push = proj.offset - side * limit;
  car.x -= p.nx * push;
  car.y -= p.ny * push;
  const vn = car.vx * p.nx + car.vy * p.ny;
  let intensity = 0;
  if (vn * side > 0) {
    car.vx -= p.nx * vn * 1.3;
    car.vy -= p.ny * vn * 1.3;
    intensity = Math.abs(vn);
  }
  const speed = Math.hypot(car.vx, car.vy);
  const friction = 0.985;
  car.vx *= friction;
  car.vy *= friction;
  intensity += speed * 0.05;
  return { type: 'scrape', x: car.x + p.nx * side * 1.0, y: car.y + p.ny * side * 1.0, side, intensity, nx: p.nx * side, ny: p.ny * side };
}
