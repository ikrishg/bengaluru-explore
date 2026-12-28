/*
 * Playing with others: sends where the player is, and draws the others as people or as the vehicle they drive.
 * setNetMode('others') joins the city room (server/room.js), setNetMode('alone') leaves it. Without a room the player goes on alone,
 * and the connection is tried again. A vehicle somebody took is claimed out of local traffic, then parked again when they get out.
 */
import { scene } from '../state.js';

const SEND_EVERY = 100, // milliseconds
  RETRY = 2000,
  FULL = 4000, // close code, as in server/room.js
  SOFTLY = 10, // how fast the others catch up with what was last heard of them, a second
  JUMP = 30, // metres: further than this they are put there at once
  CLAIM = 16, // metres: how far a taken vehicle may have moved in the local streets
  AWAY = { x: 0, z: 0, heading: 0, mode: 'map', vehicle: null }; // while the player is not in the streets

const others = new Map(); // id -> { pose, body, tried, held, lastDrive }
let chosen = 'alone',
  socket = null,
  ownId = null,
  retry = 0,
  sending = 0,
  frame = 0,
  drawnAt = 0;

export const roomAddress = () => {
  const url = new URL('/api/room', location.href);
  url.protocol = url.protocol == 'https:' ? 'wss:' : 'ws:';
  return url.href;
};
export const netMode = () => chosen;
/** The others in the room: { id, name, x, z, heading, mode, vehicle } */
export const otherPlayers = () => [...others.values()].map(({ pose }) => pose);

const hide = (other) => {
  other.body?.remove();
  other.body = null;
};
const parkHeld = (other) => {
  if (!other.held || !other.lastDrive) return;
  const { role, x, z, heading } = other.lastDrive;
  scene?.traffic?.parkRemote({ role, x, z, dirX: Math.sin(heading), dirZ: -Math.cos(heading) });
  other.held = false;
};
const forget = (other) => {
  parkHeld(other);
  hide(other);
};
const forgetOthers = () => {
  others.forEach(forget);
  others.clear();
};
/** Takes the local copy of a vehicle another player is driving, and parks it again when they get out */
const shareVehicle = (other, pose) => {
  if (pose.mode == 'drive' && pose.vehicle) {
    other.lastDrive = { role: pose.vehicle, x: pose.x, z: pose.z, heading: pose.heading };
    if (!other.tried && scene?.traffic) {
      other.tried = true;
      other.held = scene.traffic.claimNear(pose.vehicle, pose.x, pose.z, CLAIM);
    }
    return;
  }
  parkHeld(other);
  other.tried = false;
  other.lastDrive = null;
};
/** Moves the others on by dt seconds. The page calls this with every picture */
export const drawOthers = (dt) => {
  if (!scene) return;
  const share = 1 - Math.exp(-SOFTLY * dt);
  for (const other of others.values()) {
    const { x, z, heading, mode, vehicle } = other.pose;
    shareVehicle(other, other.pose);
    if (mode == 'map') {
      hide(other);
      continue;
    }
    const role = mode == 'drive' ? (vehicle ?? 'car') : 'person';
    if (other.body?.guest.role != role) {
      hide(other);
      other.body = scene.addGuest(role);
      Object.assign(other.body.guest, { x, z });
    }
    const { guest } = other.body,
      gap = Math.hypot(x - guest.x, z - guest.z),
      step = gap > JUMP ? 1 : share;
    Object.assign(guest, {
      x: guest.x + (x - guest.x) * step,
      z: guest.z + (z - guest.z) * step,
      dirX: Math.sin(heading),
      dirZ: -Math.cos(heading),
      isStanding: gap < 0.02 || gap > JUMP,
    });
  }
};
const animate = (now) => {
  drawOthers(Math.min(0.1, (now - drawnAt) / 1000));
  drawnAt = now;
  frame = requestAnimationFrame(animate);
};

const receive = ({ type, id, players }) => {
  if (type != 'poses') return;
  const here = new Set();
  for (const pose of players) {
    if (pose.id == ownId) continue;
    here.add(pose.id);
    const other = others.get(pose.id);
    if (other) other.pose = pose;
    else others.set(pose.id, { pose, body: null, tried: false, held: false, lastDrive: null });
  }
  for (const [key, other] of others)
    if (!here.has(key)) {
      forget(other);
      others.delete(key);
    }
};

const leave = () => {
  clearTimeout(retry);
  clearInterval(sending);
  globalThis.cancelAnimationFrame?.(frame);
  const left = socket;
  socket = ownId = null;
  left?.close();
  forgetOthers();
  chosen = 'alone';
};

/**
 * mode: 'alone' or 'others'. name: what the player is called, empty for a number. onStatus hears 'alone', 'joining', 'joined' and
 * 'full'; after 'full' the player is alone again
 */
export const setNetMode = (mode, { name = '', url, onStatus = () => {} } = {}) => {
  leave();
  if (mode != 'others') return onStatus('alone');
  chosen = mode;
  const address = url ?? roomAddress();
  const connect = () => {
    onStatus('joining');
    const joined = (socket = new WebSocket(address));
    joined.onmessage = ({ data }) => {
      if (socket != joined) return;
      const message = JSON.parse(data);
      if (message.type != 'welcome') return receive(message);
      ownId = message.id;
      onStatus('joined');
    };
    joined.onclose = ({ code }) => {
      if (socket != joined) return; // left on purpose
      if (code == FULL) {
        leave();
        return onStatus('full');
      }
      socket = ownId = null;
      forgetOthers();
      onStatus('joining');
      retry = setTimeout(connect, code == 1012 ? 0 : RETRY); // 1012: the server restarts
    };
  };
  connect();
  sending = setInterval(() => {
    if (socket?.readyState == 1 && ownId) socket.send(JSON.stringify({ name, ...(scene?.pose ?? AWAY) }));
  }, SEND_EVERY);
  if (globalThis.requestAnimationFrame) frame = requestAnimationFrame(animate);
};
