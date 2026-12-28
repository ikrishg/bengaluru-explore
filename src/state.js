export let network = null, // net.json: lines, stations, timetable, fares
  planner = null,
  stations = null,
  scene = null; // null while it loads, and where 3D cannot run

export const setData = (loadedNetwork, loadedPlanner) => {
  network = loadedNetwork;
  planner = loadedPlanner;
  stations = loadedPlanner.stations;
};
export const setScene = (value) => (scene = value);

export const DAY = 86400;

export const state = {
  view: 'explore', // explore, discover, street, aboard, home, trip, ride, stations, station, train, future or line
  previousView: 'explore',
  tab: 'explore', // explore, discover, stations or trip
  message: null,
  city: 'loading', // loading, on or off: the 3D scene

  from: null, // see stationEnd and placeEnd in ui/trip.js
  to: null,
  activeField: null, // from or to, while somebody types there
  locatingField: null, // the field that waits for the position of the device
  suggestions: [],
  highlighted: -1,
  position: null,

  when: null, // null is now, otherwise { day, t, set, by }
  whenOpen: false,
  editing: false,

  result: null, // the ways the planner found
  direct: null, // instead of a result: the whole trip on foot, or by road when noMetro
  noMetro: false,
  isApart: false, // no way by train at all: the lines do not meet
  reason: '',
  wayIndex: 0,
  tripIndex: 0,
  openStep: null,
  exitKey: null,
  ride: null,

  place: null, // where the player was last in the streets: { x, z, direction }
  vehicle: null, // the one that was taken and not left yet, see engine/city/traffic.js
  aboard: null, // on a train boarded from the street: { run, offset, from, target }, see ui/play.js

  stationIndex: null,
  lineId: null,
  query: '',
  train: null, // { run, offset }

  futureYear: 2039,
  futureIndex: null,
};
