// Everything the race screen draws, in order: ground and track, skid marks, scenery, cars, particles, speed lines,
// then the HUD and dashboard. It also turns the world's events into effects (sparks, camera shake, the grade pop-up).
import { buildTrackArt, drawTrack } from './track-painter.js';
import { placeScenery, drawScenery } from './scenery.js';
import { createFx, updateFx, drawSkidMarks, drawParticles } from './fx-skids-sparks.js';
import { drawCar } from './car-sprites.js';
import { drawSpeedLines } from './speed-lines.js';
import { createCamera } from './camera.js';
import { buildMinimap } from '../hud/minimap.js';
import { drawRaceHud, DASH_H } from '../hud/race-hud.js';
import { createRandom } from '../core/seeded-random.js';

export function createRaceView(world, W, H, seed = 5) {
  const cam = createCamera(W, H - DASH_H);
  cam.snapTo(world.player.car);
  return {
    art: buildTrackArt(world.track, world.corners),
    props: placeScenery(world.track, seed),
    fx: createFx(),
    cam,
    random: createRandom(seed + 1),
    ui: { lastGrade: null, gradeAge: 99, minimap: buildMinimap(world.track, 236, 170) },
    surges: 0,
  };
}

/** Call once per physics step, after world.step. */
export function stepRaceView(view, world, dt) {
  updateFx(view.fx, world, dt, view.random);
  for (const ev of world.events) {
    if (ev.type === 'grade') {
      view.ui.lastGrade = ev;
      view.ui.gradeAge = 0;
    }
    if (ev.type === 'scrape' && ev.entrant.isPlayer) view.cam.bump(Math.min(0.6, ev.intensity * 0.05));
    if (ev.type === 'contact' && (ev.a === world.player.car || ev.b === world.player.car)) view.cam.bump(Math.min(0.5, ev.intensity * 0.06));
    if (ev.type === 'surge') view.surges += 1;
  }
  view.ui.gradeAge += dt;
}

/** Call once per drawn frame. */
export function frameRaceView(view, world, dt) {
  view.cam.follow(world.player.car, dt, view.random);
}

export function drawRaceView(ctx, view, world, W, H) {
  const viewH = H - DASH_H;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, viewH);
  ctx.clip();
  view.cam.apply(ctx);
  drawTrack(ctx, world, view.art, view.cam);
  drawSkidMarks(ctx, view.fx);
  drawScenery(ctx, view.props, view.cam, world.time);
  const ordered = [...world.entrants].sort((a, b) => (a.isPlayer ? 1 : 0) - (b.isPlayer ? 1 : 0));
  ordered.forEach((e) => {
    if (view.cam.visible(e.car.x, e.car.y, 20)) drawCar(ctx, e.car, { player: e.isPlayer, number: world.entrants.indexOf(e) + 1 });
  });
  drawParticles(ctx, view.fx);
  // Driver tags over the cars near the player.
  ctx.font = 'bold 2.4px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const e of world.entrants) {
    if (!view.cam.visible(e.car.x, e.car.y, 10)) continue;
    const label = e.isPlayer ? 'YOU' : e.tag;
    ctx.fillStyle = 'rgba(10,12,18,0.7)';
    ctx.fillRect(e.car.x - 3.6, e.car.y - 6.6, 7.2, 2.9);
    ctx.fillStyle = e.isPlayer ? '#ffe14d' : '#ffffff';
    ctx.fillText(label, e.car.x, e.car.y - 4.4);
  }
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, viewH);
  ctx.clip();
  drawSpeedLines(ctx, world.player.car, W, viewH, world.time);
  // Night tracks get a vignette so the lamps glow.
  if (world.spec.cup === 'harbour' || world.spec.cup === 'cinder') {
    const g = ctx.createRadialGradient(W / 2, viewH / 2, viewH * 0.35, W / 2, viewH / 2, W * 0.7);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,10,0.45)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, viewH);
  }
  ctx.restore();
  drawRaceHud(ctx, world, view.ui, W, H);
}
