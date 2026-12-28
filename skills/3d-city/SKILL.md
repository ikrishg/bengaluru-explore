---
name: 3d-city
description: Builds any real city in the world in 3D in the browser from open map data, with streets, traffic, day and night, its metro and hand-modelled landmarks, and changes it afterwards. Use when somebody asks to make, build or see a city in 3D ("make Tokyo in 3D", "build my city"), or to add a landmark, vehicle, game, tour or other feature to a city made with urbn3d, or to put one online.
license: MIT
compatibility: Needs git, Node.js 20.19 or newer, Python 3.11 or newer, internet, and about 2 GB of free disk space
---

# A real city in 3D

The code is [urbn3d](https://github.com/prabhat-gp/urbn3d). One command builds a plain city from open map data. Your part is what a script can't do: make it look like _that_ city, model its famous places, and check the result.

Give the person the link as soon as the plain city stands. Everything after that happens while they already look around.

## Before you start

Ask at most these two things, in one message, and only what the request leaves open. If there is no answer, take the defaults.

1. **How large?** The centre (`--km 4`, quick, the default) or more. Large cities take long and get heavy: above `--km 8` say so first.
2. **Which places matter most?** Suggest five famous ones. They may just say yes.

Tell them once: 0.2 to 1 GB of downloads, 5 to 30 minutes until the first look.

## 1. Set up

- Check `node --version`, `python3 --version`, `git --version`. If something is missing or too old, say what to install and stop. Don't install system software without asking.
- If the current folder or one below it is already urbn3d (`package.json` says `"name": "urbn3d"`), use it. Otherwise:

```bash
git clone --depth 1 https://github.com/prabhat-gp/urbn3d.git && cd urbn3d && npm install
```

If the clone fails with a message about the object format, git is too old for this repository: it needs 2.29 or newer.

## 2. Build the plain city

```bash
npm run city -- "Copenhagen" --km 4
```

- Run it in the background and tell the person which step it is at. It prints each one.
- If it stops, run **the same command again**: what is downloaded stays. The map servers are free and shared, so wait a minute between attempts and never run two at once.
- "OpenStreetMap has no city called …", or a wrong city of the same name: add `--at LATITUDE,LONGITUDE`. Check the coordinates it prints against the place that was meant.
- The folder is called after the name: `cities/copenhagen`, opened with `?city=copenhagen`.
- It starts with green and grey colours, or Bangalore’s colours in South Asia. `--like bangalore` uses those colours for a city elsewhere.

Then start the site in the background and **give the link at once**:

```bash
npm run dev     # http://127.0.0.1:5190/?city=copenhagen
```

A wrong `?city=` silently opens Bangalore, so look that the right city is shown.

## 3. Make it look like that city

Read `cities/README.md` first: it lists every file and key. `cities/bangalore/` is a complete example. In this order, as each step shows more than the next:

1. **Colours.** Look at photos from above and from the street. Copy the look that `index.js` imports into `cities/ID/look.js`, change walls, roofs, ground, grass, trees, water and haze, and import that file instead. Roofs count most: they are what one sees from above.
2. **Vehicles.** Pass `vehicles: { mix, types }` to `plainScene` with the real colours of the taxis and buses. Start from `src/plain/scene.js`. No logos.
3. **Signs.** `shops` in `index.js`: common words such as BAKERY in the language of the city. No brands.
4. **Tour.** `sights.json`: a one-line note for each stop, and a camera that shows it well.
5. **Metro**, if there is one. `build.json` has only _examples_ for first and last trains, how often they run, and fares. Look up the published ones on the site of the operator, put them in, and run the command again. Then add the sign of the money to `city.json`, such as `"currency": "€"`: until then a city outside India shows no prices.
   Suburban trains sometimes come along as light rail, and then run on viaducts that aren't there: take such lines out of `build.json`, or give them back if the person wants them.

## 4. Model the famous places

Three to five, the best known first, one at a time. Read [references/landmarks.md](references/landmarks.md) before the first one. After each, look at it, compare it with photos, correct it, and only then start the next.

## 5. Check

- `npx prettier --write cities/copenhagen`, then `npm run check` passes, and with a metro also `CITY=copenhagen npm test`.
- Open the city and look: from above, from the street, by day and at night. The console has no errors.
- With a browser tool, take pictures yourself. Without one, say that you could not look, and ask the person to.

Then say in a few lines: the link, what is exact (streets, outlines of houses, water, stations), what is approximate (heights of most houses, wall colours, traffic, and whatever you could not find out), and two or three things they could ask for next.

## Later wishes

- **A better or another landmark:** step 4 again.
- **A game or another feature:** `src/engine/camera/free.js` walks, flies and drives, `src/engine/city/traffic.js` has the vehicles and `src/ui/` the panels. Put it in files of its own.
- **Put it online:** only when asked. `VITE_CITY=copenhagen npm run build` makes `dist/`, plain files for any static host. Ask where it should go, and use their account.

## Rules

- **Never make up facts.** Times, fares, heights and dates come from a source you have read. What you can't find stays out, and you say so.
- **Keep the credits** in the corner and in the about box. The licences of the map data ask for them: see `DATA-LICENCES.md`.
- **Nothing leaves the computer** unless asked: no upload, no push, no pull request.
- **Change only `cities/ID/` and `public/data/ID/`** for the look of a city. Touch `src/` for new features only, so the other cities stay as they are.
- **Mind slow computers:** one download, one render or one test run at a time.
