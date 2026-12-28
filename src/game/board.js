/* Taking the metro from the street, without a planned trip */
export const ENTER = 45; // metres from a station

/** The closest station within reach, or null */
export const stationNear = (stations, x, z, metres = ENTER) => {
  let best = null,
    closest = metres;
  for (const station of stations) {
    const away = Math.hypot(station.x - x, station.z - z);
    if (away > closest) continue;
    closest = away;
    best = station;
  }
  return best;
};

/**
 * The next train from a station in one direction of its board. to: where it has to end.
 * Returns { run, offset, from, dep }: from is the place of the station in the pattern of the run, dep the time of day it leaves
 */
export const nextRun = (planner, station, { line, dir, to }, day, time) => {
  const found = planner
    .departuresFrom(station, day, time)
    .find((one) => one.line == line && String(one.dir) == String(dir) && one.towards.i == to);
  if (!found) return null;
  const { run, dep } = found,
    { pattern, start } = run,
    // a ring calls twice: the call that this departure is. offset: a day, for a train of the evening before
    from = [pattern.first.get(station), pattern.at.get(station)].find((i) => (start + pattern.d[i] - dep) % 86400 == 0);
  return { run, offset: start + pattern.d[from] - dep, from, dep };
};

/** The first station after `from` that the train has not left, at a time of the run: its place in the pattern */
export const nextStop = ({ start, pattern }, time, from) => {
  let i = from + 1;
  while (i < pattern.s.length - 1 && start + pattern.d[i] < time) i++;
  return Math.min(i, pattern.s.length - 1);
};
