// One race: the track, its corners, eight cars on a two-by-two grid, the lights, and every physics step of the race.
// The browser game, the screenshot scenes and the tests all drive the same world, so what the screenshots show is
// what the game plays.
import { buildTrack, trackById } from '../track/track-catalog.js';
import { findCorners } from '../track/corner-finder.js';
import { buildSpeedProfile } from '../ai/speed-profile.js';
import { buildRacingLine } from '../ai/racing-line.js';
import { RIVALS, driveRival } from '../ai/rival-drivers.js';
import { carById } from '../physics/car-catalog.js';
import { createCar, stepCar, ROAD, KERB, GRASS } from '../physics/car-physics.js';
import { keepInsideBarrier } from '../physics/wall-scrape.js';
import { resolveCarContacts } from '../physics/car-contact.js';
import { projectOntoTrack, pointAt } from '../track/spline-track.js';
import { createLapCounter, createStartLights, runningOrder } from './race-control.js';
import { createGrader, SURGE_FULL } from './brake-board-grader.js';
import { createRandom } from '../core/seeded-random.js';

const SURGE_SECONDS = 2.4;
const PLAYER_ID = 'you';

function profileCar(spec) {
  return { grip: spec.grip, topSpeed: spec.topSpeed, accel: spec.accel * 0.8, brake: spec.brake * 0.85 };
}

export function createRaceWorld({ trackId, playerCarId, seed = 1, autopilot = false, laps, gridSlot = 5, playerName = 'You' }) {
  const random = createRandom(seed);
  const spec = trackById(trackId);
  const track = buildTrack(spec);
  const totalLaps = laps ?? spec.laps;
  const playerSpec = carById(playerCarId);
  const playerProfile = buildSpeedProfile(track, profileCar(playerSpec));
  const corners = findCorners(track, playerProfile);
  const line = buildRacingLine(track);
  const lights = createStartLights(random);

  // Grid: two columns, 9 m between rows, behind the line. The player starts from gridSlot (1-based).
  const drivers = RIVALS.map((r) => ({ id: r.id, name: r.name, tag: r.tag, carId: r.car, rival: r }));
  drivers.splice(Math.max(0, Math.min(7, gridSlot - 1)), 0, { id: PLAYER_ID, name: playerName, tag: 'YOU', carId: playerCarId, rival: null });
  const entrants = drivers.map((d, slot) => {
    const row = Math.floor(slot / 2);
    const side = slot % 2 === 0 ? -3.6 : 3.6;
    const at = pointAt(track, track.length - 14 - row * 9 - (slot % 2) * 3);
    const carSpec = carById(d.carId);
    const car = createCar(carSpec, at.x + at.nx * side, at.y + at.ny * side, Math.atan2(at.ty, at.tx));
    const isPlayer = d.id === PLAYER_ID;
    const rival = d.rival ?? { pace: 0.975, brakeBias: 0, lane: 0, wobble: 0.15, name: playerName };
    return {
      id: d.id, name: d.name, tag: d.tag, isPlayer, car, rival,
      profile: isPlayer ? playerProfile : buildSpeedProfile(track, profileCar(carSpec)),
      proj: projectOntoTrack(track, car.x, car.y),
      lapCounter: createLapCounter(track.length),
      lapTimes: [], lapStart: 0, finished: false, finishTime: 0, progress: 0,
      surface: 'road', boostTimer: 0, dodge: 0, scrapeCount: 0, topSpeed: 0,
    };
  });
  const player = entrants.find((e) => e.isPlayer);
  const grader = createGrader(corners, track.length);
  grader.seek(player.proj.s);

  const world = {
    track, spec, corners, line, lights, entrants, player, grader, totalLaps,
    time: 0, raceTime: 0, phase: 'lights', over: false, events: [], overAt: Infinity,
    get order() {
      return runningOrder(entrants);
    },
    positionOf(e) {
      return runningOrder(entrants).indexOf(e) + 1;
    },
    step(dt, input) {
      this.events = [];
      this.time += dt;
      if (this.phase === 'lights') {
        if (lights.isOut(this.time)) {
          this.phase = 'racing';
          this.events.push({ type: 'lights-out' });
        } else {
          for (const e of entrants) e.car.rpm = e.isPlayer ? 0.3 + 0.7 * Math.max(0, input.throttle ?? 0) : 0.55;
          return;
        }
      }
      this.raceTime += dt;
      const playerProgress = player.progress;
      for (const e of entrants) {
        let carInput;
        const ai = !e.isPlayer || autopilot || e.finished;
        if (ai) {
          const gap = e.progress - playerProgress;
          const pull = e.isPlayer ? 1 : 1 - Math.max(-1, Math.min(1, gap / 350)) * 0.045;
          carInput = driveRival(e, track, line, e.finished ? 0.75 : pull, this.raceTime);
        } else {
          carInput = { ...input };
        }
        // SURGE: the player's boost from clean corners; rivals get short bursts on long straights.
        if (e.isPlayer) {
          const wantsBoost = autopilot ? grader.surge >= SURGE_FULL : !!input.boost;
          if (wantsBoost && e.boostTimer <= 0 && grader.surge >= SURGE_FULL) {
            e.boostTimer = SURGE_SECONDS;
            this.events.push({ type: 'surge', entrant: e });
          }
          if (e.boostTimer > 0) grader.spend((SURGE_FULL / SURGE_SECONDS) * dt);
        } else if (e.boostTimer <= 0 && e.profile[(e.proj.index + 40) % track.samples.length] > e.car.spec.topSpeed * 0.97 && random() < 0.0008) {
          e.boostTimer = 1.4;
        }
        carInput.boost = e.boostTimer > 0;
        e.boostTimer = Math.max(0, e.boostTimer - dt);

        const half = track.width / 2;
        const off = Math.abs(e.proj.offset);
        const surface = off <= half ? ROAD : off <= half + 1.8 ? KERB : GRASS;
        e.surface = surface.name;
        stepCar(e.car, carInput, surface, dt);
        e.input = carInput;
        e.proj = projectOntoTrack(track, e.car.x, e.car.y, e.proj.index);
        const hit = keepInsideBarrier(e.car, track, e.proj);
        if (hit) {
          e.proj = projectOntoTrack(track, e.car.x, e.car.y, e.proj.index);
          e.scrapeCount += 1;
          hit.entrant = e;
          this.events.push(hit);
        }
        e.wallHit = !!hit;
        e.topSpeed = Math.max(e.topSpeed, e.car.speed);
        if (e.lapCounter.update(e.proj.s) && !e.finished) {
          e.lapTimes.push(this.raceTime - e.lapStart);
          e.lapStart = this.raceTime;
          if (e.lapCounter.laps >= totalLaps) {
            e.finished = true;
            e.finishTime = this.raceTime;
            this.events.push({ type: 'finish', entrant: e, position: entrants.filter((x) => x.finished).length });
          } else {
            this.events.push({ type: 'lap', entrant: e, lap: e.lapCounter.laps + 1 });
          }
        }
        e.progress = e.lapCounter.progress(e.proj.s);
      }
      // Rivals steer around a car just ahead of them.
      for (const e of entrants) {
        if (e.isPlayer && !autopilot) continue;
        let dodge = 0;
        for (const o of entrants) {
          if (o === e) continue;
          const ahead = o.progress - e.progress;
          if (ahead > 0 && ahead < 18) {
            const side = o.proj.offset - e.proj.offset;
            if (Math.abs(side) < 3.2) dodge = side > 0 ? -3.4 : 3.4;
          }
        }
        e.dodge += (dodge - e.dodge) * Math.min(1, dt * 3);
      }
      for (const hit of resolveCarContacts(entrants.map((e) => e.car))) this.events.push(hit);
      const gradeEvent = grader.update({
        s: player.proj.s, speed: player.car.speed, braking: player.car.braking,
        offTrack: player.surface === 'grass', wallHit: player.wallHit,
      });
      if (gradeEvent) this.events.push(gradeEvent);
      if (player.finished && this.overAt === Infinity) this.overAt = this.raceTime + 14;
      if (player.finished && (entrants.every((e) => e.finished) || this.raceTime >= this.overAt)) this.over = true;
      if (this.raceTime > 60 * 12) this.over = true; // a stuck race still ends
    },
    /** Final classification: finishers by time, then the rest by distance, their time estimated from their pace. */
    results() {
      const order = runningOrder(entrants);
      const leader = order[0];
      return order.map((e, i) => {
        const est = e.finished ? e.finishTime : this.raceTime + Math.max(0, (totalLaps * track.length - e.progress) / Math.max(20, e.car.speed));
        return {
          id: e.id, name: e.name, tag: e.tag, isPlayer: e.isPlayer, carName: e.car.spec.name, carId: e.car.spec.id,
          finished: e.finished, time: Math.round(est * 1000) / 1000, gap: i === 0 ? 0 : est - (leader.finished ? leader.finishTime : est),
          lapTimes: e.lapTimes.slice(), bestLap: e.lapTimes.length ? Math.min(...e.lapTimes) : null, position: i + 1,
          topSpeed: e.topSpeed,
        };
      });
    },
  };
  return world;
}
