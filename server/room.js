/*
 * The one city room: a relay. Each player owns their pose and sends it; the room sends everybody's poses to everybody, ten times a
 * second. Nothing is kept. Run it beside Vite with `npm run dev:room`; netlify/server/index.js is the same room, deployed.
 */
import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';

export const ROOM_PATH = '/api/room';
export const MOST_PLAYERS = 16;
export const FULL = 4000; // close code: no place left
const EVERY = 100, // milliseconds between two pictures of the room
  CHECK = 15000, // and between two looks for those who are gone without saying so
  LARGEST = 1024, // bytes of a message
  BACKLOG = 65536, // bytes waiting for a slow player: then pictures are skipped
  FAR = 100000, // metres: further from the middle of the city is nonsense
  MODES = ['walk', 'drive', 'map'], // on the map a player is not to be seen
  VEHICLES = ['car', 'van', 'bus', 'coach', 'rickshaw', 'two'];

const isMetres = (value) => Number.isFinite(value) && Math.abs(value) < FAR;

/** A message as the pose it may be passed on as, or null. Others get nothing but what is listed here */
const poseFrom = (text) => {
  let sent;
  try {
    sent = JSON.parse(text);
  } catch {
    return null;
  }
  const { name, x, z, heading, mode, vehicle } = sent ?? {};
  if (!isMetres(x) || !isMetres(z) || !Number.isFinite(heading) || !MODES.includes(mode)) return null;
  return {
    name: typeof name == 'string' ? name.trim().slice(0, 20) : '',
    x,
    z,
    heading,
    mode,
    vehicle: VEHICLES.includes(vehicle) ? vehicle : null,
  };
};

/** Puts the room on a Node HTTP server. Returns its WebSocketServer */
export const makeRoom = (server) => {
  const sockets = new WebSocketServer({ server, path: ROOM_PATH, maxPayload: LARGEST }),
    poses = new Map(), // socket -> { id, name, x, z, heading, mode, vehicle }, once it has sent one
    players = new Set();
  let lastId = 0,
    pictures = null,
    checks = null;

  const sendAll = () => {
    const picture = JSON.stringify({ type: 'poses', players: [...poses.values()] });
    for (const socket of players) if (socket.bufferedAmount < BACKLOG) socket.send(picture);
  };
  const dropSilent = () => {
    for (const socket of players) {
      if (!socket.isHere) socket.terminate();
      else socket.ping();
      socket.isHere = false;
    }
  };
  const leave = (socket) => {
    players.delete(socket);
    poses.delete(socket);
    if (players.size) return;
    clearInterval(pictures);
    clearInterval(checks);
    pictures = checks = null;
  };

  sockets.on('connection', (socket) => {
    socket.on('error', () => {}); // a message too large, or a broken line: 'close' follows
    if (players.size >= MOST_PLAYERS) return socket.close(FULL, 'The room is full');
    const id = ++lastId;
    players.add(socket);
    socket.isHere = true;
    socket.on('pong', () => (socket.isHere = true));
    socket.on('message', (data) => {
      const pose = poseFrom(data);
      if (pose) poses.set(socket, { id, ...pose, name: pose.name || `Player ${id}` });
    });
    socket.on('close', () => leave(socket));
    socket.send(JSON.stringify({ type: 'welcome', id }));
    pictures ??= setInterval(sendAll, EVERY);
    checks ??= setInterval(dropSilent, CHECK);
  });
  return sockets;
};

// run by hand, not imported: the room for local play. Vite passes /api/room on to it, see vite.config.js
if (/[\\/]server[\\/]room\.js$/.test(process.argv[1] ?? '')) {
  const port = Number(process.env.ROOM_PORT) || 5192,
    server = createServer((request, response) => response.writeHead(426).end('Connect with a WebSocket client'));
  makeRoom(server);
  server.listen(port, '127.0.0.1', () => console.log(`Room on ws://127.0.0.1:${port}${ROOM_PATH}`));
}
