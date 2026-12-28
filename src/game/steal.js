/* Taking a vehicle out of the streets: which one is in reach, how it drives, and where it is left. Metres and metres a second */
export const REACH = 4;

// by the role of a vehicle, see engine/city/traffic.js. room: kept free around it
export const HANDLING = {
  two: { top: 19, boost: 30, room: 0.6 },
  car: { top: 22, boost: 33, room: 1.05 },
  van: { top: 18, boost: 27, room: 1.2 },
  rickshaw: { top: 15, boost: 24, room: 1.05 },
  bus: { top: 13, boost: 19, room: 1.5 },
  coach: { top: 16, boost: 24, room: 1.5 },
};

/** From a place to the middle line of a vehicle: { x, z, dirX, dirZ, long } */
export const awayFrom = ({ x, z, dirX, dirZ, long = 0 }, fromX, fromZ) => {
  const along = Math.max(-long / 2, Math.min(long / 2, (fromX - x) * dirX + (fromZ - z) * dirZ));
  return Math.hypot(fromX - x - dirX * along, fromZ - z - dirZ * along);
};

/** The closest one that can be taken within some metres, or null. People can't */
export const nearestVehicle = (vehicles, x, z, metres = REACH) => {
  let best = null,
    closest = metres;
  for (const vehicle of vehicles) {
    if (!(vehicle.role in HANDLING)) continue;
    const away = awayFrom(vehicle, x, z);
    if (away > closest) continue;
    closest = away;
    best = vehicle;
  }
  return best;
};

/** Takes a vehicle off the road or from the kerb. Returns it as one that somebody drives, or null when it is gone already */
export const takeFrom = (vehicle, moving, standing) => {
  const list = moving.includes(vehicle) ? moving : standing,
    index = list.indexOf(vehicle);
  if (index < 0) return null;
  list.splice(index, 1);
  const { type, paint } = vehicle,
    { x, z, dirX, dirZ } = vehicle.place ?? vehicle;
  return { role: type.role, type, paint, x, z, dirX, dirZ };
};

/** A driven one stays where it was left */
export const parkAt = (guest, standing) => standing.push(Object.assign(guest, { isStanding: true, isLeft: true }));
