import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import WebSocket from 'ws';
import deployed from '../netlify/server/index.js';
import { FULL, MOST_PLAYERS, ROOM_PATH } from '../server/room.js';
import { drawOthers, netMode, otherPlayers, setNetMode } from '../src/game/net.js';
import { setScene } from '../src/state.js';

globalThis.WebSocket ??= WebSocket; // Node 20 has none of its own

// the server that is deployed, which holds the same room as the local one
const openRoom = async (t) => {
  deployed.listen(0, '127.0.0.1');
  await once(deployed, 'listening');
  const sockets = [],
    url = `ws://127.0.0.1:${deployed.address().port}${ROOM_PATH}`;
  t.after(async () => {
    setNetMode('alone');
    setScene(null);
    await Promise.all(sockets.map((socket) => (socket.readyState == 3 ? null : (socket.close(), once(socket, 'close')))));
    await new Promise((done) => deployed.close(done));
  });
  /** A player without a game: sends what it is told, and keeps the last picture of the room */
  const join = async () => {
    const socket = new WebSocket(url),
      player = { socket, players: [], send: (pose) => socket.send(JSON.stringify(pose)) };
    sockets.push(socket);
    socket.on('message', (data) => {
      const message = JSON.parse(data);
      if (message.type == 'welcome') player.id = message.id;
      else player.players = message.players;
    });
    socket.on('close', (code) => (player.closed = code));
    await until(() => player.id || player.closed);
    return player;
  };
  return { url, join };
};
const until = async (isSo) => {
  for (const end = Date.now() + 3000; !isSo();) {
    assert.ok(Date.now() < end, `never: ${isSo}`);
    await new Promise((done) => setTimeout(done, 10));
  }
};
const pose = (more) => ({ name: 'Asha', x: 10, z: 20, heading: 0, mode: 'walk', vehicle: null, ...more });

test('the game sends its pose, and draws the others as people or as what they drive', async (t) => {
  const { url, join } = await openRoom(t),
    drawn = new Set();
  const claimed = [],
    parked = [];
  setScene({
    pose: { x: 1, z: 2, heading: 0.5, mode: 'walk', vehicle: null },
    addGuest: (role) => {
      const guest = { role };
      drawn.add(guest);
      return { guest, remove: () => drawn.delete(guest) };
    },
    traffic: {
      claimNear: (role, x, z) => {
        claimed.push({ role, x, z });
        return true;
      },
      parkRemote: (guest) => parked.push(guest),
    },
  });
  const other = await join();
  setNetMode('others', { name: 'Ravi', url });
  await until(() => other.players.some(({ name }) => name == 'Ravi'));

  other.send(pose());
  await until(() => otherPlayers().length == 1);
  drawOthers(0.1);
  assert.deepEqual([...drawn], [{ role: 'person', x: 10, z: 20, dirX: 0, dirZ: -1, isStanding: true }]);

  other.send(pose({ mode: 'drive', vehicle: 'bus' }));
  await until(() => otherPlayers()[0].mode == 'drive');
  drawOthers(0.1);
  assert.deepEqual(
    [...drawn].map(({ role }) => role),
    ['bus'],
  );
  assert.deepEqual(claimed, [{ role: 'bus', x: 10, z: 20 }]);

  other.send(pose({ mode: 'map' }));
  await until(() => otherPlayers()[0].mode == 'map');
  drawOthers(0.1);
  assert.equal(drawn.size, 0);
  assert.equal(parked.length, 1);
  assert.equal(parked[0].role, 'bus');

  other.send(pose());
  await until(() => otherPlayers()[0].mode == 'walk');
  drawOthers(0.1);
  other.socket.close();
  await until(() => !otherPlayers().length);
  assert.equal(drawn.size, 0);
});

test('the room passes on only what a pose may hold', async (t) => {
  const { join } = await openRoom(t),
    [sender, receiver] = [await join(), await join()];
  sender.socket.send('not JSON');
  sender.send(pose({ x: 'far' }));
  sender.send(pose({ name: ` ${'n'.repeat(40)} `, vehicle: 'tank', extra: 'no' }));
  await until(() => receiver.players.length);
  assert.deepEqual(receiver.players, [{ id: sender.id, ...pose({ name: 'n'.repeat(20) }) }]);
  sender.send(pose({ name: '' }));
  await until(() => receiver.players[0].name == `Player ${sender.id}`);
});

test('after a broken line the game joins again', async (t) => {
  const { url, join } = await openRoom(t),
    lines = [],
    heard = [],
    keep = (request, line) => lines.push(line);
  deployed.on('upgrade', keep);
  t.after(() => deployed.off('upgrade', keep));
  setNetMode('others', { url, onStatus: (status) => heard.push(status) });
  await until(() => heard.includes('joined'));
  lines[0].destroy();
  await until(() => heard.join() == 'joining,joined,joining,joining,joined');
  const other = await join();
  other.send(pose());
  await until(() => otherPlayers().length == 1);
});

test('a room holds 16 players, and the next one plays alone', async (t) => {
  const { url, join } = await openRoom(t),
    players = [];
  for (let i = 0; i < MOST_PLAYERS; i++) players.push(await join());
  assert.equal(MOST_PLAYERS, 16);
  assert.equal((await join()).closed, FULL);
  const heard = [];
  setNetMode('others', { url, onStatus: (status) => heard.push(status) });
  await until(() => heard.includes('full'));
  assert.equal(netMode(), 'alone');
});
