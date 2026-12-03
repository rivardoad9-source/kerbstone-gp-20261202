# Systems (build order)

| # | System | File(s) | Status | Test notes |
|---|--------|---------|--------|------------|
| 1 | Seeded random + fixed timestep | core/seeded-random.js, core/fixed-timestep-120hz.js | done | unit tests + browser play-test 3 Dec |
| 2 | Spline track (centreline, width, projection) | track/spline-track.js | done | unit tests + browser play-test 3 Dec |
| 3 | Track catalog (12 tracks, 4 cups) | track/track-catalog.js | done | unit tests + browser play-test 3 Dec |
| 4 | Corner finder + speed profile + brake boards | track/corner-finder.js, ai/speed-profile.js | done | unit tests + browser play-test 3 Dec |
| 5 | Car catalog + car physics (grip, drift, surfaces) | physics/car-catalog.js, physics/car-physics.js | done | unit tests + browser play-test 3 Dec |
| 6 | Barrier scrape + car contact | physics/wall-scrape.js, physics/car-contact.js | done | unit tests + browser play-test 3 Dec |
| 7 | Race control (lights, laps, positions, finish) | race/race-control.js | done | unit tests + browser play-test 3 Dec |
| 8 | Brake-board grader + SURGE | race/brake-board-grader.js | done | unit tests + browser play-test 3 Dec |
| 9 | Rival drivers (racing line, braking, pack) | ai/racing-line.js, ai/rival-drivers.js | done | unit tests + browser play-test 3 Dec |
| 10 | Championship points | race/championship.js | done | unit tests + browser play-test 3 Dec |
| 11 | Input (keyboard + mouse) | input/keyboard-mouse.js | done | unit tests + browser play-test 3 Dec |
| 12 | Track painter + scenery | render/track-painter.js, render/scenery.js | done | unit tests + browser play-test 3 Dec |
| 13 | Car sprites + FX (skids, smoke, sparks, speed lines) | render/car-sprites.js, render/fx-skids-sparks.js, render/speed-lines.js | done | unit tests + browser play-test 3 Dec |
| 14 | Camera | render/camera.js | done | unit tests + browser play-test 3 Dec |
| 15 | HUD (lap, pos, speed, lights, cards, minimap) | hud/*.js | done | unit tests + browser play-test 3 Dec |
| 16 | Screens (title, garage, cup select, results, podium) | screens/*.js | done | unit tests + browser play-test 3 Dec |
| 17 | Audio (engine synth, screech, scrape, beeps) | audio/engine-synth.js | done | unit tests + browser play-test 3 Dec |
| 18 | Screenshot scenes | shots/screenshot-scenes.js | done | unit tests + browser play-test 3 Dec |
