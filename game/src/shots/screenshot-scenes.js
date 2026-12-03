// Screenshot scenes: ?shot=<name> runs the real game code to a fixed moment (seeded, so the same picture every time)
// and draws one frame, then sets window.__shotReady. Nothing here is drawn differently from play: the race scenes are
// races driven on autopilot, the garage and results are the real screens.
import { createRaceWorld } from '../race/race-world.js';
import { createRaceView, stepRaceView, frameRaceView, drawRaceView } from '../render/race-view.js';
import { drawGarage } from '../screens/garage-screen.js';
import { drawResults } from '../screens/results-screen.js';
import { createChampionship } from '../race/championship.js';
import { RIVALS } from '../ai/rival-drivers.js';
import { STEP_SECONDS } from '../core/fixed-timestep-120hz.js';

export const SHOTS = {
  race: { trackId: 'kettle-bend', carId: 'kestrel', seed: 7, until: 95, gridSlot: 5 },
  lights: { trackId: 'crane-row', carId: 'comet', seed: 4, until: -1, lightsAt: 2.9, gridSlot: 3 },
  night: { trackId: 'lantern-quay', carId: 'marlin', seed: 9, until: 60, gridSlot: 6 },
  results: { trackId: 'ash-spiral', carId: 'longtail', seed: 12, until: 'end', gridSlot: 2 },
};

function simulate(cfg, W, H) {
  const world = createRaceWorld({ trackId: cfg.trackId, playerCarId: cfg.carId, seed: cfg.seed, autopilot: true, gridSlot: cfg.gridSlot });
  const view = createRaceView(world, W, H, cfg.seed);
  const stop = () => {
    if (cfg.until === 'end') return world.over;
    if (cfg.until === -1) return world.time >= cfg.lightsAt;
    return world.raceTime >= cfg.until;
  };
  let guard = 0;
  while (!stop() && guard++ < 120 * 900) {
    world.step(STEP_SECONDS, {});
    stepRaceView(view, world, STEP_SECONDS);
    frameRaceView(view, world, STEP_SECONDS);
  }
  return { world, view };
}

export function runShot(name, api) {
  const { ctx, W, H } = api;
  const params = new URLSearchParams(location.search);
  const cfg = { ...(SHOTS[name] ?? SHOTS.race) };
  if (params.has('until')) cfg.until = Number(params.get('until'));
  if (params.has('seed')) cfg.seed = Number(params.get('seed'));
  if (params.has('track')) cfg.trackId = params.get('track');
  if (name === 'garage') {
    const game = api.newGame();
    game.garage.car = 6;
    game.garage.cup = 2;
    game.garage.track = 1;
    drawGarage(ctx, game.garage, W, H, 0.4);
  } else if (name === 'results') {
    const game = api.newGame();
    const { world, view } = simulate(cfg, W, H);
    game.world = world;
    game.view = view;
    game.cup = { cupId: world.spec.cup, race: 0, table: createChampionship(['you', ...RIVALS.map((r) => r.id)]) };
    game.raceArgs = { trackId: cfg.trackId, carId: cfg.carId };
    api.finishRace(game);
    drawResults(ctx, game.results, W, H, 0.3);
  } else {
    const { world, view } = simulate(cfg, W, H);
    drawRaceView(ctx, view, world, W, H);
    window.__shotInfo = {
      raceTime: world.raceTime, lap: world.player.lapCounter.laps + 1, pos: world.positionOf(world.player),
      speed: world.player.car.speed * 3.6, next: world.grader.next?.name,
    };
  }
  window.__shotReady = true;
}
