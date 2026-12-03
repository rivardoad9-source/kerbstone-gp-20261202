// A north-up chase camera: it leads the car in the direction it is moving, pulls back as speed rises (so 250 km/h
// reads as more track rushing past) and shakes on a wall scrape or a hard hit.
export function createCamera(width, height) {
  return {
    x: 0, y: 0, zoom: 9.4, width, height, shake: 0, shakeX: 0, shakeY: 0, time: 0,
    snapTo(car) {
      this.x = car.x;
      this.y = car.y;
    },
    follow(car, dt, random = Math.random) {
      const speed = Math.hypot(car.vx, car.vy);
      const lead = Math.min(1.25, speed / 55);
      const tx = car.x + car.vx * lead * 0.55;
      const ty = car.y + car.vy * lead * 0.55;
      const k = 1 - Math.exp(-dt * 4.5);
      this.x += (tx - this.x) * k;
      this.y += (ty - this.y) * k;
      const targetZoom = 10.6 - Math.min(1, speed / 70) * 2.6;
      this.zoom += (targetZoom - this.zoom) * (1 - Math.exp(-dt * 1.6));
      this.time += dt;
      this.shake = Math.max(0, this.shake - dt * 3);
      this.shakeX = (random() - 0.5) * this.shake * 8;
      this.shakeY = (random() - 0.5) * this.shake * 8;
    },
    bump(amount) {
      this.shake = Math.min(1.2, this.shake + amount);
    },
    /** Put world coordinates under the camera on the context. */
    apply(ctx) {
      ctx.translate(this.width / 2 + this.shakeX, this.height / 2 + this.shakeY);
      ctx.scale(this.zoom, this.zoom);
      ctx.translate(-this.x, -this.y);
    },
    toScreen(x, y) {
      return [(x - this.x) * this.zoom + this.width / 2, (y - this.y) * this.zoom + this.height / 2];
    },
    visible(x, y, margin = 40) {
      const [sx, sy] = this.toScreen(x, y);
      return sx > -margin * this.zoom && sx < this.width + margin * this.zoom && sy > -margin * this.zoom && sy < this.height + margin * this.zoom;
    },
  };
}
