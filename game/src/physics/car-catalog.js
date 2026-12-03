// The 8 cars of KERBSTONE GP. Each has its own silhouette (drawn by render/car-sprites.js) and its own numbers, so they
// drive differently: top speed and acceleration (m/s, m/s^2), brake (m/s^2), grip (tyre friction), handbrake grip,
// steering rate, weight for contact, and how badly grass hurts it.
export const CARS = [
  {
    id: 'kestrel', name: 'Kestrel', silhouette: 'wedge', blurb: 'Balanced wedge. Brakes late, forgives little.',
    topSpeed: 70, accel: 10, brake: 16, grip: 1.25, handbrakeGrip: 0.5, steer: 2.5, mass: 1.0, grass: 0.55,
    length: 4.4, widthM: 1.9, colors: ['#e8412c', '#1d2433'],
  },
  {
    id: 'mule', name: 'Mule', silhouette: 'truck', blurb: 'Pickup with a V8. Slow to stop, shoves rivals aside.',
    topSpeed: 72, accel: 8, brake: 12.5, grip: 1.08, handbrakeGrip: 0.55, steer: 2.1, mass: 1.6, grass: 0.7,
    length: 5.1, widthM: 2.1, colors: ['#2f6fdf', '#f2efe6'],
  },
  {
    id: 'sprocket', name: 'Sprocket', silhouette: 'buggy', blurb: 'Dune buggy. Quick off the line, happy on the grass.',
    topSpeed: 62, accel: 12.5, brake: 15, grip: 1.15, handbrakeGrip: 0.45, steer: 2.8, mass: 0.75, grass: 0.85,
    length: 3.6, widthM: 1.9, colors: ['#f5b301', '#2a2a2a'],
  },
  {
    id: 'longtail', name: 'Longtail', silhouette: 'roadster', blurb: 'Long-nose roadster. Fastest on a straight, light at the rear.',
    topSpeed: 76, accel: 9.5, brake: 15, grip: 1.12, handbrakeGrip: 0.42, steer: 2.3, mass: 0.95, grass: 0.5,
    length: 4.7, widthM: 1.8, colors: ['#1f8a5b', '#f4e9c8'],
  },
  {
    id: 'marlin', name: 'Marlin', silhouette: 'gt', blurb: 'Big GT. Huge power, slides if you are greedy.',
    topSpeed: 74, accel: 11, brake: 15.5, grip: 1.18, handbrakeGrip: 0.4, steer: 2.35, mass: 1.25, grass: 0.55,
    length: 4.8, widthM: 2.0, colors: ['#8b2fd6', '#f1d24a'],
  },
  {
    id: 'pipit', name: 'Pipit', silhouette: 'kei', blurb: 'Tiny kei car. Low top speed, glued to the apex.',
    topSpeed: 60, accel: 10.5, brake: 17, grip: 1.38, handbrakeGrip: 0.55, steer: 2.9, mass: 0.65, grass: 0.6,
    length: 3.3, widthM: 1.5, colors: ['#ff7aa8', '#ffffff'],
  },
  {
    id: 'comet', name: 'Comet', silhouette: 'openwheel', blurb: 'Open-wheeler. Most grip and brake, hates the grass.',
    topSpeed: 75, accel: 11.5, brake: 19, grip: 1.45, handbrakeGrip: 0.5, steer: 2.6, mass: 0.7, grass: 0.4,
    length: 4.6, widthM: 1.9, colors: ['#11a5c9', '#ffffff'],
  },
  {
    id: 'brick', name: 'Brick', silhouette: 'van', blurb: 'Delivery van. Drifts like a shopping trolley, and on purpose.',
    topSpeed: 64, accel: 9, brake: 13.5, grip: 1.05, handbrakeGrip: 0.32, steer: 2.6, mass: 1.45, grass: 0.65,
    length: 4.9, widthM: 2.0, colors: ['#f0ece2', '#e2532d'],
  },
];

export function carById(id) {
  const car = CARS.find((c) => c.id === id);
  if (!car) throw new Error(`no car ${id}`);
  return car;
}
