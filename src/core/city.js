/* The city that is shown: a folder in cities/. Another one is asked for in the address, ?city=NAME */

const files = import.meta.glob('../../cities/*/index.js'),
  folderOf = (path) => path.split('/').at(-2),
  names = import.meta.glob('../../cities/*/city.json', { eager: true, import: 'name' }),
  byName = Object.fromEntries(Object.entries(files).map(([path, load]) => [folderOf(path), load]));

export const CITY_NAMES = Object.keys(byName);
/** What each city is called: { en, hi, … } */
export const CITY_TITLES = Object.fromEntries(Object.entries(names).map(([path, name]) => [folderOf(path), name]));
export const FIRST_CITY = import.meta.env.VITE_CITY || 'bangalore';

const asked = new URLSearchParams(location.search).get('city'),
  id = CITY_NAMES.includes(asked) ? asked : FIRST_CITY;

/** Everything that belongs to one city: see cities/README.md */
export const CITY = { id, ...(await byName[id]()).default };

/** Metres east and south of the middle of the city */
export const toMetres = (lat, lon) => ({ x: (lon - CITY.lon) * CITY.metresPerLon, z: (CITY.lat - lat) * CITY.metresPerLat });

/** The address of another city, in the same language */
export const addressOf = (city) => {
  const url = new URL(location.href);
  url.hash = '';
  if (city == FIRST_CITY) url.searchParams.delete('city');
  else url.searchParams.set('city', city);
  return url.href;
};
