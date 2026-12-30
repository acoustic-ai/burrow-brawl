// Burrow Brawl — Authoritative 2P & 4P Chaos Multiplayer Server (HTTP + WebSocket)
// Enforces secret-tool privacy (clients NEVER receive opponent's unused secret tools or mines).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attachWebSocketServer } from './ws_lite.mjs';
import { BurrowSim, MAPS, TEAM_NAMES, TICK_HZ } from '../shared/sim.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_DIR = path.resolve(__dirname, '../client-web');
const PORT = Number(process.env.PORT || 8080);

const rooms = new Map(); // code -> Room
let quickMatchWaiting = null; // 1v1: { client, mapId, isPro, timer }
let quickMatch4Waiting = null; // 4P: { entries: [{ client, mapId, isPro }], timer }
const QUICK_MATCH_BOT_MS = Number(process.env.QUICK_MATCH_BOT_MS || 8000);
const QUICK_BOT_PACE = Number(process.env.QUICK_BOT_PACE || 1.45);

function clearQuickMatchWaiting() {
  if (quickMatchWaiting && quickMatchWaiting.timer) clearTimeout(quickMatchWaiting.timer);
  quickMatchWaiting = null;
}

function clearQuickMatch4Waiting() {
  if (quickMatch4Waiting && quickMatch4Waiting.timer) clearTimeout(quickMatch4Waiting.timer);
  quickMatch4Waiting = null;
}

function launchQuickMatch4(queue) {
  clearQuickMatch4Waiting();
  const active = queue.entries.filter(e => e.client && e.client.readyState === 1 && !e.client._room);
  if (active.length === 0) return;
  const host = active[0];
  const anyPro = active.some(e => e.isPro);
  const code = genRoomCode();
  const hasBots = active.length < 4;
  const room = new Room(code, host.mapId, false, anyPro, {
    playerCount: 4,
    aiPace: hasBots ? QUICK_BOT_PACE : 1,
    quickBot: hasBots
  });
  active.forEach((e, idx) => {
    room.players[idx] = e.client;
    e.client._room = room;
    e.client._teamId = idx;
  });
  rooms.set(code, room);
  room.startMatch(room.mapId);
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
    this.playerCount = opts.playerCount === 4 ? 4 : 2;
    this.aiPace = opts.aiPace || 1;
    this.quickBot = Boolean(opts.quickBot);
    this.players = Array(this.playerCount).fill(null);
    this.sim = null;
    this.interval = null;
    this.rematchVotes = new Set();
  }

  connectedHumans() {
    return this.players.filter(p => p && p.readyState === 1);
  }

  nextMapId() {
    const pool = this.hostPro ? MAPS : MAPS.filter(m => !m.premium);
    const curIdx = pool.findIndex(m => m.id === this.mapId);
    return pool[(curIdx + 1) % pool.length].id;
  }

  broadcastRoomUpdate() {
    const joined = this.connectedHumans().length;
    const payload = {
      type: 'room_update',
      code: this.code,
      playerCount: this.playerCount,
      joined,
      total: this.playerCount,
      teamNames: TEAM_NAMES.slice(0, this.playerCount)
    };
    for (const p of this.players) if (p && p.readyState === 1) p.sendJSON(payload);
  }

  startMatch(mapId = this.mapId) {
    this.stopLoop();
    this.mapId = mapId;
    this.rematchVotes.clear();
    const aiTeams = [];
    for (let tid = 0; tid < this.playerCount; tid++) {
      const p = this.players[tid];
      if (!p || p.readyState !== 1) aiTeams.push(tid);
    }
    this.sim = new BurrowSim(this.mapId, {
      playerCount: this.playerCount,
      aiTeams,
      aiPace: this.aiPace
    });

    for (let tid = 0; tid < this.playerCount; tid++) {
      const p = this.players[tid];
      if (p && p.readyState === 1) {
        p.sendJSON({
          ...this.sim.getMatchStartFor(tid),
          roomCode: this.code,
          vsBot: aiTeams.length > 0,
          quickBot: this.quickBot
        });
      }
    }

    let snapCounter = 0;
    this.interval = setInterval(() => {
      if (!this.sim) return;
      this.sim.step();
      snapCounter++;
      if (snapCounter % 2 === 0 || this.sim.ended) {
        const { terrainOps, events } = this.sim.flushDeltas();
        for (let tid = 0; tid < this.playerCount; tid++) {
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
      playerCount: this.sim.playerCount,
      teamNames: this.sim.teams.map(t => t.name),
      winner: this.sim.winner,
      reason: this.sim.endReason,
      scores: this.sim.teams.map(t => t.exited),
      allSecrets: this.sim.teams.map(t => t.tools.slice(3).map(x => x.id))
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
  if (quickMatch4Waiting) {
    quickMatch4Waiting.entries = quickMatch4Waiting.entries.filter(e => e.client !== client && e.client.readyState === 1);
    if (quickMatch4Waiting.entries.length === 0) {
      clearQuickMatch4Waiting();
    } else {
      const joined = quickMatch4Waiting.entries.length;
      for (const e of quickMatch4Waiting.entries) {
        e.client.sendJSON({ type: 'waiting_quick_match', playerCount: 4, joined, total: 4, botFallbackMs: QUICK_MATCH_BOT_MS });
      }
    }
  }
  const room = client._room;
  if (!room) return;
  const tid = client._teamId;
  if (tid >= 0 && tid < room.players.length && room.players[tid] === client) {
    room.players[tid] = null;
  }
  client._room = null;
  client._teamId = -1;

  const remainingHumans = room.connectedHumans();
  if (remainingHumans.length === 0) {
    room.destroy();
    return;
  }

  if (!room.sim) {
    // Still waiting in room lobby — update count for remaining players
    room.broadcastRoomUpdate();
    return;
  }

  if (!room.sim.ended) {
    if (room.playerCount === 2 && !room.isSoloAI) {
      const other = room.players[1 - tid];
      if (other && other.readyState === 1) {
        other.sendJSON({ type: 'opponent_left', message: 'Opponent disconnected.' });
      }
      room.sim.ended = true;
      room.sim.winner = 1 - tid;
      room.sim.endReason = 'Opponent disconnected!';
      room.broadcastEnd();
      room.stopLoop();
    } else if (room.playerCount === 4) {
      const ended = room.sim.forfeit(tid);
      for (const p of remainingHumans) {
        p.sendJSON({ type: 'team_forfeited', teamId: tid, teamName: TEAM_NAMES[tid] || `Team ${tid + 1}`, reason: 'disconnected' });
      }
      if (ended) {
        room.broadcastEnd();
        room.stopLoop();
      }
    }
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
      const pCount = msg.playerCount === 4 ? 4 : 2;
      const code = genRoomCode();
      const room = new Room(code, check.id, false, Boolean(msg.isPro), { playerCount: pCount });
      room.players[0] = client;
      client._room = room;
      client._teamId = 0;
      rooms.set(code, room);
      client.sendJSON({
        type: 'room_created',
        code,
        teamId: 0,
        mapId: room.mapId,
        playerCount: pCount,
        joined: 1,
        total: pCount
      });
      return;
    }

    if (msg.type === 'join_room') {
      leaveCurrentRoom(client);
      const code = String(msg.code || '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room || room.isSoloAI || (room.sim && !room.sim.ended)) {
        client.sendJSON({ type: 'error', message: `Room "${code}" is unavailable or already playing.` });
        return;
      }
      const openSlot = room.players.findIndex(p => !p || p.readyState !== 1);
      if (openSlot === -1) {
        client.sendJSON({ type: 'error', message: `Room "${code}" is full.` });
        return;
      }
      room.players[openSlot] = client;
      client._room = room;
      client._teamId = openSlot;
      if (room.connectedHumans().length >= room.playerCount) {
        room.startMatch(room.mapId);
      } else {
        client.sendJSON({
          type: 'room_joined',
          code: room.code,
          teamId: openSlot,
          mapId: room.mapId,
          playerCount: room.playerCount,
          joined: room.connectedHumans().length,
          total: room.playerCount
        });
        room.broadcastRoomUpdate();
      }
      return;
    }

    if (msg.type === 'start_room') {
      const room = client._room;
      if (!room || room.sim || client._teamId !== 0) return;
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
      const pCount = msg.playerCount === 4 ? 4 : 2;

      if (pCount === 4) {
        if (quickMatch4Waiting) {
          quickMatch4Waiting.entries = quickMatch4Waiting.entries.filter(e => e.client.readyState === 1 && !e.client._room);
        }
        if (!quickMatch4Waiting || quickMatch4Waiting.entries.length === 0) {
          clearQuickMatch4Waiting();
          const queue = { entries: [{ client, mapId: check.id, isPro: Boolean(msg.isPro) }], timer: null };
          queue.timer = setTimeout(() => {
            if (quickMatch4Waiting !== queue) return;
            launchQuickMatch4(queue);
          }, QUICK_MATCH_BOT_MS);
          quickMatch4Waiting = queue;
        } else {
          quickMatch4Waiting.entries.push({ client, mapId: check.id, isPro: Boolean(msg.isPro) });
        }

        if (quickMatch4Waiting.entries.length >= 4) {
          launchQuickMatch4(quickMatch4Waiting);
        } else {
          const joined = quickMatch4Waiting.entries.length;
          for (const e of quickMatch4Waiting.entries) {
            e.client.sendJSON({ type: 'waiting_quick_match', playerCount: 4, joined, total: 4, botFallbackMs: QUICK_MATCH_BOT_MS });
          }
        }
        return;
      }

      // 1v1 Quick Match
      if (quickMatchWaiting && quickMatchWaiting.client.readyState === 1) {
        const host = quickMatchWaiting;
        clearQuickMatchWaiting();
        const code = genRoomCode();
        const room = new Room(code, host.mapId, false, host.isPro || Boolean(msg.isPro), { playerCount: 2 });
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
          const room = new Room(code, entry.mapId, true, entry.isPro, { playerCount: 2, aiPace: QUICK_BOT_PACE, quickBot: true });
          room.players[0] = client;
          client._room = room; client._teamId = 0;
          rooms.set(code, room);
          room.startMatch(room.mapId);
        }, QUICK_MATCH_BOT_MS);
        quickMatchWaiting = entry;
        client.sendJSON({ type: 'waiting_quick_match', playerCount: 2, joined: 1, total: 2, botFallbackMs: QUICK_MATCH_BOT_MS });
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
      const pCount = msg.playerCount === 4 ? 4 : 2;
      const code = genRoomCode();
      const room = new Room(code, check.id, true, Boolean(msg.isPro), { playerCount: pCount });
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

    if (msg.type === 'nuke') {
      const room = client._room;
      if (!room || !room.sim || room.sim.ended) return;
      room.sim.nukeTeam(client._teamId);
      return;
    }

    if (msg.type === 'forfeit') {
      const room = client._room;
      if (!room || !room.sim || room.sim.ended) return;
      const tid = client._teamId;
      const ended = room.sim.forfeit(tid);
      if (ended) {
        room.broadcastEnd();
        room.stopLoop();
      } else {
        for (const p of room.connectedHumans()) {
          p.sendJSON({ type: 'team_forfeited', teamId: tid, teamName: TEAM_NAMES[tid] || `Team ${tid + 1}`, reason: 'forfeited' });
        }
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
      const humans = room.connectedHumans();
      if (room.isSoloAI || humans.length <= 1) {
        room.startMatch(room.nextMapId());
      } else {
        room.rematchVotes.add(client._teamId);
        if (room.rematchVotes.size >= humans.length) {
          if (room.playerCount === 2) {
            const [p0, p1] = room.players;
            room.players = [p1, p0];
            if (p0) p0._teamId = 1;
            if (p1) p1._teamId = 0;
          }
          room.startMatch(room.nextMapId());
        } else {
          for (const p of humans) {
            p.sendJSON({ type: 'rematch_status', ready: room.rematchVotes.size, total: humans.length, requestedBy: client._teamId });
          }
        }
      }
    }
  });

  client.on('close', () => leaveCurrentRoom(client));
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Burrow Brawl Authoritative Server (${MAPS.length} maps, 2P + 4P Chaos) listening on http://0.0.0.0:${PORT}`);
});
