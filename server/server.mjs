// Burrow Brawl — Authoritative 2-Player Multiplayer Server (HTTP + WebSocket)
// Enforces secret-tool privacy (clients NEVER receive opponent's unused secret tools or mines).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attachWebSocketServer } from './ws_lite.mjs';
import { BurrowSim, MAPS, TICK_HZ } from '../shared/sim.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_DIR = path.resolve(__dirname, '../client-web');
const PORT = Number(process.env.PORT || 8080);

const rooms = new Map(); // code -> Room
let quickMatchWaiting = null; // { client, mapId, isPro, timer }
const QUICK_MATCH_BOT_MS = Number(process.env.QUICK_MATCH_BOT_MS || 8000);
const QUICK_BOT_PACE = Number(process.env.QUICK_BOT_PACE || 1.45);

function clearQuickMatchWaiting() {
  if (quickMatchWaiting && quickMatchWaiting.timer) clearTimeout(quickMatchWaiting.timer);
  quickMatchWaiting = null;
}

function genRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let tries = 0; tries < 50; tries++) {
    let code = '';
    for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
    if (!rooms.has(code)) return code;
  }
  return String(Math.floor(1000 + Math.random() * 9000));
}

function validateRequestedMap(mapId, isPro) {
  const id = ((Number(mapId) | 0) % MAPS.length + MAPS.length) % MAPS.length;
  const def = MAPS[id];
  if (def.premium && !isPro) return { ok: false, map: def };
  return { ok: true, id, map: def };
}

class Room {
  constructor(code, mapId = 0, isSoloAI = false, hostPro = false, opts = {}) {
    this.code = code;
    this.mapId = mapId;
    this.isSoloAI = isSoloAI;
    this.hostPro = hostPro;
    this.aiPace = opts.aiPace || 1;
    this.quickBot = Boolean(opts.quickBot);
    this.players = [null, null];
    this.sim = null;
    this.interval = null;
    this.rematchVotes = new Set();
  }

  nextMapId() {
    const pool = this.hostPro ? MAPS : MAPS.filter(m => !m.premium);
    const curIdx = pool.findIndex(m => m.id === this.mapId);
    return pool[(curIdx + 1) % pool.length].id;
  }

  startMatch(mapId = this.mapId) {
    this.stopLoop();
    this.mapId = mapId;
    this.rematchVotes.clear();
    this.sim = new BurrowSim(this.mapId, { aiTeam: this.isSoloAI ? 1 : -1, aiPace: this.aiPace });

    for (let tid = 0; tid < 2; tid++) {
      const p = this.players[tid];
      if (p && p.readyState === 1) {
        p.sendJSON({ ...this.sim.getMatchStartFor(tid), roomCode: this.code, vsBot: this.isSoloAI, quickBot: this.quickBot });
      }
    }

    let snapCounter = 0;
    this.interval = setInterval(() => {
      if (!this.sim) return;
      this.sim.step();
      snapCounter++;
      if (snapCounter % 2 === 0 || this.sim.ended) {
        const { terrainOps, events } = this.sim.flushDeltas();
        for (let tid = 0; tid < 2; tid++) {
          const p = this.players[tid];
          if (p && p.readyState === 1) {
            p.sendJSON(this.sim.getSnapshotFor(tid, terrainOps, events));
          }
        }
      }
      if (this.sim.ended) {
        this.broadcastEnd();
        this.stopLoop();
      }
    }, Math.round(1000 / TICK_HZ));
  }

  broadcastEnd() {
    const payload = {
      type: 'match_end',
      winner: this.sim.winner,
      reason: this.sim.endReason,
      scores: [this.sim.teams[0].exited, this.sim.teams[1].exited],
      allSecrets: [
        this.sim.teams[0].tools.slice(3).map(t => t.id),
        this.sim.teams[1].tools.slice(3).map(t => t.id)
      ]
    };
    for (const p of this.players) if (p && p.readyState === 1) p.sendJSON(payload);
  }

  stopLoop() {
    if (this.interval) { clearInterval(this.interval); this.interval = null; }
  }

  destroy() {
    this.stopLoop();
    rooms.delete(this.code);
  }
}

function leaveCurrentRoom(client) {
  if (quickMatchWaiting && quickMatchWaiting.client === client) clearQuickMatchWaiting();
  const room = client._room;
  if (!room) return;
  const tid = client._teamId;
  room.players[tid] = null;
  client._room = null;
  client._teamId = -1;

  const other = room.players[1 - tid];
  if (other && other.readyState === 1) {
    other.sendJSON({ type: 'opponent_left', message: 'Opponent disconnected.' });
  }
  if (!room.players[0] && !room.players[1]) room.destroy();
  else if (room.sim && !room.sim.ended && !room.isSoloAI) {
    room.sim.ended = true;
    room.sim.winner = 1 - tid;
    room.sim.endReason = 'Opponent disconnected!';
    room.broadcastEnd();
    room.stopLoop();
  }
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  if (urlPath === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, activeRooms: rooms.size, totalMaps: MAPS.length }));
    return;
  }
  const filePath = path.join(WEB_DIR, urlPath === '/' ? 'index.html' : urlPath);
  if (!filePath.startsWith(WEB_DIR) || !fs.existsSync(filePath)) {
    res.writeHead(404); res.end('Not found'); return;
  }
  const ext = path.extname(filePath).toLowerCase();
  const mime = ext === '.html' ? 'text/html; charset=utf-8'
    : (ext === '.js' || ext === '.mjs') ? 'application/javascript; charset=utf-8'
    : ext === '.json' ? 'application/json; charset=utf-8'
    : ext === '.png' ? 'image/png'
    : (ext === '.jpg' || ext === '.jpeg') ? 'image/jpeg'
    : 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': mime });
  fs.createReadStream(filePath).pipe(res);
});

attachWebSocketServer(server, (client) => {
  client._room = null;
  client._teamId = -1;

  client.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }

    if (msg.type === 'create_room') {
      const check = validateRequestedMap(msg.mapId, Boolean(msg.isPro));
      if (!check.ok) {
        client.sendJSON({ type: 'paywall_required', mapId: check.map.id, mapName: check.map.name, price: '$3.99' });
        return;
      }
      leaveCurrentRoom(client);
      const code = genRoomCode();
      const room = new Room(code, check.id, false, Boolean(msg.isPro));
      room.players[0] = client;
      client._room = room;
      client._teamId = 0;
      rooms.set(code, room);
      client.sendJSON({ type: 'room_created', code, teamId: 0, mapId: room.mapId });
      return;
    }

    if (msg.type === 'join_room') {
      leaveCurrentRoom(client);
      const code = String(msg.code || '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room || room.isSoloAI || room.players[1]) {
        client.sendJSON({ type: 'error', message: `Room "${code}" is unavailable or full.` });
        return;
      }
      room.players[1] = client;
      client._room = room;
      client._teamId = 1;
      room.startMatch(room.mapId);
      return;
    }

    if (msg.type === 'quick_match') {
      const check = validateRequestedMap(msg.mapId, Boolean(msg.isPro));
      if (!check.ok) {
        client.sendJSON({ type: 'paywall_required', mapId: check.map.id, mapName: check.map.name, price: '$3.99' });
        return;
      }
      leaveCurrentRoom(client);
      if (quickMatchWaiting && quickMatchWaiting.client.readyState === 1) {
        const host = quickMatchWaiting;
        clearQuickMatchWaiting();
        const code = genRoomCode();
        const room = new Room(code, host.mapId, false, host.isPro || Boolean(msg.isPro));
        room.players[0] = host.client;
        room.players[1] = client;
        host.client._room = room; host.client._teamId = 0;
        client._room = room; client._teamId = 1;
        rooms.set(code, room);
        room.startMatch(room.mapId);
      } else {
        clearQuickMatchWaiting();
        const entry = { client, mapId: check.id, isPro: Boolean(msg.isPro), timer: null };
        entry.timer = setTimeout(() => {
          if (quickMatchWaiting !== entry) return;
          quickMatchWaiting = null;
          if (client.readyState !== 1 || client._room) return;
          // Nobody else online right now: quietly start vs a human-paced bot (Quick Match only).
          const code = genRoomCode();
          const room = new Room(code, entry.mapId, true, entry.isPro, { aiPace: QUICK_BOT_PACE, quickBot: true });
          room.players[0] = client;
          client._room = room; client._teamId = 0;
          rooms.set(code, room);
          room.startMatch(room.mapId);
        }, QUICK_MATCH_BOT_MS);
        quickMatchWaiting = entry;
        client.sendJSON({ type: 'waiting_quick_match', botFallbackMs: QUICK_MATCH_BOT_MS });
      }
      return;

    }

    if (msg.type === 'solo_ai') {
      const check = validateRequestedMap(msg.mapId, Boolean(msg.isPro));
      if (!check.ok) {
        client.sendJSON({ type: 'paywall_required', mapId: check.map.id, mapName: check.map.name, price: '$3.99' });
        return;
      }
      leaveCurrentRoom(client);
      const code = genRoomCode();
      const room = new Room(code, check.id, true, Boolean(msg.isPro));
      room.players[0] = client;
      client._room = room;
      client._teamId = 0;
      rooms.set(code, room);
      room.startMatch(room.mapId);
      return;
    }

    if (msg.type === 'use_tool') {
      const room = client._room;
      if (!room || !room.sim) return;
      room.sim.applyTool(client._teamId, msg);
      return;
    }

    if (msg.type === 'forfeit') {
      const room = client._room;
      if (!room || !room.sim || room.sim.ended) return;
      if (room.sim.forfeit(client._teamId)) {
        room.broadcastEnd();
        room.stopLoop();
      }
      return;
    }

    if (msg.type === 'leave_room') {
      leaveCurrentRoom(client);
      return;
    }

    if (msg.type === 'rematch') {
      const room = client._room;
      if (!room) return;
      if (room.isSoloAI) {
        room.startMatch(room.nextMapId());
      } else {
        room.rematchVotes.add(client._teamId);
        if (room.rematchVotes.size >= 2) {
          const [p0, p1] = room.players;
          room.players = [p1, p0];
          if (p0) p0._teamId = 1;
          if (p1) p1._teamId = 0;
          room.startMatch(room.nextMapId());
        } else {
          for (const p of room.players) {
            if (p && p.readyState === 1) {
              p.sendJSON({ type: 'rematch_status', ready: room.rematchVotes.size, total: 2, requestedBy: client._teamId });
            }
          }
        }
      }
    }
  });

  client.on('close', () => leaveCurrentRoom(client));
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Burrow Brawl Authoritative Server (${MAPS.length} maps) listening on http://0.0.0.0:${PORT}`);
});
