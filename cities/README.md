# Cities

`src/` can draw any city. What belongs to one is here in `cities/NAME/`, and its data in `public/data/NAME/`.

## A new city

```bash
npm run city -- Pune
```

This writes a small folder that works at once, with plain houses and vehicles. The rest is up to you, in any order. What each file is for:

| File          | What it holds                                                                                                |
| ------------- | ------------------------------------------------------------------------------------------------------------ |
| `city.json`   | Name, middle, metres in a degree, and `squares`: west, north, width and height in km. Its country, see below |
| `build.json`  | For the scripts: lines with their times, fares, places people search for. Run the command again after it     |
| `index.js`    | For the planner and the panel. It loads first, so no models here                                             |
| `scene.js`    | For the 3D view                                                                                              |
| `metro.json`  | How lines and stations are shown: letters, first suggestions, the sample trip                                |
| `sights.json` | The tour: `x`, `z`, distance `d`, tilt `p` and direction `a` of the camera                                   |
| `towers.json` | The highest towers with their outlines, made by `build_towers.py`                                            |

Places are in metres from the middle: x to the east, z to the south. With `npm run dev`, `metroWorld.view` in the console of the browser says where the camera looks.

**The times and fares in `build.json` are examples.** Put in the published ones before you show a city to anyone: `first` and `last` train,
`every`: minutes between trains in rush hours and outside, and `fares`: up to how many km, and the price.

Without a metro there are no lines in `build.json`, and the app opens without the trip planner.

## Its country

These keys of `city.json` are filled in by the command. Without them it is India.

| Key             | What it does                                                                                          |
| --------------- | ----------------------------------------------------------------------------------------------------- |
| `country`       | Two letters, such as `DK`. Autos, sarees and kurtas are only seen in South Asia                       |
| `timeZone`      | Such as `Europe/Copenhagen`: the clock, the light and the trains                                      |
| `drivesOnRight` | The side of traffic, bus stops, signals and the doors of buses                                        |
| `currency`      | The sign before prices, such as `€`. Not filled in outside India: add it once the fares are real ones |

## What makes it look like itself

Look at `bangalore/` for a complete one.

| In `index.js`        | What it does                                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------------------------------ |
| `look`               | Colours of walls, roofs, ground, trees, water and haze. All there are, with notes: `src/engine/city/look.js` |
| `look.urban`         | From 0 to 1: how much of the ground between houses is paved                                                  |
| `look.grassy`        | From -0.3 to 0.3: less or more grass                                                                         |
| `look.weeds`         | From 0 to 1: how much green grows on lakes. 0 for the sea                                                    |
| `shops`, `busStop`   | Signs over the shops with their font, colours of the shelters                                                |
| `lamps`              | Strings of lights along a shore or an avenue: `{ every, colour, points }`                                    |
| `languages`, `words` | Languages of the app. `src/i18n/city-words.js` puts the name of the city into the texts                      |
| `opening`            | Pictures for the first two seconds: day, dusk and night                                                      |
| `hasAirport`         | There is an `airport.json`: runways, terminals and planes                                                    |

| In `scene.js`        | What it does                                                                                                   |
| -------------------- | -------------------------------------------------------------------------------------------------------------- |
| `landmarks`          | Buildings of your own, from the pieces in `src/engine/city/landmark-parts.js`. Houses in their `room` make way |
| `vehicles`           | Buses, autos, taxis: `mix` is how often each kind is seen, `types` are the models                              |
| `surfaces`, `parked` | Lawns and squares around the landmarks, and vehicles that stand there                                          |
| `bridges`            | Roads that are lifted: a line, a width and a height, and for ramps `ends` and `widths`. See `bridge-model.js`  |
| `airport`            | `{ buildings, planes, lamps }`: terminals of your own instead of plain halls. See `bangalore/airport/`         |

A sight with `isFar: true` is in the list but not on the tour.

## Two rules

- Nothing in this folder may import `src/core/city.js` or `src/core/city-scene.js`. They import this folder, and both would wait for each other.
- Take outlines from open maps and look at photos for the rest. No logos.

`CITY=pune npm test` checks trips, search, exits and texts of a city.

## Building a landmark

`cities/bangalore/landmarks/vidhana-soudha.js` is a good one to start from. A landmark is `{ x, z, angle, room, boxes, trees, people, make(b) }`, and `landmarkSet` puts them together.

| File in `src/engine/city` | Pieces                                                                                        |
| ------------------------- | --------------------------------------------------------------------------------------------- |
| `landmark-builder.js`     | `b` itself: walls, tiers, round shapes, vaults, and what a wall is made of (`STONE`, `JALI`…) |
| `monument-parts.js`       | Pointed arches, portals, arcades, columns, domes, battlements, steps, ponds                   |
| `gothic-parts.js`         | Storeys with arched windows, tiled roofs, gables, pinnacles, verandas, clocks                 |
| `statue-parts.js`         | Statues from smooth rings: standing, seated, dancing                                          |
| `landmark-parts.js`       | Stadiums, floodlights, towers                                                                 |
| `gardens.js`              | Rows of trees, scattered trees, visitors                                                      |
| `offices.js`              | Office blocks from their outlines, in seven looks (`offices.json`, see below)                 |
| `rail-yard.js`            | A big railway station: platforms, tracks, long trains, foot bridges                           |

`PLAIN` walls suit smooth things; without it a wall shows blocks of stone. Never put two surfaces at the same height: they flicker.

### Where the map is wrong or thin

Some keys of `build.json` help the scripts. All are optional, and `cities/bangalore/build.json` uses several of them:

| Key         | Meaning                                                                                                                |
| ----------- | ---------------------------------------------------------------------------------------------------------------------- |
| `huts`      | Outlines of areas so dense that the map has only some of their houses. They are filled with small ones                 |
| `offices`   | A district of offices to draw with real outlines: its area, heights and names. `build_offices.py` makes `offices.json` |
| `models`    | `[lat, lon, radius]`: no plain houses here                                                                             |
| `towers`    | Towers the map lacks: `[lat, lon, width, depth, angle, height]`                                                        |
| `notTowers` | Names of buildings with a wrong height                                                                                 |

## Vehicles

`makeCar` knows `hatchback`, `sedan`, `suv`, `van` and `classic`; `makeCityBus` takes bands, words and boards. Vehicles further than 95 metres away are drawn from a simpler `farParts`. For a parking place use `besideRoad` from `src/engine/city/outlines.js`: it gives the ground and the vehicles.
