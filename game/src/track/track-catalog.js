// The 12 circuits of KERBSTONE GP in 4 cups. Each is a closed loop of control points (metres, driving order, y down)
// with its own theme: ground, road, kerb and scenery colours, the props that line it, and the names of its corners.
import { buildSplineTrack } from './spline-track.js';

export const THEMES = {
  saltpan: {
    label: 'Saltpan',
    ground: '#e9dfc8', groundStripe: '#e2d6bb', runoff: '#d8c7a2', road: '#5b5650', roadEdge: '#f4efe2',
    kerbA: '#d1372c', kerbB: '#f6f1e6', barrier: '#2f4b7c', props: ['cactus', 'flag', 'tyres', 'tent'], sky: '#f6e7c9',
  },
  terrace: {
    label: 'Terrace',
    ground: '#7fae4e', groundStripe: '#76a447', runoff: '#c9b27a', road: '#4f5155', roadEdge: '#f1f1ea',
    kerbA: '#e2b31f', kerbB: '#1f6f4a', barrier: '#e8e2d0', props: ['palm', 'paddy', 'bamboo', 'tyres'], sky: '#d9edc0',
  },
  harbour: {
    label: 'Harbour',
    ground: '#2c3a4d', groundStripe: '#28354a', runoff: '#3f4a5a', road: '#22262d', roadEdge: '#ffd26a',
    kerbA: '#ff5a5f', kerbB: '#f4f4f4', barrier: '#ffb000', props: ['container', 'crane', 'lamp', 'bollard'], sky: '#18212e',
  },
  cinder: {
    label: 'Cinder',
    ground: '#3a2f2c', groundStripe: '#362b28', runoff: '#5b4a42', road: '#2b2a2c', roadEdge: '#ffcf8a',
    kerbA: '#ff7a1a', kerbB: '#262022', barrier: '#c9c3bd', props: ['rock', 'lava', 'vent', 'tyres'], sky: '#2a1d1a',
  },
};

// Corner names are given in driving order; a track with more corners than names numbers the rest.
export const TRACKS = [
  {
    id: 'kettle-bend', name: 'Kettle Bend', cup: 'saltpan', width: 15, scale: 1.25, laps: 3,
    corners: ['Kettle Hairpin', 'Salt Kink', 'Mirror Esses', 'Dune Loop', 'Gasket', 'Long Left'],
    points: [[0, 0], [260, 0], [380, 20], [430, 90], [400, 170], [300, 190], [230, 160], [170, 190], [150, 270], [60, 290], [-30, 240], [-60, 130], [-40, 40]],
  },
  {
    id: 'mirage-mile', name: 'Mirage Mile', cup: 'saltpan', width: 15, scale: 1.2, laps: 3,
    corners: ['Haze Chicane', 'Haze Exit', 'Mirage', 'Paperclip', 'Borax Bend', 'Last Gasp'],
    points: [[0, 0], [200, 0], [250, 30], [300, 30], [350, 0], [500, 0], [560, 30], [570, 90], [530, 130], [470, 120], [400, 100], [330, 140], [260, 110], [100, 120], [30, 110], [-20, 70], [-20, 20]],
  },
  {
    id: 'borax-bowl', name: 'Borax Bowl', cup: 'saltpan', width: 15, scale: 1.25, laps: 3,
    corners: ['Bowl Rim', 'Crust', 'Long Sweep', 'Kiln', 'Twin Rocks', 'Pan Handle'],
    points: [[0, 0], [300, -60], [420, -20], [440, 80], [350, 200], [250, 300], [150, 330], [60, 280], [30, 200], [80, 140], [40, 80]],
  },
  {
    id: 'paddy-ladder', name: 'Paddy Ladder', cup: 'terrace', width: 14, scale: 1.3, laps: 3,
    corners: ['First Step', 'Second Step', 'Third Step', 'Waterwheel', 'Dyke', 'Heron'],
    points: [[0, 0], [140, 0], [160, 60], [280, 70], [300, 130], [420, 140], [450, 200], [420, 260], [300, 270], [150, 260], [20, 240], [-40, 180], [-50, 90]],
  },
  {
    id: 'monsoon-hook', name: 'Monsoon Hook', cup: 'terrace', width: 14, scale: 1.25, laps: 3,
    corners: ['Cloudburst', 'The Hook', 'Gutter', 'Banyan', 'Sluice', 'Rainline'],
    points: [[0, 0], [250, 0], [380, 40], [420, 140], [360, 230], [260, 240], [220, 180], [260, 120], [200, 90], [110, 120], [90, 220], [20, 280], [-60, 220], [-70, 80]],
  },
  {
    id: 'bamboo-knot', name: 'Bamboo Knot', cup: 'terrace', width: 14, scale: 1.15, laps: 3,
    corners: ['Knot', 'Culm', 'Shoot', 'Weaver', 'Lantern', 'Grove'],
    points: [[0, 0], [200, -30], [330, 10], [350, 110], [280, 160], [200, 130], [140, 170], [170, 250], [280, 260], [330, 320], [260, 390], [100, 380], [-20, 300], [-60, 160]],
  },
  {
    id: 'crane-row', name: 'Crane Row', cup: 'harbour', width: 14, scale: 1.3, laps: 3,
    corners: ['Gantry', 'Quay Wall', 'Stack Left', 'Reefer', 'Bonded', 'Pilot', 'Tug', 'Berth'],
    points: [[0, 0], [300, 0], [320, 10], [330, 30], [330, 150], [320, 170], [300, 180], [200, 180], [180, 190], [170, 210], [170, 300], [160, 320], [140, 330], [20, 330], [0, 320], [-10, 300], [-10, 30], [0, 10]],
  },
  {
    id: 'lantern-quay', name: 'Lantern Quay', cup: 'harbour', width: 14, scale: 1.2, laps: 3,
    corners: ['Lantern', 'Customs', 'Fish Market', 'Chicane', 'Ropewalk', 'Lighthouse', 'Slipway'],
    points: [[0, 0], [420, 0], [440, 15], [445, 40], [430, 60], [400, 70], [380, 90], [380, 200], [360, 225], [330, 230], [300, 215], [290, 190], [280, 160], [240, 140], [60, 140], [30, 170], [0, 240], [-40, 250], [-60, 220], [-50, 120], [-30, 40]],
  },
  {
    id: 'tidewall', name: 'Tidewall', cup: 'harbour', width: 14, scale: 1.2, laps: 3,
    corners: ['Breakwater', 'Spring Tide', 'Undertow', 'The Hook', 'Seawall', 'Neap'],
    points: [[0, 0], [350, 0], [450, 40], [480, 130], [430, 210], [330, 230], [290, 200], [300, 150], [250, 120], [180, 140], [150, 210], [80, 240], [-20, 210], [-60, 120], [-40, 40]],
  },
  {
    id: 'ash-spiral', name: 'Ash Spiral', cup: 'cinder', width: 15, scale: 1.2, laps: 3,
    corners: ['Ashfall', 'Plume', 'Crater Lip', 'Spiral', 'Obsidian', 'Fumarole'],
    points: [[0, 0], [200, -80], [380, -120], [440, -80], [420, -20], [300, 40], [260, 90], [300, 150], [380, 190], [360, 260], [250, 270], [80, 220], [-20, 140]],
  },
  {
    id: 'cinder-comb', name: 'Cinder Comb', cup: 'cinder', width: 14, scale: 1.2, laps: 3,
    corners: ['Tine One', 'Tine Two', 'Tine Three', 'Basalt', 'Clinker', 'Slag', 'Ember'],
    points: [[0, 0], [100, -10], [130, -80], [200, -100], [240, -40], [260, 40], [320, 50], [350, -20], [420, -40], [470, 20], [460, 150], [360, 200], [200, 210], [60, 190], [-30, 120]],
  },
  {
    id: 'caldera-run', name: 'Caldera Run', cup: 'cinder', width: 15, scale: 1.2, laps: 3,
    corners: ['Caldera', 'Magma', 'Pumice', 'Vent Kink', 'Lava Tube', 'Rim Run'],
    points: [[0, 0], [180, -60], [360, -40], [470, 60], [480, 180], [400, 280], [300, 260], [240, 300], [220, 380], [120, 400], [0, 340], [-60, 220], [-50, 90]],
  },
];

export const CUPS = [
  { id: 'saltpan', name: 'Saltpan Cup', blurb: 'Fast salt-flat sweepers under a white sun.', tracks: ['kettle-bend', 'mirage-mile', 'borax-bowl'] },
  { id: 'terrace', name: 'Terrace Cup', blurb: 'Stepped rice-paddy corners that punish a late brake.', tracks: ['paddy-ladder', 'monsoon-hook', 'bamboo-knot'] },
  { id: 'harbour', name: 'Harbour Cup', blurb: 'Square dockside corners at night between the containers.', tracks: ['crane-row', 'lantern-quay', 'tidewall'] },
  { id: 'cinder', name: 'Cinder Cup', blurb: 'Volcanic hairpins on black rock, lava beside the kerb.', tracks: ['ash-spiral', 'cinder-comb', 'caldera-run'] },
];

export function trackById(id) {
  const spec = TRACKS.find((t) => t.id === id);
  if (!spec) throw new Error(`no track ${id}`);
  return spec;
}

/** The drivable track for a catalog entry: scaled spline plus its theme. */
export function buildTrack(spec) {
  const points = spec.points.map(([x, y]) => [x * spec.scale, y * spec.scale]);
  const track = buildSplineTrack({ points, width: spec.width });
  return { ...track, spec, theme: THEMES[spec.cup], runoff: 11 };
}
