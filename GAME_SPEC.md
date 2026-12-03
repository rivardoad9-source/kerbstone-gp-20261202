# KERBSTONE GP — game spec

Entry for make.fun's "Make the best racing game" bounty (best-racing-game-20261202-2000).

- **Genre:** top-down circuit racing against a field of 7 named rivals.
- **Platform:** desktop browser, keyboard and mouse (menus clickable, mouse can steer).
- **Art:** drawn in code on Canvas 2D: vector cars with distinct silhouettes, themed tracks, no image files, no web fonts.
- **Scope:** full small game: 4 cups x 3 tracks, 8 cars, single races and a cup championship, a polish pass.
- **Offline:** static files under game/, no network request, no library.

## The one rule

**Brake at the board, own the apex.** Every corner has brake boards (3-2-1) before it. Brake inside the right board
window and carry the right speed through the apex for a CLEAN corner. Clean corners charge SURGE; a full SURGE bar is a
boost you fire on the exit (Shift or right mouse). Late braking runs you wide onto the grass or into the wall (scrape,
sparks, lost speed); early braking is safe but slow. Rivals brake on their own points, so the field stays close.

## Core loop

Pick a car (8, each with its own grip, power, weight and drift) and a cup. Lights go out, the grid of 8 launches.
Each corner is a decision: where to brake, which line to take, when to spend SURGE. Three laps, a chequered finish line
that ends the race and freezes the order, a podium, points, then the next track of the cup.

## Must show in screenshots (judge criterion 1)

Recognisable track shape (minimap + kerbs + the track itself), the car on it, LAP n/3, a big speed readout, position,
the finish line gantry, and the results/podium that the finish produces.
