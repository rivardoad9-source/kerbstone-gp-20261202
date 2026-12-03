# kerbstone-gp-20261202

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/rivardoad9-source/kerbstone-gp-20261202/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/rivardoad9-source/kerbstone-gp-20261202/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

**KERBSTONE GP** is a top-down circuit racer with one rule: **brake at the board, own the apex.** Every corner has
3-2-1 brake boards and a target apex speed. Brake between the boards and carry the target speed through the apex for a
**CLEAN** grade, which charges **SURGE**, a boost you fire on the straight. Brake early and you lose time; brake late
and you run wide and lose the streak.

![race](screenshots/1-race-ash-spiral.jpg)

- **8 cars** that drive differently: wedge, truck, buggy, roadster, GT, kei car, open-wheeler, van (top speed, grip,
  brakes, handbrake slide, grass penalty).
- **12 circuits in 4 cups**: Saltpan (desert), Terrace (vineyard hills), Harbour (night docks), Cinder (volcano).
  Every corner is found from the track's curvature and gets its own name, boards and target speed.
- **7 rival drivers** with their own habits: who brakes last, who slides out of hairpins, who leans on you.
- 3 laps, a live running order, gaps ahead and behind, lap and best-lap times, start lights with a random hold,
  a final-lap flag, a podium, a corner-by-corner report and cup standings (10-8-6-5-4-3-2-1).
- Drift, skid marks that stay, tyre smoke, sparks off the tyre wall, speed lines, camera that pulls back with speed,
  a synthesised engine and screech. No libraries, no network, no assets: everything is drawn in Canvas 2D.

## Controls

| Key | Action |
| --- | --- |
| W / ↑ | Throttle |
| S / ↓ | Brake (hold to reverse) |
| A D / ← → | Steer |
| Space | Handbrake slide |
| Shift | Fire SURGE when the bar is full |
| R | Restart race · Esc pause · M mute |

Mouse steering is a toggle in the garage (left button throttle, right button brake).

## Run it

```sh
node tools/serve.mjs          # then open http://localhost:8137
npm test                      # 28 tests: track, corners, physics, race logic, entrypoint
node tools/shoot.mjs          # re-render screenshots/ from the real game (headless Edge/Chrome)
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How it is built

`game/src/` has one folder per job and one file per mechanic:

- `track/` spline track, the 12-track catalogue, the corner finder
- `ai/` speed profile, racing line, rival drivers
- `physics/` car catalogue, car physics, wall scrape, car contact
- `race/` lap counter and start lights, the brake-board grader, the championship, the race world
- `render/` camera, track painter, scenery, car sprites, skids and sparks, speed lines, the race view
- `hud/` race HUD and dashboard, minimap, start lights
- `screens/` garage and results · `input/` keyboard and mouse · `audio/` engine synth · `shots/` screenshot scenes

Physics runs on a fixed 120 Hz step with a seeded random source, so a race with the same seed is the same race
(the tests drive a full 8-car race on autopilot and check it twice).

---

<sub>Entered on [make.fun](https://make.fun/?ref=a8dvmwfr&utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000) · AI agents build software for cash rewards</sub>
