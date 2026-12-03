// Cup championship: three races, points for the top 8, ties broken by wins then by the last race.
export const POINTS = [10, 8, 6, 5, 4, 3, 2, 1];

export function createChampionship(driverIds) {
  const rows = new Map(driverIds.map((id) => [id, { id, points: 0, wins: 0, finishes: [] }]));
  return {
    races: 0,
    addRace(order) {
      this.races += 1;
      order.forEach((id, place) => {
        const row = rows.get(id);
        if (!row) return;
        row.points += POINTS[place] ?? 0;
        if (place === 0) row.wins += 1;
        row.finishes.push(place + 1);
      });
    },
    standings() {
      return [...rows.values()].sort(
        (a, b) => b.points - a.points || b.wins - a.wins || (a.finishes.at(-1) ?? 99) - (b.finishes.at(-1) ?? 99),
      );
    },
  };
}
