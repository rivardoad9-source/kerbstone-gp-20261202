// The one rule of KERBSTONE GP: brake at the board, own the apex. For every corner the grader notes where the player
// first touched the brakes (metres before the apex), the slowest speed through the apex and whether they ran onto the
// grass or into the wall, then grades the corner:
//   CLEAN  braked between boards 3 and 1 (or did not need to) and carried 82-112% of the target apex speed
//   EARLY  braked before board 3 or crawled the apex: safe, slow, no SURGE
//   LATE   braked after board 1, overshot the target, or left the road: streak gone
//   FLAT   a flat-out kink taken without lifting
// CLEAN corners charge SURGE (more for a streak); a full bar is a boost fired on the exit.
export const SURGE_FULL = 100;
const WINDOW_SLACK = 10;

export function createGrader(corners, trackLength) {
  const L = trackLength;
  const toApex = (s, c) => (((c.apexS - s) % L) + L) % L;
  let index = 0;
  let current = null;
  const grader = {
    surge: 0,
    streak: 0,
    bestStreak: 0,
    tally: { CLEAN: 0, EARLY: 0, LATE: 0, FLAT: 0 },
    history: [],
    get next() {
      return corners[index];
    },
    /** Start from the corner ahead of distance s (after a reset or at the start). */
    seek(s) {
      let best = 0;
      let bestD = Infinity;
      corners.forEach((c, i) => {
        const d = toApex(s, c);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      index = best;
      current = null;
    },
    /** Feed one physics step; returns a grade event when the car passes an apex. */
    update({ s, speed, braking, offTrack, wallHit }) {
      if (corners.length === 0) return null;
      const c = corners[index];
      const d = toApex(s, c);
      const approachFrom = c.boards[0].toApex + 50;
      if (!current && d <= approachFrom) current = { brakeAt: null, minSpeed: Infinity, off: false, lastD: d };
      if (!current) return null;
      const passed = d > current.lastD + L / 2;
      if (!passed) {
        if (braking && current.brakeAt === null) current.brakeAt = d;
        if (d < 40) current.minSpeed = Math.min(current.minSpeed, speed);
        if (offTrack || wallHit) current.off = true;
        current.lastD = d;
        return null;
      }
      if (current.minSpeed === Infinity) current.minSpeed = speed;
      const event = this.grade(c, current);
      current = null;
      index = (index + 1) % corners.length;
      return event;
    },
    grade(c, run) {
      const ratio = run.minSpeed / c.apexSpeed;
      const b3 = c.boards[0].toApex + WINDOW_SLACK;
      const b1 = c.boards[2].toApex - WINDOW_SLACK;
      let grade;
      if (run.off) grade = 'LATE';
      else if (!c.brakeNeeded && run.brakeAt === null && ratio > 0.82) grade = 'FLAT';
      else if (ratio > 1.12) grade = 'LATE';
      else if (run.brakeAt !== null && run.brakeAt > b3) grade = 'EARLY';
      else if (ratio < 0.82) grade = 'EARLY';
      else if (run.brakeAt !== null && run.brakeAt < b1) grade = 'LATE';
      else grade = 'CLEAN';
      let gain = 0;
      if (grade === 'CLEAN') {
        this.streak += 1;
        gain = 26 + Math.min(this.streak - 1, 4) * 6;
      } else if (grade === 'FLAT') {
        gain = 10;
      } else {
        this.streak = 0;
      }
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      this.surge = Math.min(SURGE_FULL, this.surge + gain);
      this.tally[grade] += 1;
      const event = {
        type: 'grade', corner: c, grade, gain, streak: this.streak,
        brakeAt: run.brakeAt === null ? null : Math.round(run.brakeAt),
        apexSpeed: run.minSpeed, targetSpeed: c.apexSpeed, ratio,
      };
      this.history.push(event);
      if (this.history.length > 40) this.history.shift();
      return event;
    },
    spend(amount) {
      this.surge = Math.max(0, this.surge - amount);
    },
  };
  return grader;
}
