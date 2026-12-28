# Modelling a landmark

A landmark is code: a function that puts walls, domes and roofs together in metres. There are no 3D files to download. Good ones to read first: `cities/bangalore/landmarks/vidhana-soudha.js` and `cities/bangalore/landmarks/heritage.js`.

## 1. Measure before you draw

- **Outline:** from OpenStreetMap. This lists the footprints around a place, in metres (name, latitude, longitude, radius):

  ```bash
  work/venv/bin/python tools/find_buildings.py ID work/ID 'City Hall,55.6759,12.5698,80'
  ```

  Never guess a footprint.

- **Height:** the published one, of the whole and of its parts.
- **Looks:** at least three photos from different sides, and one from above. Write down: how many bays and storeys, which parts stand out, colours in daylight, what stands on the ground around it.
- Places are in metres from the middle of the city, x to the east and z to the south. `toMetres(lat, lon)` in `src/core/city.js` converts.

## 2. Build it

`cities/ID/landmarks/index.js`:

```js
import { STONE } from '../../../src/engine/city/landmark-builder.js';
import { dome } from '../../../src/engine/city/landmark-parts.js';

const PALE = [0.62, 0.58, 0.5];

const cityHall = {
  x: 420, // the middle, in metres
  z: -130,
  angle: 0.3, // radians
  room: [60, 40], // houses of the map in this area make way
  boxes: [[0, 0, 54, 32, 22]], // x, z, width, depth, height: what nobody walks or flies through
  make(b) {
    b.box([54, 18, 32], [0, 0, 0], PALE, { wall: STONE, bay: 4, storey: 4.5 });
    dome(b, 7, 9, [0, 18, 0], PALE);
  },
};

export const LANDMARKS = [cityHall];
```

And in `cities/ID/scene.js`:

```js
import { LANDMARKS } from './landmarks/index.js';

export default plainScene({ towers, landmarks: LANDMARKS, boards: [...] });
```

Pieces to build with, all in `src/engine/city/`:

| File                  | Pieces                                                              |
| --------------------- | ------------------------------------------------------------------- |
| `landmark-builder.js` | `box`, `walls`, `tier`, `round`, `quad`, and what a wall is made of |
| `landmark-parts.js`   | `dome`, `minaret`, `strut`, stadiums, floodlights, towers           |
| `monument-parts.js`   | arches, portals, arcades, columns, battlements, steps, ponds        |
| `gothic-parts.js`     | arched windows, tiled roofs, gables, pinnacles, verandas, clocks    |
| `statue-parts.js`     | statues                                                             |
| `gardens.js`          | rows of trees, scattered trees, visitors                            |

- Shape first, then the parts that make people recognise it, then small things.
- Two surfaces at the same height flicker: leave a few centimetres between them.
- A tower that the map already has with its real outline is drawn by itself, from `towers.json`. Leave it out there when you model it.
- No logos, and no names on walls that are not on the real building.

## 3. Look at it

With `npm run dev`, in the console of the browser:

```js
metroWorld.rig.goTo({ x: 420, z: -130, d: 120, p: 0.25, a: 0.6 }, 1); // d: metres away, p: tilt, a: direction
```

Look from four sides at 100 to 200 metres, then from 10 to 20 metres at eye level, then at night. Compare with the photos:

- Are the proportions right? Count the bays and the storeys.
- Does it stand on the ground, on the right spot, turned the right way? Do streets or trees run through it?
- Does anything flicker while the camera moves?
- Would somebody who lives there recognise it at once?

If one answer is no, correct it before the next landmark. A box with a texture is not done.
