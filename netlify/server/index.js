/*
 * The city room on Netlify Server (needs Node 24 or later for the build). The same relay as in local play, see server/room.js.
 * The players are kept in memory, so there must be only one instance: a second one would be a second city.
 * A connection ends when the server is replaced or has been open too long; src/game/net.js then connects again.
 */
import { createServer } from 'node:http';
import { makeRoom } from '../../server/room.js';

const server = createServer((request, response) => response.writeHead(426).end('Connect with a WebSocket client'));
makeRoom(server);

export default server;
export const config = { path: '/api/room', scale: { max: 1 } };
