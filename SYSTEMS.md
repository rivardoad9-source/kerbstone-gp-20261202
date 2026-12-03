# Systems (build order)

| # | System | File(s) | Status | Test notes |
|---|--------|---------|--------|------------|
| 1 | Seeded random + fixed timestep | core/seeded-random.js, core/fixed-timestep-120hz.js | pending | |
| 2 | Spline track (centreline, width, projection) | track/spline-track.js | pending | |
| 3 | Track catalog (12 tracks, 4 cups) | track/track-catalog.js | pending | |
| 4 | Corner finder + speed profile + brake boards | track/corner-finder.js, ai/speed-profile.js | pending | |
| 5 | Car catalog + car physics (grip, drift, surfaces) | physics/car-catalog.js, physics/car-physics.js | pending | |
| 6 | Barrier scrape + car contact | physics/wall-scrape.js, physics/car-contact.js | pending | |
| 7 | Race control (lights, laps, positions, finish) | race/race-control.js | pending | |
| 8 | Brake-board grader + SURGE | race/brake-board-grader.js | pending | |
| 9 | Rival drivers (racing line, braking, pack) | ai/racing-line.js, ai/rival-drivers.js | pending | |
| 10 | Championship points | race/championship.js | pending | |
| 11 | Input (keyboard + mouse) | input/keyboard-mouse.js | pending | |
| 12 | Track painter + scenery | render/track-painter.js, render/scenery.js | pending | |
| 13 | Car sprites + FX (skids, smoke, sparks, speed lines) | render/car-sprites.js, render/fx-skids-sparks.js, render/speed-lines.js | pending | |
| 14 | Camera | render/camera.js | pending | |
| 15 | HUD (lap, pos, speed, lights, cards, minimap) | hud/*.js | pending | |
| 16 | Screens (title, garage, cup select, results, podium) | screens/*.js | pending | |
| 17 | Audio (engine synth, screech, scrape, beeps) | audio/engine-synth.js | pending | |
| 18 | Screenshot scenes | shots/screenshot-scenes.js | pending | |
