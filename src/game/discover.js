/* What there is to find in the city, and what has been found: landmarks, stations and neighbourhoods */

export const RADII = { landmark: 80, station: 60, area: 250 }; // metres

/** Everything to find: { key, kind, x, z } with a name by language, or the station */
export const placesOf = ({ sights = [], stations = [], areas = [] }) => [
  ...sights.map(({ name, x, z }) => ({ key: `landmark:${name.en}`, kind: 'landmark', name, x, z })),
  ...stations.map((station) => ({ key: `station:${station.id}`, kind: 'station', station, x: station.x, z: station.z })),
  ...areas.map(({ name, x, z }) => ({ key: `area:${name.en}`, kind: 'area', name, x, z })),
];

/** Those in reach of a place that have not been found yet */
export const findAt = (places, found, x, z) =>
  places.filter((place) => !found.has(place.key) && Math.hypot(place.x - x, place.z - z) <= RADII[place.kind]);

/** The keys that were kept as text, see localStorage */
export const readFound = (text) => {
  try {
    const list = JSON.parse(text);
    return new Set(Array.isArray(list) ? list : []);
  } catch {
    return new Set();
  }
};
