// KERBSTONE GP: boot and the screen flow. Garage -> race (lights, 3 laps, chequered flag) -> results -> next race of
// the cup or back to the garage. Physics runs at a fixed 120 Hz; drawing runs at the display rate.
import { createFixedTimestep } from './core/fixed-timestep-120hz.js';
import { createInput } from './input/keyboard-mouse.js';
import { createAudio } from './audio/engine-synth.js';
import { createRaceWorld } from './race/race-world.js';
import { createChampionship } from './race/championship.js';
import { createRaceView, stepRaceView, frameRaceView, drawRaceView } from './render/race-view.js';
import { createGarage, drawGarage, handleGarage } from './screens/garage-screen.js';
import { drawResults, handleResults } from './screens/results-screen.js';
import { CARS } from './physics/car-catalog.js';
import { CUPS, TRACKS, buildTrack } from './track/track-catalog.js';
import { findCorners } from './track/corner-finder.js';
import { buildSpeedProfile } from './ai/speed-profile.js';
import { RIVALS } from './ai/rival-drivers.js';
import { runShot } from './shots/screenshot-scenes.js';

export const W = 1280;
export const H = 800;

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');

/** Course facts for the garage header: total graded corners and each circuit's length. */
function courseFacts(garage) {
  let corners = 0;
  garage.lengths = {};
  for (const t of TRACKS) {
    const track = buildTrack(t);
    corners += findCorners(track, buildSpeedProfile(track, { grip: 1.25, topSpeed: 70, accel: 8, brake: 13.6 })).length;
    garage.lengths[t.id] = track.length / 1000;
  }
  garage.cornerTotal = corners;
}

function newGame() {
  const garage = createGarage();
  courseFacts(garage);
  return { screen: 'garage', garage, world: null, view: null, paused: false, cup: null, results: null, overTimer: 0, time: 0, lastLit: 0 };
}

export function startRace(game, trackId, carId, seed = (Date.now() % 100000) + 1) {
  const gridSlot = game.cup ? Math.max(1, 8 - game.cup.race * 2) : 5;
  game.world = createRaceWorld({ trackId, playerCarId: carId, seed, gridSlot });
  game.view = createRaceView(game.world, W, H, seed);
  game.screen = 'race';
  game.paused = false;
  game.overTimer = 0;
  game.lastLit = 0;
  game.raceArgs = { trackId, carId };
}

export function finishRace(game) {
  const world = game.world;
  const results = world.results();
  let standings = null;
  if (game.cup) {
    game.cup.table.addRace(results.map((r) => r.id));
    game.cup.race += 1;
    const names = Object.fromEntries(results.map((r) => [r.id, r.isPlayer ? 'You' : r.name]));
    standings = game.cup.table.standings().map((s) => ({ ...s, name: names[s.id] }));
  }
  const cupDone = game.cup && game.cup.race >= 3;
  game.results = {
    results, trackName: world.spec.name, cupName: CUPS.find((c) => c.id === world.spec.cup).name,
    cupRace: game.cup ? game.cup.race : 0, standings, tally: { ...world.grader.tally }, bestStreak: world.grader.bestStreak,
    surges: game.view.surges, scrapes: world.player.scrapeCount,
    nextLabel: game.cup ? (cupDone ? 'CUP COMPLETE · GARAGE  ▶' : 'NEXT RACE  ▶') : 'NEXT CIRCUIT  ▶',
  };
  game.screen = 'results';
}

function main() {
  const input = createInput(canvas, W, H);
  const audio = createAudio();
  const game = newGame();
  window.__kerbstone = game; // read-only handle for play-testing from the console
  const timestep = createFixedTimestep((dt) => {
    const world = game.world;
    world.step(dt, input.driving());
    stepRaceView(game.view, world, dt);
    for (const ev of world.events) audio.event(ev);
  });
  const wake = () => audio.start();
  window.addEventListener('keydown', wake, { once: true });
  window.addEventListener('mousedown', wake, { once: true });

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    game.time += dt;
    if (input.hit('KeyM')) audio.toggleMute();
    if (game.screen === 'garage') {
      const go = handleGarage(game.garage, input);
      input.mouseSteer = game.garage.mouseSteer;
      if (go) {
        const cupId = CUPS[game.garage.cup].id;
        const cup = CUPS.find((c) => c.id === cupId);
        game.cup = go === 'cup' ? { cupId, race: 0, table: createChampionship(['you', ...RIVALS.map((r) => r.id)]) } : null;
        startRace(game, go === 'cup' ? cup.tracks[0] : cup.tracks[game.garage.track], CARS[game.garage.car].id);
      }
      drawGarage(ctx, game.garage, W, H, game.time);
    } else if (game.screen === 'race') {
      const world = game.world;
      if (input.hit('Escape', 'KeyP')) game.paused = !game.paused;
      if (input.hit('KeyR')) startRace(game, game.raceArgs.trackId, game.raceArgs.carId);
      if (game.paused && input.hit('KeyG')) game.screen = 'garage';
      if (!game.paused && game.screen === 'race') {
        timestep.advance(dt);
        frameRaceView(game.view, world, dt);
        const lit = world.lights.lit(world.time);
        if (world.phase === 'lights' && lit !== game.lastLit) audio.event({ type: 'light' });
        game.lastLit = lit;
        audio.update(world.player.car, world.phase === 'racing');
        if (world.over) {
          game.overTimer += dt;
          if (game.overTimer > 2.2) {
            audio.silence();
            finishRace(game);
          }
        }
      } else audio.silence();
      if (game.screen === 'race') {
        drawRaceView(ctx, game.view, world, W, H);
        if (game.paused) drawPause();
      }
    } else if (game.screen === 'results') {
      const choice = handleResults(game.results, input);
      if (choice === 'again') startRace(game, game.raceArgs.trackId, game.raceArgs.carId);
      else if (choice === 'garage') game.screen = 'garage';
      else if (choice === 'next') {
        if (game.cup && game.cup.race < 3) {
          startRace(game, CUPS.find((c) => c.id === game.cup.cupId).tracks[game.cup.race], game.raceArgs.carId);
        } else if (game.cup) {
          game.cup = null;
          game.screen = 'garage';
        } else {
          const i = TRACKS.findIndex((t) => t.id === game.raceArgs.trackId);
          startRace(game, TRACKS[(i + 1) % TRACKS.length].id, game.raceArgs.carId);
        }
      }
      if (game.screen === 'results') drawResults(ctx, game.results, W, H, game.time);
    }
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function drawPause() {
  ctx.fillStyle = 'rgba(8,10,16,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#f4f1e8';
  ctx.textAlign = 'center';
  ctx.font = '900 56px system-ui, sans-serif';
  ctx.fillText('PAUSED', W / 2, H / 2 - 20);
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('ESC RESUME · R RESTART · G GARAGE · M MUTE', W / 2, H / 2 + 24);
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) runShot(shot, { ctx, W, H, newGame, startRace, finishRace });
else main();
