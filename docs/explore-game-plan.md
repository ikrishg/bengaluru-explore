# Bangalore open-world explore game

This is the implementation plan for turning this repo into a Bangalore-only open-world explore game. Gameplay work starts after this plan is accepted.

## Goal

Walk a real 3D Bengaluru, discover landmarks, neighbourhoods, and metro stations, steal street vehicles, ride the metro, and play with other people in the same city.

## Current state

Mumbai, Hyderabad, and Delhi are already gone from the working tree. `cities/` and `public/data/` contain only `bangalore`. That cleanup is uncommitted.

The app is still a metro trip planner with optional camera modes in [`src/engine/camera/free.js`](../src/engine/camera/free.js):

- `walk`: first-person, collision with buildings
- `fly`: drone camera. **Remove this as a player option.**
- `drive`: spawns a new auto with `city.traffic.addGuest()`. That is not theft.
- `bus` / `rickshaw`: follow an AI vehicle

Home still opens on **Plan a trip** ([`index.html`](../index.html), [`src/ui/home.js`](../src/ui/home.js)). After load, [`src/ui/live.js`](../src/ui/live.js) follows a train. There is no spawn picker, no discover list, no car theft, and no multiplayer.

Traffic already has moving vehicles, parked vehicles, and driven guests in [`src/engine/city/traffic.js`](../src/engine/city/traffic.js). People meshes already exist in [`src/engine/vehicles/people.js`](../src/engine/vehicles/people.js).

## Player loop

1. Choose a spawn, or pick **Random**.
2. Appear on foot at that place.
3. Walk or run. Discover places by getting close.
4. Walk up to a car, auto, bus, or two-wheeler and steal it.
5. Drive, then get out and keep walking.
6. At a metro station, board the next train, ride, and get off later.
7. Other players in the same room appear in the city and can steal vehicles too.

```mermaid
flowchart TD
  pick[Choose spawn or Random]
  walk[Walk on foot]
  find[Discover a listed place]
  steal[Steal a nearby vehicle]
  drive[Drive]
  exitCar[Get out]
  station[Enter a metro station]
  ride[Ride the train]
  alight[Get off]
  pick --> walk
  walk --> find --> walk
  walk --> steal --> drive --> exitCar --> walk
  walk --> station --> ride --> alight --> walk
```

## Spawn

After the opening film, show a spawn screen. Do not drop the player into the map or onto a followed train.

Choices:

- **Random**: pick one spawn from the list with equal chance
- Named spawns from the landmark list, plus a few neighbourhood starts: Cubbon Park, Majestic, MG Road, Indiranagar, Koramangala, Jayanagar, Whitefield, Lalbagh, Bangalore Palace, ISKCON, Airport

Each spawn is `{ id, name, x, z }`. The player starts in `walk` at the nearest street to that point. If no street is found, try the next random spawn.

The last choice is remembered in `localStorage` as `spawn`. **Random** stays random on the next visit unless the player picks a named place.

In multiplayer, each player chooses their own spawn. Players do not have to start together.

## On foot by default

- The game starts in walk mode. There is no Fly button, fly hint, or fly camera mode in the player UI.
- Keep the overhead map as an optional overview. Escape or **Map** leaves walk/drive and returns to the map. Entering the game again returns to walk, or to the vehicle if the player is still in one.
- Remove fly from [`src/ui/camera.js`](../src/ui/camera.js), [`src/ui/home.js`](../src/ui/home.js), and the fly branch of [`src/engine/camera/free.js`](../src/engine/camera/free.js).
- Keep camera fly-to animations in [`src/ui/look.js`](../src/ui/look.js). Those are map moves, not the Fly option.
- Walk uses WASD, Shift to run, drag to look. Phone uses the existing stick.

A visible local body is out of scope for the first playable. Other players are drawn as people.

## Discover

Checklist of three kinds, stored in `localStorage` under `found`:

- **Landmarks:** the 11 sights in [`cities/bangalore/sights.js`](../cities/bangalore/sights.js)
- **Stations:** all 88 open stations in `public/data/bangalore/net.json`
- **Neighbourhoods:** about 24 well-known areas, not all 1,049 `Area` places. Seed with MG Road, Indiranagar, Koramangala, Jayanagar, Whitefield, Majestic, Church Street, Commercial Street, Malleshwaram, Basavanagudi, Banashankari, Electronic City, Yeshwanthpur, Hebbal, KR Puram, and similar names already used by search

Find radii on foot or in a vehicle:

- Landmark: 80 m
- Station: 60 m
- Neighbourhood: 250 m

A toast names the place. The Discover tab shows counts and what is left. Progress is per browser, not shared across multiplayer.

## Steal vehicles

Replace **Drive an auto** as a spawn-a-vehicle cheat. The player must take a vehicle that is already in the world.

Stealable:

- Moving traffic: car, van, auto, bus, scooter, motorbike
- Parked vehicles from `parked` in [`src/engine/city/city.js`](../src/engine/city/city.js)

How it works:

1. On foot, within 4 m of a stealable vehicle, show **Take {vehicle}**.
2. The vehicle leaves AI traffic or the parked list and becomes the driven guest.
3. Drive with the existing chase camera and [`drive()`](../src/engine/camera/free.js) physics. Faster vehicles can use a higher top speed than the current auto.
4. **Get out** returns to walk beside the vehicle. The vehicle stays where it was left.
5. A vehicle already taken by another player cannot be stolen until they get out.

Do not keep a menu action that creates a free auto. Follow-bus and follow-auto can stay as camera toys on the map, but they are not the way to drive.

Needed traffic APIs, added to [`src/engine/city/traffic.js`](../src/engine/city/traffic.js):

- `vehicleNear(x, z, metres)` returns the nearest stealable vehicle
- `take(vehicle)` removes it from AI or parked and returns a guest the camera can drive
- `leave(guest)` parks it at its current pose

## Metro as travel

Keep the trip planner as a side tab. Add a freeform ride:

1. Walking within 45 m of a station shows **Enter {station}**.
2. The station board reuses [`boardHtml`](../src/ui/stations.js), with **Board** on the next train toward each terminus.
3. Boarding follows that run with the existing follow camera.
4. **Get off** at a stop drops the player into walk at the station.
5. Entering or alighting marks the station found.

Do not send this through `startRide()` in [`src/ui/ride.js`](../src/ui/ride.js). That path is for a planned trip.

If the player is in a stolen vehicle, they must get out before entering a station.

## Multiplayer

Multiplayer is available from the spawn screen: **Play alone** or **Play with others**.

Architecture:

- One city room. Cap 16 players for the first version.
- WebSocket server. Each client owns its pose: `{ id, name, x, z, heading, mode, vehicle }`.
- The server relays poses about 10 times a second. Clients draw other players as people, or as the vehicle they are driving.
- Ambient traffic stays local and seeded. A stolen vehicle becomes a shared entity: the thief sends its pose, others stop drawing the local AI copy.
- Discover progress stays local.
- If the socket drops, the player keeps playing alone and can reconnect.

Local development: Vite on port 5190 plus a Node WebSocket server. Production: this project deploys on Netlify, so the room server lives in `netlify/server/` using Netlify Server, which supports WebSockets. Static Functions are the wrong fit for a live room.

No accounts in the first version. The player types a short name, or gets `Player` plus a number.

## UI

- Title: Bengaluru explore
- Spawn screen first: named places, Random, Play alone, Play with others
- Then walk in the city
- Tabs: **Explore**, **Discover**, **Stations**, **Plan a trip**
- Explore shows Walk, nearby steal/enter prompts, Discover count, Take the tour
- New copy goes through [`src/i18n/kn.js`](../src/i18n/kn.js) and [`src/i18n/hi.js`](../src/i18n/hi.js)

## Files

Finish Bangalore-only cleanup:

- Confirm only `cities/bangalore` and `public/data/bangalore` remain
- [`README.md`](../README.md), [`package.json`](../package.json), [`tools/make_city.py`](../tools/make_city.py)

Create:

- [`cities/bangalore/spawns.js`](../cities/bangalore/spawns.js)
- [`cities/bangalore/discover.js`](../cities/bangalore/discover.js)
- [`src/game/spawn.js`](../src/game/spawn.js)
- [`src/game/discover.js`](../src/game/discover.js)
- [`src/game/steal.js`](../src/game/steal.js)
- [`src/game/board.js`](../src/game/board.js)
- [`src/game/net.js`](../src/game/net.js)
- [`src/ui/spawn.js`](../src/ui/spawn.js)
- [`src/ui/discover.js`](../src/ui/discover.js)
- [`server/room.js`](../server/room.js) for local multiplayer
- [`netlify/server/index.js`](../netlify/server/index.js) for the deployed room
- [`tests/discover.test.js`](../tests/discover.test.js)
- [`tests/spawn.test.js`](../tests/spawn.test.js)
- [`tests/steal.test.js`](../tests/steal.test.js)

Modify:

- [`src/ui/home.js`](../src/ui/home.js), [`src/ui/view.js`](../src/ui/view.js), [`src/app.js`](../src/app.js), [`src/ui/live.js`](../src/ui/live.js), [`src/main.js`](../src/main.js), [`index.html`](../index.html)
- [`src/ui/camera.js`](../src/ui/camera.js), [`src/engine/camera/free.js`](../src/engine/camera/free.js), [`src/engine/city/traffic.js`](../src/engine/city/traffic.js)
- [`src/ui/stations.js`](../src/ui/stations.js), [`src/world.js`](../src/world.js)
- [`package.json`](../package.json) scripts for the local room server

## Build order

1. Finish Bangalore-only cleanup and keep `npm test` green.
2. Remove Fly. Start on foot after spawn.
3. Spawn picker, including Random.
4. Discover list, radii, toasts, persistence.
5. Steal, drive, get out.
6. Metro board and alight from the street.
7. Multiplayer room, other players, shared stolen vehicles.
8. Browser pass: spawn, walk, discover, steal, metro, second player.

## Out of scope for the first playable

Quests, combat, wanted level, inventory, character creator, a visible local player mesh, server-authoritative traffic, accounts, and rebuilding city data.

## Verification

- `npm test` passes, including spawn, discover, and steal tests.
- Browser, alone: pick Cubbon Park, start walking, no Fly option, discover Cubbon Park, steal a nearby vehicle, get out, enter a station, ride, get off.
- Browser, Random: spawn is one of the listed places and the player is on foot.
- Browser, two tabs: both join Play with others, each sees the other move, one steals a car, the other sees that car driven.
- Reload keeps discover progress.
- Plan a trip still works from its tab.
