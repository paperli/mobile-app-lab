import express from 'express';
import { fileURLToPath } from 'node:url';
import { games } from './dist/hub.mjs';
import { advanceVoting, emptyVotingState, isRoomId, isVotingCommand } from './dist/voting-rules.mjs';

const app = express();
const root = '/party-voting';
const port = Number(process.env.PARTY_VOTING_PORT || 4183);
const gameIds = new Set(games.map(game => game.id));
const rooms = new Map();
const idleTime = 15 * 60 * 1000;

function getRoom(id) {
  let room = rooms.get(id);
  if (!room) {
    room = { id, voting: emptyVotingState(), clients: new Set(), expiry: null, idle: null };
    rooms.set(id, room);
  }
  return room;
}

function retainRoom(room) {
  clearTimeout(room.idle);
  if (room.clients.size) return;

  room.idle = setTimeout(() => {
    clearTimeout(room.expiry);
    rooms.delete(room.id);
  }, idleTime);
}

function sendState(client, voting) {
  client.write(`data: ${JSON.stringify({ voting, serverTime: Date.now() })}\n\n`);
}

function updateRoom(room, command) {
  const next = advanceVoting(room.voting, command);
  if (next !== room.voting) {
    room.voting = next;
    for (const client of room.clients) sendState(client, next);
  }

  clearTimeout(room.expiry);
  if (next.deadline !== null) {
    room.expiry = setTimeout(() => updateRoom(room), Math.max(1, next.deadline - Date.now()));
  }
}

app.get('/', (_request, response) => response.redirect(`${root}/`));
app.get(`${root}/config.js`, (_request, response) => {
  response.set('Cache-Control', 'no-store').type('js').send('window.partyVotingNetwork = true;');
});

app.get(`${root}/api/rooms/:roomId/events`, (request, response) => {
  const { roomId } = request.params;
  if (!isRoomId(roomId)) return response.sendStatus(400);

  const room = getRoom(roomId);
  updateRoom(room);
  response.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
  response.flushHeaders();
  room.clients.add(response);
  retainRoom(room);
  sendState(response, room.voting);

  const heartbeat = setInterval(() => response.write(': keep-alive\n\n'), 15_000);
  response.on('close', () => {
    clearInterval(heartbeat);
    room.clients.delete(response);
    retainRoom(room);
  });
});

app.post(`${root}/api/rooms/:roomId/commands`, express.json({ limit: '1kb' }), (request, response) => {
  const { roomId } = request.params;
  const { type, playerId, gameId, otherId } = request.body ?? {};
  const command = { type, playerId, gameId, otherId };
  if (!isRoomId(roomId) || !isVotingCommand(command) || (type === 'vote' && !gameIds.has(gameId))) {
    return response.sendStatus(400);
  }

  const room = getRoom(roomId);
  updateRoom(room, command);
  retainRoom(room);
  response.sendStatus(204);
});

app.use(root, express.static(fileURLToPath(new URL('./dist/', import.meta.url))));
app.use('/party-presence', express.static(fileURLToPath(new URL('../party-presence/dist/', import.meta.url))));
app.listen(port, '0.0.0.0', () => {
  process.stdout.write(`Party voting preview: http://localhost:${port}${root}/\n`);
});
