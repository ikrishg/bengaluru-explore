# Bengaluru explore

Bengaluru in 3D, in the browser: every house, street and tree from open map data, traffic, day and night, and a metro that runs.

![Bangalore](docs/city.webp)

- **Explore:** pick a place to start, walk the streets, discover landmarks, stations and neighbourhoods, take a car, auto, bus or two-wheeler from
  the street, and get on the next train at a station.
- **Look around:** from above, behind a bus, or on a tour of the landmarks.
- **The metro:** trains, stations, tunnels, and trips from door to door with the right exit. It can be switched off.
- **Light:** the city opens with about 3 to 4 MB and streams the rest. It lowers its detail by itself on slow devices, and works on phones.
- **Another city:** ask Claude Code or Codex for it, or run one command. Bangalore is the city that ships with this repo.

## Quick start

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
git clone --depth 1 https://github.com/ikrishg/bengaluru-explore.git
cd bengaluru-explore
npm install
npm run dev
```

Open http://127.0.0.1:5190.

To play with others, run `npm run dev:room` in a second terminal, beside `npm run dev`. It is the room server, on port 5192
(`ROOM_PORT` changes it); Vite passes `/api/room` on port 5190 on to it. Deployed on Netlify, `netlify/server/` is the room.

## Your city, made by your AI

Add the skill to Claude Code, Codex, or another agent that reads skills:

```bash
npx skills add prabhat-gp/urbn3d
```

Then ask for a city:

> Make Copenhagen in 3D

It gets this code, builds the city from open map data and gives you a link. Then it matches the colours, taxis and buses, models the famous places after photos, and checks what it made. Go on from there: "make the opera house better", "add a taxi game", "put it online".

You need git, Node.js 20.19 or newer, Python 3.11 or newer, and up to 1 GB for the downloads. The map data needs no account and no key. The work of the AI runs on your own plan. What it follows is in [skills/3d-city](skills/3d-city/SKILL.md).

## Your city, by hand

The same without an AI. You also need Python 3.11 or newer. This looks the city up, downloads the open data, and builds it:

```bash
npm run city -- Pune
```

Then open `?city=pune`. Pune took 5 minutes on an old laptop with a fast line, and 0.4 GB in `work/`, which you can delete afterwards. More choices:

| Choice                 | What it does                                                                                       |
| ---------------------- | -------------------------------------------------------------------------------------------------- |
| `--km 8`               | How far the city goes to each side. Without it, as far as the metro does, or 6 where there is none |
| `--at 18.5204,73.8567` | The middle, if the name is not found                                                               |
| `--like bangalore`     | Whose colours it starts with. Without it, dry ones in South Asia and green ones elsewhere          |

What comes out has real houses, streets, trees, water, towers, metro lines, stations and exits. Landmarks, colours, buses and signs are what makes
it that city: [cities/README.md](cities/README.md) says how to add them.

The clock, the sun and the side of the road follow the country. A city without a metro opens without the trip planner. Outside South Asia there are
taxis in place of auto rickshaws, and no prices until you put them in.

Where the map is thin, so is the city: the best ones are those that OpenStreetMap knows well.

## Commands

| Command            | What it does                                                                                          |
| ------------------ | ----------------------------------------------------------------------------------------------------- |
| `npm run dev`      | Starts the site and updates it while you edit                                                         |
| `npm run dev:room` | Starts the room for playing with others, beside `npm run dev`                                         |
| `npm run city`     | Builds the data of a city                                                                             |
| `npm run build`    | Builds the site into `dist/`: plain files for any web server. `VITE_CITY=NAME` chooses the first city |
| `npm run preview`  | Shows the built site                                                                                  |
| `npm test`         | Tests trips, exits, search and texts. `CITY=NAME` in front for another city                           |
| `npm run check`    | Formatting, lint, tests and build: run it before you commit                                           |

## Structure

```
src/
  start.js       the opening film at once, then the rest
  main.js        starts the planner and a flat map first, then the 3D city
  app.js         clicks, keys and links
  world.js       puts the 3D view together: engine, metro and one city
  core/          which city, and its data
  engine/        what every city shares: picture, light, camera, houses, streets, traffic, vehicles
  metro/         the metro as a layer on top: trains, stations, tunnels, trip planning
  plain/         what a new city starts with
  ui/            the panel, one file for each part of it
  i18n/          the texts in Hindi and Kannada; English is the key
  styles/
cities/NAME/     what only this city has: colours, landmarks, vehicles, the tour
public/data/NAME/  the data the scripts make
tools/           the scripts
skills/          what an AI agent follows to make a city
tests/
```

## Good to know

- Bangalore follows the published timetable. In a city that was just built, the times of the trains are only examples.
- Visits are not counted, unless you build with `VITE_CLARITY` set to a Microsoft Clarity project. The location of a person stays on the device.
- Heights of most houses are estimated from space, so a single house can be wrong.

## Contributing

Branch from `qa` and open the pull request to `qa`; `main` only gets what was checked there. Run `npm run check` first. The data of a city is about 20 MB and git keeps every version of it, so commit `public/data/` only when the data itself changed.

## Licence

Code: [MIT](LICENSE). Data: ODbL and CC BY 4.0, see [DATA-LICENCES.md](DATA-LICENCES.md). Not connected with any metro or bus company.
