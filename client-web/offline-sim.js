// Browser-Native Offline Simulation Engine for Burrow Brawl (640 x 320 Landscape)
// Powers instant, zero-latency Solo Practice vs AI even in Airplane Mode or before a server is deployed!
// Uses the exact same rules, tools, wind physics, and snapshot schema as shared/sim.mjs.

export const W = 640;
export const H = 320;
export const TOTAL_CRITTERS = 100;
export const MATCH_SECONDS = 180;
export const TICK_HZ = 30;
export const SPAWN_INTERVAL_TICKS = 32;
export const LETHAL_FALL = 64;

export const EMPTY = 0;
export const DIRT = 1;
export const ROCK = 2;
export const STEEL = 3;
export const STAIRS = 4;
export const HAZARD = 5;

const STATE_CODES = { walk: 0, fall: 1, dig: 2, build: 3, block: 4, drill: 5 };
const SECRET_POOL = ['mine', 'freeze', 'spring', 'blocker', 'parachute', 'drill', 'bridge', 'vortex', 'turbo'];
const TEAM_NAMES = ['Mosskins', 'Embers', 'Frosties', 'Volts'];
const FOUR_P_SPAWNS = [
  { x: 56,  y: 64, dir: 1 },
  { x: 584, y: 64, dir: -1 },
  { x: 224, y: 64, dir: 1 },
  { x: 416, y: 64, dir: -1 }
];
const FOUR_P_GOALS = [
  { x: 392, y: 248 },
  { x: 248, y: 248 },
  { x: 576, y: 248 },
  { x: 64,  y: 248 }
];
function apply4PlayerPads(grid) {
  const clearCircle = (cx, cy, r) => {
    const x0 = Math.max(6, Math.floor(cx - r)), x1 = Math.min(W - 7, Math.ceil(cx + r));
    const y0 = Math.max(6, Math.floor(cy - r)), y1 = Math.min(H - 26, Math.ceil(cy + r));
    const r2 = r * r;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r2) grid[y * W + x] = EMPTY;
  };
  const clearDirt = (cx, cy, r) => {
    const x0 = Math.max(6, Math.floor(cx - r)), x1 = Math.min(W - 7, Math.ceil(cx + r));
    const y0 = Math.max(6, Math.floor(cy - r)), y1 = Math.min(H - 26, Math.ceil(cy + r));
    const r2 = r * r;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r2 && grid[y * W + x] === DIRT) grid[y * W + x] = EMPTY;
  };
  const pad = (cx, y, w = 56, onlyAir = false) => {
    const x0 = Math.max(6, Math.round(cx - w / 2)), x1 = Math.min(W - 7, Math.round(cx + w / 2));
    for (let yy = Math.max(6, y); yy < Math.min(H - 8, y + 6); yy++) {
      for (let xx = x0; xx <= x1; xx++) {
        const cur = grid[yy * W + xx];
        if (!onlyAir || cur === EMPTY || cur === HAZARD) grid[yy * W + xx] = STEEL;
      }
    }
  };
  for (const sp of FOUR_P_SPAWNS) { clearCircle(sp.x, sp.y + 2, 24); clearCircle(sp.x + sp.dir * 34, sp.y + 28, 16); pad(sp.x, sp.y + 22, 58, false); }
  clearCircle(140, 152, 24); pad(140, 172, 112, true);
  clearCircle(320, 152, 26); pad(320, 172, 156, true);
  clearCircle(500, 152, 24); pad(500, 172, 112, true);
  for (const vx of [210, 430]) { clearDirt(vx, 198, 16); clearDirt(vx, 224, 16); }
  for (const gl of FOUR_P_GOALS) { clearCircle(gl.x, gl.y - 4, 28); pad(gl.x, gl.y + 12, 82, false); }
  for (const bx of [156, 320, 484]) { clearCircle(bx, 244, 24); pad(bx, 260, 112, true); }
}

function hash2(x, y) {
  let n = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

function isSolid(m) {
  return m === DIRT || m === ROCK || m === STEEL || m === STAIRS;
}

function dealSecrets() {
  const pool = ['mortar', ...SECRET_POOL];
  const picked = [];
  const first = Math.random() < 0.55 ? 'mortar' : pool[Math.floor(Math.random() * pool.length)];
  picked.push(first);
  const newTools = ['drill', 'bridge', 'vortex', 'turbo'].filter(t => !picked.includes(t));
  if (Math.random() < 0.85) picked.push(newTools[Math.floor(Math.random() * newTools.length)]);
  while (picked.length < 3) {
    const rest = pool.filter(t => !picked.includes(t));
    picked.push(rest[Math.floor(Math.random() * rest.length)]);
  }
  return picked;
}

function fillRect(grid, x, y, w, h, mat) {
  const x0 = Math.max(0, x | 0), x1 = Math.min(W, (x + w) | 0);
  const y0 = Math.max(0, y | 0), y1 = Math.min(H, (y + h) | 0);
  for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) grid[yy * W + xx] = mat;
}

function fillPoly(grid, pts, mat) {
  let minY = H, maxY = 0;
  for (const [, y] of pts) { if (y < minY) minY = y; if (y > maxY) maxY = y; }
  for (let y = Math.max(0, Math.floor(minY)); y <= Math.min(H - 1, Math.ceil(maxY)); y++) {
    const xs = [];
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y)) xs.push(xi + ((y - yi) * (xj - xi)) / (yj - yi));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k < xs.length; k += 2) {
      const x0 = Math.max(0, Math.floor(xs[k])), x1 = Math.min(W - 1, Math.ceil(xs[k + 1]));
      for (let x = x0; x <= x1; x++) grid[y * W + x] = mat;
    }
  }
}

function fillRock(grid, cx, cy, r, onlyDirt) {
  const pad = Math.ceil(r) + 5, seed = cx * 0.13 + cy * 0.07;
  for (let y = Math.max(0, Math.floor(cy - pad)); y <= Math.min(H - 1, Math.ceil(cy + pad)); y++) {
    for (let x = Math.max(0, Math.floor(cx - pad)); x <= Math.min(W - 1, Math.ceil(cx + pad)); x++) {
      const dx = x - cx, dy = y - cy, ang = Math.atan2(dy, dx);
      const lim = r * (0.9 + 0.14 * Math.sin(ang * 3 + seed) + 0.08 * Math.cos(ang * 5 - seed * 1.4));
      if (dx * dx + dy * dy <= lim * lim) {
        const cur = grid[y * W + x];
        if (onlyDirt ? cur === DIRT : (cur === DIRT || cur === EMPTY)) grid[y * W + x] = ROCK;
      }
    }
  }
}

export class LocalBurrowSim {
  constructor(mapData, mapId = 0, options = {}) {
    this.mapData = mapData;
    this.playerCount = options.playerCount === 4 ? 4 : 2;
    this.crittersPerTeam = this.playerCount === 4 ? 50 : TOTAL_CRITTERS;
    this.lethalFall = this.playerCount === 4 ? 98 : LETHAL_FALL;
    this.spawnInterval = this.playerCount === 4 ? 24 : SPAWN_INTERVAL_TICKS;
    this.aiPace = Math.max(0.5, Number(options.aiPace) || 1);
    const maps = mapData.maps || [];
    this.mapId = ((mapId | 0) % maps.length + maps.length) % maps.length;
    this.map = maps[this.mapId];
    this.biome = (mapData.biomes && mapData.biomes[this.map.biome]) || { windMult: 1.0 };
    this.aiTeams = this.playerCount === 4 ? [1, 2, 3] : [1];
    this.aiTeam = 1;
    this.spawns = this.playerCount === 4 ? FOUR_P_SPAWNS : this.map.spawns;
    this.goals = this.playerCount === 4 ? FOUR_P_GOALS : this.map.goals;
    this.grid = new Uint8Array(W * H);

    // Build terrain grid
    fillRect(this.grid, 0, 0, W, 6, STEEL);
    fillRect(this.grid, 0, H - 6, W, 6, STEEL);
    fillRect(this.grid, 0, 0, 6, H, STEEL);
    fillRect(this.grid, W - 6, 0, 6, H, STEEL);
    for (const p of (this.map.polys || [])) fillPoly(this.grid, p, DIRT);
    for (const [cx, cy, r] of (this.map.carves || [])) {
      const r2 = r * r;
      for (let y = Math.max(6, Math.floor(cy - r)); y <= Math.min(H - 7, Math.ceil(cy + r)); y++) {
        for (let x = Math.max(6, Math.floor(cx - r)); x <= Math.min(W - 7, Math.ceil(cx + r)); x++) {
          if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r2 && this.grid[y * W + x] === DIRT) this.grid[y * W + x] = EMPTY;
        }
      }
    }
    for (const [rx, ry, rr, onlyDirt] of (this.map.rocks || [])) fillRock(this.grid, rx, ry, rr, Boolean(onlyDirt));
    for (const [hx, hy, hw, hh] of (this.map.hazards || [[6, H - 22, W - 12, 16]])) fillRect(this.grid, hx, hy, hw, hh, HAZARD);
    for (const [sx, sy, sw, sh] of (this.map.steel || [])) fillRect(this.grid, sx, sy, sw, sh, STEEL);
    if (this.playerCount === 4) apply4PlayerPads(this.grid);

    this.tick = 0;
    this.remainingTicks = MATCH_SECONDS * TICK_HZ;
    this.ended = false;
    this.winner = -1;
    this.endReason = '';
    this.nextCritterId = 1;
    this.lastExitTick = 0;
    this.suddenDeathTriggered = false;

    const wm = this.biome.windMult || 1.0;
    this.wind = (Math.random() > 0.5 ? 1 : -1) * (0.32 + Math.random() * 0.42) * wm;
    this.targetWind = this.wind;
    this.nextWindChangeTick = 420 + Math.floor(Math.random() * 240);

    this.critters = [];
    this.projectiles = [];
    this.hazards = [];
    this.zones = [];
    this.pendingTerrainOps = [];
    this.pendingEvents = [];

    const coreCount = this.playerCount === 4 ? 8 : 5;
    const totalTools = coreCount * 3 + 15;
    this.teams = Array.from({ length: this.playerCount }, (_, id) => {
      const [s1, s2, s3] = dealSecrets();
      return {
        id, name: TEAM_NAMES[id] || `Team ${id + 1}`,
        spawnQueue: this.crittersPerTeam, exited: 0, dead: 0, alive: 0, forfeited: false,
        nuked: false, lastActivityTick: 0, lastToolsSum: totalTools,
        spawnTimer: 10 + id * 4, aiCooldown: 20 + id * 8, aiOffenseCooldown: (this.playerCount === 4 ? 190 : 110) + id * 30, aiActions: [],
        tools: [
          { id: 'dig', count: coreCount, secret: false, revealed: true },
          { id: 'stairs', count: coreCount, secret: false, revealed: true },
          { id: 'bomb', count: coreCount, secret: false, revealed: true },
          { id: s1, count: 5, secret: true, revealed: false },
          { id: s2, count: 5, secret: true, revealed: false },
          { id: s3, count: 5, secret: true, revealed: false }
        ]
      };
    });
  }

  getMat(x, y) {
    const ix = x | 0, iy = y | 0;
    if (ix < 0 || ix >= W || iy < 0 || iy >= H) return STEEL;
    return this.grid[iy * W + ix];
  }

  carveExplosive(cx, cy, r) {
    let carved = 0, rockBroken = 0;
    const x0 = Math.max(6, Math.floor(cx - r)), x1 = Math.min(W - 7, Math.ceil(cx + r));
    const y0 = Math.max(6, Math.floor(cy - r)), y1 = Math.min(H - 7, Math.ceil(cy + r));
    const r2 = r * r;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx, dy = y - cy, wob = (hash2(x >> 1, y >> 1) - 0.5) * 3.2;
        if (dx * dx + dy * dy <= r2 + wob * r * 0.45) {
          const i = y * W + x, m = this.grid[i];
          if (m === DIRT || m === STAIRS) { this.grid[i] = EMPTY; carved++; }
          else if (m === ROCK) { this.grid[i] = EMPTY; carved++; rockBroken++; }
        }
      }
    }
    this.pendingTerrainOps.push({ op: 'boom', x: Math.round(cx), y: Math.round(cy), r });
    return { carved, rockBroken };
  }

  carveDigCircle(cx, cy, r) {
    let hitHard = false, carved = 0;
    const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(W - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(H - 1, Math.ceil(cy + r));
    const r2 = r * r;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx, dy = y - cy;
        if (dx * dx + dy * dy <= r2) {
          const i = y * W + x, m = this.grid[i];
          if (m === DIRT || m === STAIRS) { this.grid[i] = EMPTY; carved++; }
          else if (m === ROCK || m === STEEL) hitHard = true;
        }
      }
    }
    if (carved > 0) this.pendingTerrainOps.push({ op: 'dig', x: Math.round(cx), y: Math.round(cy), r });
    return { carved, hitHard };
  }

  snapToSurface(x, y, maxDrop = 44) {
    const ix = Math.max(8, Math.min(W - 8, x | 0)), iy = Math.max(8, Math.min(H - 12, y | 0));
    if (isSolid(this.getMat(ix, iy))) {
      for (let up = 0; up < 22; up++) if (!isSolid(this.getMat(ix, iy - up))) return { x: ix, y: iy - up + 1 };
      return null;
    }
    for (let dn = 0; dn < maxDrop; dn++) if (isSolid(this.getMat(ix, iy + dn))) return { x: ix, y: iy + dn };
    return null;
  }

  carveDrillCircle(cx, cy, r) {
    let carved = 0, rockBroken = 0;
    const x0 = Math.max(6, Math.floor(cx - r)), x1 = Math.min(W - 7, Math.ceil(cx + r));
    const y0 = Math.max(6, Math.floor(cy - r)), y1 = Math.min(H - 7, Math.ceil(cy + r));
    const r2 = r * r;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx, dy = y - cy;
        if (dx * dx + dy * dy <= r2) {
          const i = y * W + x, m = this.grid[i];
          if (m === DIRT || m === STAIRS) { this.grid[i] = EMPTY; carved++; }
          else if (m === ROCK) { this.grid[i] = EMPTY; carved++; rockBroken++; }
        }
      }
    }
    if (carved > 0) this.pendingTerrainOps.push({ op: 'drill', x: Math.round(cx), y: Math.round(cy), r });
    return { carved, rockBroken };
  }

  buildSteelBridge(cx, cy, halfW = 24) {
    const x0 = Math.max(8, Math.round(cx - halfW)), x1 = Math.min(W - 9, Math.round(cx + halfW));
    const y0 = Math.max(12, Math.min(H - 28, Math.round(cy)));
    let placed = 0;
    for (let y = y0; y < y0 + 5 && y < H - 8; y++) {
      for (let x = x0; x <= x1; x++) {
        const i = y * W + x;
        if (this.grid[i] === EMPTY || this.grid[i] === STAIRS) { this.grid[i] = STEEL; placed++; }
      }
    }
    if (placed > 0) this.pendingTerrainOps.push({ op: 'bridge', x: x0, y: y0, w: x1 - x0 + 1 });
    return placed > 0;
  }

  forfeit(teamId) {
    if (this.ended || teamId < 0 || teamId >= this.playerCount) return false;
    this.teams[teamId].forfeited = true;
    this.teams[teamId].spawnQueue = 0;
    this.ended = true;
    this.endReason = `${TEAM_NAMES[teamId] || 'Player'} forfeited!`;
    this.winner = this.computeWinner(teamId);
    return true;
  }

  // Classic Lemmings-style Nuke: clears your remaining stragglers while KEEPING your score!
  nukeTeam(teamId) {
    if (this.ended || teamId < 0 || teamId >= this.playerCount) return false;
    const team = this.teams[teamId];
    if (!team || team.nuked || team.forfeited) return false;
    team.nuked = true;
    team.spawnQueue = 0;
    let idx = 0;
    for (const c of this.critters) {
      if (c.team === teamId && c.state !== 'dead' && c.state !== 'exited') {
        c.nukePop = true;
        c.bombTimer = Math.min(56, 12 + idx * 4);
        idx++;
      }
    }
    this.pendingEvents.push({ type: 'nuke', team: teamId });
    return true;
  }

  computeWinner(excludeTeam = -1) {
    let best = null, tie = false;
    for (const t of this.teams) {
      if (t.id === excludeTeam || t.forfeited) continue;
      const better = !best
        || t.exited > best.exited
        || (t.exited === best.exited && t.alive > best.alive)
        || (t.exited === best.exited && t.alive === best.alive && t.exited > 0 && (t.lastExitTick || 999999) < (best.lastExitTick || 999999));
      const same = best && t.exited === best.exited && t.alive === best.alive && (t.exited === 0 || (t.lastExitTick || 999999) === (best.lastExitTick || 999999));
      if (better) { best = t; tie = false; }
      else if (same) { tie = true; }
    }
    return (tie || !best) ? -1 : best.id;
  }

  findCritterById(id, teamId) {
    return this.critters.find(c => c.id === id && c.team === teamId && c.state !== 'dead' && c.state !== 'exited') || null;
  }

  findFrontmostCritter(teamId) {
    const goal = this.goals[teamId];
    let best = null, bestD2 = Infinity;
    for (const c of this.critters) {
      if (c.team !== teamId || c.state === 'dead' || c.state === 'exited') continue;
      const dx = c.x - goal.x, dy = c.y - goal.y, d2 = dx * dx + dy * dy;
      if (d2 < bestD2) { bestD2 = d2; best = c; }
    }
    return best;
  }

  detonate(x, y, radius, ownerTeam, label = '') {
    const { rockBroken } = this.carveExplosive(x, y, radius);
    this.pendingEvents.push({ type: 'boom', x: Math.round(x), y: Math.round(y), r: radius, rockBroken: rockBroken > 30, label });
    const kr = radius + 6, kr2 = kr * kr;
    for (const c of this.critters) {
      if (c.state === 'dead' || c.state === 'exited') continue;
      const dx = c.x - x, dy = (c.y - 4) - y, d2 = dx * dx + dy * dy;
      if (d2 < kr2) { c.state = 'dead'; this.teams[c.team].dead++; }
      else if (d2 < (kr + 18) * (kr + 18)) {
        const d = Math.sqrt(d2) || 1;
        c.vx += (dx / d) * 2.2; c.vy -= 2.6;
        if (c.state === 'walk' || c.state === 'dig') { c.state = 'fall'; c.fallStartY = c.y; }
      }
    }
  }

  applyTool(teamId, cmd) {
    if (this.ended) return false;
    const team = this.teams[teamId], slotIdx = cmd.slot | 0;
    if (!team || slotIdx < 0 || slotIdx > 5) return false;
    const slot = team.tools[slotIdx];
    if (!slot || slot.count <= 0) return false;
    const tid = slot.id;
    const reveal = () => {
      if (slot.secret && !slot.revealed) {
        slot.revealed = true;
        this.pendingEvents.push({ type: 'secret_revealed', team: teamId, toolId: tid });
      }
    };
    if (tid === 'dig') {
      const c = this.findCritterById(cmd.critterId, teamId); if (!c) return false;
      const ang = Number.isFinite(cmd.angle) ? cmd.angle : (c.dir > 0 ? 0 : Math.PI);
      c.state = 'dig'; c.digDx = Math.cos(ang); c.digDy = Math.sin(ang); c.digProgress = 0; c.digTicks = 0;
      if (Math.abs(c.digDx) > 0.25) c.dir = c.digDx >= 0 ? 1 : -1;
      slot.count--; return true;
    }
    if (tid === 'stairs') {
      const c = this.findCritterById(cmd.critterId, teamId); if (!c) return false;
      c.state = 'build'; c.buildSteps = 30; c.buildTimer = 0; slot.count--; return true;
    }
    if (tid === 'bomb') {
      const c = this.findCritterById(cmd.critterId, teamId); if (!c || c.bombTimer > 0) return false;
      c.bombTimer = 90; slot.count--; return true;
    }
    if (tid === 'blocker') {
      const c = this.findCritterById(cmd.critterId, teamId); if (!c) return false;
      c.state = 'block'; slot.count--; reveal(); return true;
    }
    if (tid === 'parachute') {
      const c = this.findCritterById(cmd.critterId, teamId); if (!c || c.hasChute) return false;
      c.hasChute = true; slot.count--; reveal(); return true;
    }
    if (tid === 'mortar') {
      const shooter = this.findCritterById(cmd.critterId, teamId) || this.findFrontmostCritter(teamId);
      const sx = shooter ? shooter.x : this.spawns[teamId].x, sy = shooter ? shooter.y : this.spawns[teamId].y;
      const vx = Math.max(-10.5, Math.min(10.5, Number(cmd.vx) || 0)), vy = Math.max(-10.5, Math.min(10.5, Number(cmd.vy) || -5));
      this.projectiles.push({ team: teamId, x: sx, y: sy - 6, vx, vy, life: 240 });
      slot.count--; reveal();
      this.pendingEvents.push({ type: 'launch', team: teamId, x: Math.round(sx), y: Math.round(sy - 6) });
      return true;
    }
    if (tid === 'mine') {
      const pos = this.snapToSurface(Number(cmd.x), Number(cmd.y)); if (!pos) return false;
      this.hazards.push({ type: 'mine', team: teamId, x: pos.x, y: pos.y, armed: 24 });
      slot.count--; return true;
    }
    if (tid === 'spring') {
      const pos = this.snapToSurface(Number(cmd.x), Number(cmd.y)); if (!pos) return false;
      this.hazards.push({ type: 'spring', team: teamId, x: pos.x, y: pos.y, bounceAnim: 0, charges: 8 });
      slot.count--; reveal(); return true;
    }
    if (tid === 'freeze') {
      const fx = Math.max(8, Math.min(W - 8, Number(cmd.x) || W / 2)), fy = Math.max(8, Math.min(H - 8, Number(cmd.y) || H / 2));
      this.zones.push({ x: fx, y: fy, r: 42, life: 165, type: 0 });
      slot.count--; reveal();
      this.pendingEvents.push({ type: 'freeze', x: Math.round(fx), y: Math.round(fy) });
      for (const c of this.critters) {
        if (c.team !== teamId && c.state !== 'dead' && c.state !== 'exited') {
          const dx = c.x - fx, dy = (c.y - 4) - fy;
          if (dx * dx + dy * dy <= 42 * 42) c.frozenTimer = 165;
        }
      }
      return true;
    }
    if (tid === 'drill') {
      const c = this.findCritterById(cmd.critterId, teamId); if (!c) return false;
      c.state = 'drill'; c.digProgress = 0; c.digTicks = 0; slot.count--; reveal();
      this.pendingEvents.push({ type: 'drill', x: Math.round(c.x), y: Math.round(c.y) });
      return true;
    }
    if (tid === 'bridge') {
      const bx = Math.max(24, Math.min(W - 24, Number(cmd.x) || W / 2));
      const by = Math.max(24, Math.min(H - 30, Number(cmd.y) || H / 2));
      if (!this.buildSteelBridge(bx, by, 24)) return false;
      slot.count--; reveal();
      this.pendingEvents.push({ type: 'bridge', x: Math.round(bx), y: Math.round(by) });
      return true;
    }
    if (tid === 'vortex') {
      const vx = Math.max(12, Math.min(W - 12, Number(cmd.x) || W / 2));
      const vy = Math.max(12, Math.min(H - 12, Number(cmd.y) || H / 2));
      this.zones.push({ x: vx, y: vy, r: 48, life: 28, type: 2 });
      slot.count--; reveal();
      this.pendingEvents.push({ type: 'vortex', x: Math.round(vx), y: Math.round(vy) });
      for (const c of this.critters) {
        if (c.team !== teamId && c.state !== 'dead' && c.state !== 'exited') {
          const dx = c.x - vx, dy = (c.y - 4) - vy;
          if (dx * dx + dy * dy <= 48 * 48) {
            const push = dx === 0 ? (c.team === 0 ? -1 : 1) : Math.sign(dx);
            c.state = 'fall'; c.fallStartY = c.y; c.vx = push * 3.8; c.vy = -4.8; c.dir = push;
          }
        }
      }
      return true;
    }
    if (tid === 'turbo') {
      const tx = Math.max(12, Math.min(W - 12, Number(cmd.x) || W / 2));
      const ty = Math.max(12, Math.min(H - 12, Number(cmd.y) || H / 2));
      this.zones.push({ x: tx, y: ty, r: 48, life: 150, type: 1, team: teamId });
      slot.count--; reveal();
      this.pendingEvents.push({ type: 'turbo', x: Math.round(tx), y: Math.round(ty) });
      for (const c of this.critters) {
        if (c.team === teamId && c.state !== 'dead' && c.state !== 'exited') {
          const dx = c.x - tx, dy = (c.y - 4) - ty;
          if (dx * dx + dy * dy <= 48 * 48) c.turboTimer = 180;
        }
      }
      return true;
    }
    return false;
  }

  spawnCritter(teamId) {
    const t = this.teams[teamId]; if (t.spawnQueue <= 0) return;
    const sp = this.spawns[teamId]; t.spawnQueue--;
    this.critters.push({
      id: this.nextCritterId++, team: teamId, x: sp.x + (Math.random() - 0.5) * 4, y: sp.y,
      vx: 0, vy: 0, dir: sp.dir, state: 'fall', fallStartY: sp.y, hasChute: false,
      bombTimer: 0, frozenTimer: 0, turboTimer: 0, digDx: sp.dir, digDy: 0, digProgress: 0, digTicks: 0, buildSteps: 0, buildTimer: 0
    });
  }

  stepAI() {
    for (const tid of this.aiTeams) {
      const ai = this.teams[tid];
      if (!ai || ai.forfeited) continue;
      ai.aiCooldown--;
      if (ai.aiCooldown > 0) continue;
      this.decideAI(tid, ai);
      if (this.aiPace !== 1 && ai.aiCooldown > 0) {
        ai.aiCooldown = Math.round(ai.aiCooldown * this.aiPace * (0.75 + Math.random() * 0.6));
      }
    }
  }

  aiDropDepth(x, y, maxD = 180) {
    for (let d = 1; d <= maxD; d += 2) {
      const m = this.getMat(x, y + d);
      if (m === HAZARD) return { dist: d, hit: HAZARD };
      if (isSolid(m)) return { dist: d, hit: m };
    }
    return { dist: maxD + 1, hit: EMPTY };
  }

  aiScanRay(x, y, dx, dy, maxDist = 72, step = 3) {
    let dirt = 0, rock = 0, steel = 0, hazard = 0, endX = x, endY = y, brokeOut = false;
    for (let d = step; d <= maxDist; d += step) {
      const px = x + dx * d, py = y + dy * d;
      const m = this.getMat(px, py);
      endX = px; endY = py;
      if (m === DIRT || m === STAIRS) dirt++;
      else if (m === ROCK) { rock++; break; }
      else if (m === STEEL) { steel++; break; }
      else if (m === HAZARD) { hazard++; break; }
      else if (dirt >= 2) { brokeOut = true; break; }
    }
    return { dirt, rock, steel, hazard, brokeOut, endX, endY };
  }

  aiScanDrill(x, y, maxDist = 96, step = 3) {
    let solid = 0, steel = 0, hazard = 0, endY = y, brokeOut = false;
    for (let d = step; d <= maxDist; d += step) {
      const py = y + d;
      const m = this.getMat(x, py);
      endY = py;
      if (m === DIRT || m === ROCK || m === STAIRS) solid++;
      else if (m === STEEL) { steel++; break; }
      else if (m === HAZARD) { hazard++; break; }
      else if (solid >= 2) { brokeOut = true; break; }
    }
    return { solid, steel, hazard, brokeOut, endY };
  }

  aiMortarArcClear(sx, sy, vx, vy, targetX, targetY) {
    let x = sx, y = sy, svx = vx, svy = vy;
    for (let k = 0; k < 22; k++) {
      svy += 0.19; svx += this.wind * 0.068; x += svx; y += svy;
      if (Math.hypot(x - targetX, y - targetY) < 28) return true;
      if (x < 6 || x > W - 6 || y < 6 || y > H - 6) return false;
      if (k >= 2 && isSolid(this.getMat(x, y))) {
        return Math.hypot(x - sx, y - sy) > 42 && Math.hypot(x - targetX, y - targetY) < 38;
      }
    }
    return true;
  }

  // Ensures a bomb crater (~22px radius) won't breach into hazard/void beneath or destroy our own stairs
  aiBombSafe(ai, x, y) {
    if (y >= H - 52) return false;
    for (let dy = 6; dy <= 38; dy += 4) {
      if (this.getMat(x, y + dy) === HAZARD) return false;
    }
    if (this.aiRecentNear(ai, 'stairs', x, y, 34, 700)) return false;
    return true;
  }

  // Deep Ghost Rollout (up to 1500 steps) on the real terrain grid!
  // Accurately detects if a route ALREADY reaches the goal, where it falls into hazard/splats, its closest frontier `bestPt`, or where it hits a wall.
  aiSimulateGhost(sx, sy, sdir, goal, maxSteps = 1400) {
    let x = sx, y = sy, dir = sdir, state = 'walk', vx = 0, vy = 0, fallStartY = sy;
    let bestDist = Math.hypot(x - goal.x, y - goal.y);
    let bestPt = { x, y, dir };
    let lastEdge = null, edges = [], firstWall = null, turns = 0;
    const blockers = this.critters.filter(c => c.state === 'block');

    for (let step = 0; step < maxSteps; step++) {
      const d = Math.hypot(x - goal.x, y - goal.y);
      if (d < bestDist && state === 'walk') { bestDist = d; bestPt = { x, y, dir }; }
      if (Math.abs(x - goal.x) < 16 && Math.abs(y - (goal.y + 6)) < 24) {
        return { outcome: 'goal', bestDist: 0, bestPt, x, y, dir, lastEdge, edges, firstWall, steps: step };
      }
      if (this.getMat(x, y) === HAZARD || this.getMat(x, y + 1) === HAZARD) {
        return { outcome: 'hazard', bestDist, bestPt, x, y, dir, lastEdge, edges, firstWall, steps: step };
      }
      if (state === 'fall') {
        if (isSolid(this.getMat(x, y + 1)) && vy >= 0) {
          if (y - fallStartY > this.lethalFall) return { outcome: 'splat', bestDist, bestPt, x, y, dir, lastEdge, edges, firstWall, steps: step };
          vx = 0; vy = 0; state = 'walk'; continue;
        }
        vy = Math.min(4.6, vy + 0.23);
        vx = vx * 0.96 + this.wind * 0.024;
        const fnx = Math.max(8, Math.min(W - 8, x + vx));
        if (!isSolid(this.getMat(fnx, y - 4))) x = fnx; else vx = 0;
        const n = Math.max(1, Math.ceil(vy)), syStep = vy / n;
        for (let k = 0; k < n; k++) {
          const ny = y + syStep;
          if (isSolid(this.getMat(x, ny + 1))) { y = Math.floor(ny); break; }
          y = ny;
        }
        if (y > H - 4) return { outcome: 'hazard', bestDist, bestPt, x, y, dir, lastEdge, edges, firstWall, steps: step };
        continue;
      }
      for (const b of blockers) {
        if (Math.abs(y - b.y) < 12 && Math.abs(x - b.x) < 8) {
          if ((dir > 0 && x < b.x) || (dir < 0 && x > b.x)) { dir *= -1; x += dir * 2; turns++; }
        }
      }
      if (!isSolid(this.getMat(x, y + 1)) && !isSolid(this.getMat(x, y + 2))) {
        lastEdge = { x: x - dir * 5, y, dir };
        const prevE = edges.length ? edges[edges.length - 1] : null;
        if (!prevE || Math.hypot(lastEdge.x - prevE.x, lastEdge.y - prevE.y) > 18) {
          edges.push(lastEdge);
          if (edges.length > 6) edges.shift();
        }
        state = 'fall'; fallStartY = y; vy = 0.25; continue;
      }
      const nx = x + dir * 0.85;
      if (nx < 8 || nx > W - 8) { dir *= -1; turns++; continue; }
      if (isSolid(this.getMat(nx, y - 1))) {
        let climbed = false;
        for (let up = 2; up <= 6; up++) {
          if (!isSolid(this.getMat(nx, y - up)) && !isSolid(this.getMat(nx, y - up - 5))) { x = nx; y -= up - 1; climbed = true; break; }
        }
        if (!climbed) {
          if (!firstWall && (goal.x - x) * dir > -24) {
            let wm = EMPTY;
            for (const dy of [-2, -4, -6, -8]) {
              for (const dx of [1, 3, 6]) {
                const m = this.getMat(nx + dir * dx, y + dy);
                if (m === ROCK) { wm = ROCK; break; }
                if (m === STEEL && wm !== ROCK) wm = STEEL;
                else if ((m === DIRT || m === STAIRS) && wm === EMPTY) wm = DIRT;
              }
              if (wm === ROCK) break;
            }
            if (wm !== EMPTY) firstWall = { x, y, dir, mat: wm };
          }
          dir *= -1; turns++;
        }
      } else {
        x = nx;
        if (!isSolid(this.getMat(x, y + 1)) && isSolid(this.getMat(x, y + 2))) y += 1;
        else if (!isSolid(this.getMat(x, y + 2)) && isSolid(this.getMat(x, y + 3))) y += 2;
      }
    }
    return { outcome: turns >= 2 ? 'trapped' : 'timeout', bestDist, bestPt, x, y, dir, lastEdge, edges, firstWall, steps: maxSteps };
  }

  aiRecentNear(ai, toolId, x, y, radius = 32, maxAge = 240) {
    ai.aiActions = ai.aiActions.filter(a => this.tick - a.tick < maxAge);
    const r2 = radius * radius;
    return ai.aiActions.some(a => a.tool === toolId && (a.x - x) ** 2 + (a.y - y) ** 2 < r2);
  }

  aiRecord(ai, toolId, x, y) {
    ai.aiActions.push({ tool: toolId, x, y, tick: this.tick });
  }

  aiFindBestCluster(list, radius = 38) {
    let best = null, bestScore = 0;
    const r2 = radius * radius;
    for (const c of list) {
      let score = 0;
      for (const o of list) {
        const dx = o.x - c.x, dy = o.y - c.y;
        if (dx * dx + dy * dy <= r2) score += (o.state === 'build' || o.state === 'dig') ? 2.4 : 1;
      }
      if (score > bestScore) { bestScore = score; best = c; }
    }
    return { target: best, score: bestScore };
  }

  decideAI(myTeam, ai) {
    const goal = this.goals[myTeam];
    const topEnemy = this.teams.filter(t => t.id !== myTeam && !t.forfeited).sort((a, b) => b.exited - a.exited)[0] || this.teams[(myTeam + 1) % this.playerCount];
    const enemyTeam = topEnemy.id;
    const enemyGoal = this.goals[enemyTeam];
    const myCritters = this.critters.filter(c => c.team === myTeam && c.state !== 'dead' && c.state !== 'exited');
    const enemyCritters = this.critters.filter(c => c.team !== myTeam && c.state !== 'dead' && c.state !== 'exited');
    if (myCritters.length === 0) { ai.aiCooldown = 12; return; }

    const byGoal = [...myCritters].sort((a, b) => Math.hypot(a.x - goal.x, a.y - goal.y) - Math.hypot(b.x - goal.x, b.y - goal.y));
    const slotOf = (id) => ai.tools.findIndex(t => t.id === id && t.count > 0);
    const clutch = (this.remainingTicks < 1350 || ai.exited < this.teams[enemyTeam].exited) ? 0.78 : 1.0;

    // 1. INSTANT EMERGENCY: Parachute rescue if any critter is falling to splat/hazard
    const chuteIdx = slotOf('parachute');
    if (chuteIdx >= 0) {
      for (const c of byGoal) {
        if (c.state === 'fall' && !c.hasChute) {
          const drop = this.aiDropDepth(c.x, c.y, 140);
          const fallen = c.y - (c.fallStartY ?? c.y);
          if ((fallen + drop.dist) > this.lethalFall - 6 || (drop.hit === HAZARD && Math.abs(this.wind) > 0.15)) {
            if (this.applyTool(myTeam, { slot: chuteIdx, critterId: c.id })) {
              ai.aiCooldown = 6; return;
            }
          }
        }
      }
    }

    const walkers = byGoal.filter(c => c.state === 'walk' && c.bombTimer === 0);
    const busyShaping = myCritters.some(c => c.state === 'dig' || c.state === 'build' || c.state === 'drill' || c.bombTimer > 0);
    const spawn = this.spawns[myTeam];
    const spawnRoll = this.aiSimulateGhost(spawn.x, spawn.y + 6, spawn.dir, goal, 1800);
    const leadRoll = walkers.length > 0 ? this.aiSimulateGhost(walkers[0].x, walkers[0].y, walkers[0].dir, goal, 1400) : spawnRoll;
    const highwayOpen = spawnRoll.outcome === 'goal';

    let hoverWait = false;
    // 2. GRANDMASTER LOOKAHEAD PLANNER v6: one clean terrain-shaping move at a time, ALWAYS at the frontier!
    if (!highwayOpen && walkers.length > 0 && !busyShaping) {
      const digIdx = slotOf('dig');
      const stairIdx = slotOf('stairs');
      const bombIdx = slotOf('bomb');
      const blockIdx = slotOf('blocker');
      const drillIdx = slotOf('drill');
      const bridgeIdx = slotOf('bridge');
      const scoreRoll = (r) => (r.outcome === 'goal' ? -700 + r.steps * 0.06 : r.bestDist + (r.outcome === 'hazard' || r.outcome === 'splat' ? 320 : 0));

      // 2A. INSTANT STEEL BRIDGE across fatal chasm ONLY when heading toward goal!
      const fatalEdges = [];
      const addEdges = (roll) => {
        if (roll.outcome !== 'hazard' && roll.outcome !== 'splat') return;
        const list = (roll.edges && roll.edges.length) ? [...roll.edges].reverse() : (roll.lastEdge ? [roll.lastEdge] : []);
        list.forEach((edge, idx) => {
          if (!fatalEdges.some(fe => Math.hypot(fe.edge.x - edge.x, fe.edge.y - edge.y) < 10)) {
            fatalEdges.push({ edge, roll, isPrimary: idx === 0 });
          }
        });
      };
      addEdges(spawnRoll);
      addEdges(leadRoll);

      if (bridgeIdx >= 0 && fatalEdges.length > 0) {
        for (const { edge, roll, isPrimary } of fatalEdges) {
          if (!isPrimary) continue;
          if ((goal.x - edge.x) * edge.dir < -16) continue; // never bridge AWAY from goal!
          const bx = Math.max(24, Math.min(W - 24, edge.x + edge.dir * 24));
          const by = Math.max(24, Math.min(H - 30, edge.y + 1));
          // Never seal off our own goal located directly below the gap!
          if (Math.abs(bx - goal.x) < 56 && goal.y > by + 16) continue;
          if (this.aiRecentNear(ai, 'bridge', bx, by, 40, 1200)) continue;
          // Verify that walking off the far end of the Steel Bridge actually improves our path!
          const farX = Math.max(10, Math.min(W - 10, bx + edge.dir * 27));
          const farY = Math.max(16, by - 4);
          if (isSolid(this.getMat(farX, farY)) && isSolid(this.getMat(farX, farY - 6))) continue; // don't bridge straight into a cliff face when stairs are needed!
          const simAfter = this.aiSimulateGhost(farX, farY, edge.dir, goal, 1400);
          if (simAfter.outcome === 'goal' || scoreRoll(simAfter) < scoreRoll(roll) - 14) {
            if (this.applyTool(myTeam, { slot: bridgeIdx, x: bx, y: by })) {
              this.aiRecord(ai, 'bridge', bx, by);
              ai.aiCooldown = 14; return;
            }
          }
        }
      }

      // 2B. FIX FATAL CLIFF EDGES: primary cliff lip FIRST, fallback to preceding deck ledge ONLY when primary lip is unbuildable (e.g. curved Iceberg Flotilla cliffs)!
      if (fatalEdges.length > 0) {
        const canStairFrom = (ex, ey, edir) => {
          let sx = ex, sy = ey, steps = 0;
          for (let st = 0; st < 30; st++) {
            if (isSolid(this.getMat(sx + edir * 6, sy - 7))) break;
            sx += edir * 2.3; sy -= 1.25; steps = st + 1;
            if (sx < 10 || sx > W - 10 || sy < 16) break;
            if (st > 4 && isSolid(this.getMat(sx + edir * 4, sy + 2))) break;
          }
          return { sx, sy, steps };
        };
        const primaryBuildable = fatalEdges.some(fe => fe.isPrimary && canStairFrom(fe.edge.x, fe.edge.y, fe.edge.dir).steps >= 5);
        const activeEdges = primaryBuildable ? fatalEdges.filter(fe => fe.isPrimary) : fatalEdges;

        let verifiedStair = null;
        let chainStair = null;
        let bestEdgeWalker = null, bestEdgeRoll = activeEdges[0].roll, le = activeEdges[0].edge;

        for (const { edge, roll } of activeEdges) {
          let edgeHit = null, bestLipErr = 999;
          for (const c of walkers) {
            if (c.dir !== edge.dir || Math.abs(c.y - edge.y) > 14) continue;
            const dLip = (edge.x - c.x) * edge.dir;
            if (dLip >= -4 && dLip <= 4) {
              const err = Math.abs(dLip - 1);
              if (err < bestLipErr) { bestLipErr = err; edgeHit = c; }
            } else if (dLip > 4 && dLip <= 38) {
              hoverWait = true;
            }
          }
          if (!edgeHit) continue;
          if (!bestEdgeWalker) { bestEdgeWalker = edgeHit; bestEdgeRoll = roll; le = edge; }

          // Never stack stairs on the middle of existing stairs (only allow chaining from the tip!)
          const midStair = this.getMat(edgeHit.x, edgeHit.y + 1) === STAIRS && isSolid(this.getMat(edgeHit.x + edgeHit.dir * 5, edgeHit.y + 1));
          if (stairIdx >= 0 && !midStair && !this.aiRecentNear(ai, 'stairs', edgeHit.x, edgeHit.y, 24, 600)) {
            const { sx, sy, steps } = canStairFrom(edgeHit.x, edgeHit.y, edgeHit.dir);
            if (steps >= 5) {
              const simAfter = this.aiSimulateGhost(sx, sy, edgeHit.dir, goal, 1400);
              const curScore = scoreRoll(roll), newScore = scoreRoll(simAfter);
              if (simAfter.outcome === 'goal' || (simAfter.outcome !== 'hazard' && simAfter.outcome !== 'splat')) {
                if (!verifiedStair || newScore < verifiedStair.score) {
                  verifiedStair = { c: edgeHit, simAfter, score: newScore };
                }
              } else {
                const towardGoalX = (goal.x - edgeHit.x) * edgeHit.dir > 16;
                const dropFromTop = this.aiDropDepth(sx, sy, 140);
                const splatsOnCloseLand = dropFromTop.hit !== HAZARD && dropFromTop.hit !== EMPTY && dropFromTop.dist > this.lethalFall && dropFromTop.dist < 95;
                const safeHeight = edgeHit.y >= 62 && sy >= 46 && !splatsOnCloseLand;
                if (towardGoalX && safeHeight && steps >= 10 && (sx - edgeHit.x) * edgeHit.dir >= 22 && newScore < curScore - 10) {
                  if (!chainStair || newScore < chainStair.score) {
                    chainStair = { c: edgeHit, simAfter, score: newScore };
                  }
                }
              }
            }
          }
        }

        // Priority 1: Verified safe staircase (lands cleanly or hits goal!)
        if (verifiedStair) {
          if (this.applyTool(myTeam, { slot: stairIdx, critterId: verifiedStair.c.id })) {
            this.aiRecord(ai, 'stairs', verifiedStair.c.x, verifiedStair.c.y);
            ai.aiCooldown = 34; return;
          }
        }

        // Priority 2: Verified safe dig/drill DOWN before the cliff when goal is genuinely below us (e.g. Sky Archipelago lower tier!)
        const nearBack = walkers.find(c => Math.hypot(c.x - le.x, c.y - le.y) < 52 && goal.y > c.y + 18);
        if (nearBack) {
          if (drillIdx >= 0 && !this.aiRecentNear(ai, 'drill', nearBack.x, nearBack.y, 28, 220)) {
            const dr = this.aiScanDrill(nearBack.x, nearBack.y + 4, 96, 3);
            if (dr.brokeOut && dr.steel === 0 && dr.hazard === 0 && dr.endY < H - 36) {
              const simAfter = this.aiSimulateGhost(nearBack.x, dr.endY, nearBack.dir, goal, 1400);
              if (simAfter.outcome === 'goal' || (simAfter.outcome !== 'hazard' && simAfter.outcome !== 'splat' && simAfter.bestDist < bestEdgeRoll.bestDist - 40)) {
                if (this.applyTool(myTeam, { slot: drillIdx, critterId: nearBack.id })) {
                  this.aiRecord(ai, 'drill', nearBack.x, nearBack.y);
                  ai.aiCooldown = 28; return;
                }
              }
            }
          }
          if (digIdx >= 0 && !this.aiRecentNear(ai, 'dig', nearBack.x, nearBack.y, 26, 200)) {
            for (const ang of [Math.PI * 0.5, nearBack.dir > 0 ? 0.58 : Math.PI - 0.58, nearBack.dir > 0 ? 0.95 : Math.PI - 0.95]) {
              const dx = Math.cos(ang), dy = Math.sin(ang);
              const ray = this.aiScanRay(nearBack.x, nearBack.y - 2, dx, dy, 66, 3);
              if (ray.dirt < 2 || ray.hazard > 0 || !ray.brokeOut || ray.endY > H - 36) continue;
              const simAfter = this.aiSimulateGhost(ray.endX, ray.endY, Math.abs(dx) > 0.2 ? (dx >= 0 ? 1 : -1) : nearBack.dir, goal, 1400);
              if (simAfter.outcome === 'goal' || (simAfter.outcome !== 'hazard' && simAfter.outcome !== 'splat' && simAfter.bestDist < bestEdgeRoll.bestDist - 45)) {
                if (this.applyTool(myTeam, { slot: digIdx, critterId: nearBack.id, angle: ang })) {
                  this.aiRecord(ai, 'dig', nearBack.x, nearBack.y);
                  ai.aiCooldown = 28; return;
                }
              }
            }
          }
        }

        // Priority 3: Speculative chasm-spanning staircase (first half of a 2-stair bridge)
        if (chainStair) {
          if (this.applyTool(myTeam, { slot: stairIdx, critterId: chainStair.c.id })) {
            this.aiRecord(ai, 'stairs', chainStair.c.x, chainStair.c.y);
            ai.aiCooldown = 34; return;
          }
        }

        // Priority 4: Blocker to bounce squad back if reverse path actually reaches goal or safe ground!
        if (bestEdgeWalker && blockIdx >= 0 && myCritters.length >= 3 && !this.aiRecentNear(ai, 'blocker', bestEdgeWalker.x, bestEdgeWalker.y, 36, 260)) {
          const revRoll = this.aiSimulateGhost(bestEdgeWalker.x - bestEdgeWalker.dir * 6, bestEdgeWalker.y, -bestEdgeWalker.dir, goal, 1400);
          if (revRoll.outcome === 'goal' || (revRoll.outcome !== 'hazard' && revRoll.outcome !== 'splat' && revRoll.bestDist < bestEdgeRoll.bestDist - 80)) {
            if (this.applyTool(myTeam, { slot: blockIdx, critterId: bestEdgeWalker.id })) {
              this.aiRecord(ai, 'blocker', bestEdgeWalker.x, bestEdgeWalker.y);
              ai.aiCooldown = 28; return;
            }
          }
        }
      }

      // 2C. BREAK THROUGH BLOCKING WALL (`spawnRoll.firstWall`) — multi-angle ghost-verified tunneling & safe rock/dirt blasting!
      if (spawnRoll.firstWall) {
        const fw = spawnRoll.firstWall;
        const atWall = walkers.find(c => c.dir === fw.dir && Math.abs(c.y - fw.y) <= 14 && Math.abs(c.x - fw.x) <= 22);
        if (fw.mat === ROCK && stairIdx >= 0 && !this.aiRecentNear(ai, 'stairs', fw.x, fw.y, 26, 240)) {
          const approach = walkers.find(c => { const dW = (fw.x - c.x) * fw.dir; return c.dir === fw.dir && Math.abs(c.y - fw.y) <= 12 && dW >= 6 && dW <= 26; });
          if (approach) {
            let sx = approach.x, sy = approach.y, steps = 0;
            for (let st = 0; st < 28; st++) {
              if (isSolid(this.getMat(sx + approach.dir * 6, sy - 7))) break;
              sx += approach.dir * 2.3; sy -= 1.25; steps = st + 1;
              if (st > 5 && isSolid(this.getMat(sx + approach.dir * 4, sy + 2))) break;
            }
            if (steps >= 7) {
              const simAfter = this.aiSimulateGhost(sx, sy, approach.dir, goal, 1200);
              if (simAfter.outcome !== 'hazard') {
                if (this.applyTool(myTeam, { slot: stairIdx, critterId: approach.id })) {
                  this.aiRecord(ai, 'stairs', approach.x, approach.y);
                  ai.aiCooldown = 32; return;
                }
              }
            }
          }
        }
        if ((fw.mat === ROCK || (fw.mat === DIRT && digIdx < 0)) && bombIdx >= 0 && !this.aiRecentNear(ai, 'bomb', fw.x, fw.y, 38, 220)) {
          // Simulate exact 90-tick fuse blast point and pick the bomber exploding CLOSEST to the wall (never on stairs or above hazard!)
          let bestBomber = null, bestErr = 999;
          for (const c of walkers) {
            if (Math.hypot(c.x - fw.x, c.y - fw.y) > 95) continue;
            const blast = this.aiSimulateGhost(c.x, c.y, c.dir, goal, 90);
            const err = Math.hypot(blast.x - fw.x, blast.y - fw.y);
            if (err <= 22 && err < bestErr && this.aiBombSafe(ai, blast.x, blast.y)) {
              bestErr = err; bestBomber = c;
            }
          }
          if (bestBomber) {
            if (this.applyTool(myTeam, { slot: bombIdx, critterId: bestBomber.id })) {
              this.aiRecord(ai, 'bomb', fw.x, fw.y);
              ai.aiCooldown = 44; return;
            }
          }
        }
        let triedDig = false;
        if (fw.mat === DIRT && digIdx >= 0 && atWall && !this.aiRecentNear(ai, 'dig', atWall.x, atWall.y, 20, 210)) {
          const aimed = Math.atan2(Math.max(-24, Math.min(24, goal.y - atWall.y)), fw.dir * 52);
          const horiz = fw.dir > 0 ? 0 : Math.PI;
          const upAng = fw.dir > 0 ? -0.26 : Math.PI + 0.26;
          const dnAng = fw.dir > 0 ? 0.26 : Math.PI - 0.26;
          const candAngles = [aimed, horiz, upAng, dnAng];
          let bestDig = null;
          const baseScore = scoreRoll(spawnRoll);
          for (const ang of candAngles) {
            const dx = Math.cos(ang), dy = Math.sin(ang);
            const ray = this.aiScanRay(atWall.x, atWall.y - 4, dx, dy, 68, 3);
            if (ray.dirt < 2 || ray.hazard > 0 || ray.endY > H - 34) continue;
            if (!ray.brokeOut && (ray.dirt < 5 || ray.rock > 0 || ray.steel > 0)) continue;
            let score = -999;
            if (ray.brokeOut) {
              // Check immediate landing safety (stops digging straight into lethal shafts/lava, while STILL breaking walls that lead to later chasms!)
              const exitDrop = this.aiDropDepth(ray.endX, ray.endY, 140);
              if (exitDrop.hit === HAZARD || exitDrop.dist > this.lethalFall) continue;
              const simAfter = this.aiSimulateGhost(ray.endX, ray.endY, fw.dir, goal, 1400);
              const nd = Math.hypot(ray.endX - goal.x, ray.endY - goal.y);
              const cd = Math.hypot(atWall.x - goal.x, atWall.y - goal.y);
              score = (simAfter.outcome === 'hazard' || simAfter.outcome === 'splat')
                ? (cd - nd) * 1.1 + 18
                : Math.max((cd - nd) * 1.1 + 25, baseScore - scoreRoll(simAfter) + 45);
              score += Math.max(0, 38 - Math.abs(ray.endY - goal.y) * 0.45);
            } else {
              const nd = Math.hypot(ray.endX - goal.x, ray.endY - goal.y);
              const cd = Math.hypot(atWall.x - goal.x, atWall.y - goal.y);
              score = (cd - nd) * 1.15 - Math.abs(ray.endY - goal.y) * 0.25;
            }
            if (dy > 0.15 && goal.y <= atWall.y + 10) score -= 35;
            if (score > 8 && (!bestDig || score > bestDig.score)) bestDig = { ang, score };
          }
          if (bestDig) {
            triedDig = true;
            if (this.applyTool(myTeam, { slot: digIdx, critterId: atWall.id, angle: bestDig.ang })) {
              this.aiRecord(ai, 'dig', atWall.x, atWall.y);
              ai.aiCooldown = 32; return;
            }
          }
        }
        // If a thin dirt skin hides granite ROCK behind it (no valid dig angle!), blast through with a timed bomb!
        if (fw.mat === DIRT && !triedDig && atWall && bombIdx >= 0 && !this.aiRecentNear(ai, 'bomb', fw.x, fw.y, 38, 260)) {
          const checkRock = this.aiScanRay(atWall.x, atWall.y - 4, fw.dir, 0, 36, 3);
          if (checkRock.rock > 0) {
            let bestBomber = null, bestErr = 999;
            for (const c of walkers) {
              if (Math.hypot(c.x - fw.x, c.y - fw.y) > 95) continue;
              const blast = this.aiSimulateGhost(c.x, c.y, c.dir, goal, 90);
              const err = Math.hypot(blast.x - fw.x, blast.y - fw.y);
              if (err <= 22 && err < bestErr && this.aiBombSafe(ai, blast.x, blast.y)) { bestErr = err; bestBomber = c; }
            }
            if (bestBomber && this.applyTool(myTeam, { slot: bombIdx, critterId: bestBomber.id })) {
              this.aiRecord(ai, 'bomb', fw.x, fw.y);
              ai.aiCooldown = 44; return;
            }
          }
        }
      }

      // 2C-2. MULTI-STAIR GOAL CLIMBING: if walkers pass BELOW the goal (up to 125px below!), start & chain stairs straight into the door!
      if (stairIdx >= 0) {
        let bestClimber = null;
        for (const c of walkers) {
          const dxG = (goal.x - c.x) * c.dir;
          const dyG = c.y - goal.y;
          if (dyG < 12 || dyG > 125) continue;
          const midStair = this.getMat(c.x, c.y + 1) === STAIRS && isSolid(this.getMat(c.x + c.dir * 5, c.y + 1));
          if (midStair) continue;
          const onStairTip = this.getMat(c.x, c.y + 1) === STAIRS && !isSolid(this.getMat(c.x + c.dir * 5, c.y + 1));
          const idealDx = dyG * 1.82;
          const inLaunchWindow = dxG >= Math.max(16, idealDx - 56) && dxG <= Math.min(240, idealDx + 44);
          if (!inLaunchWindow && !(onStairTip && dxG >= 10 && dxG <= 190)) continue;
          if (this.aiRecentNear(ai, 'stairs', c.x, c.y, 28, 650)) continue;

          let sx = c.x, sy = c.y, steps = 0, hitGoal = false;
          for (let st = 0; st < 30; st++) {
            if (isSolid(this.getMat(sx + c.dir * 6, sy - 7))) break;
            sx += c.dir * 2.3; sy -= 1.25; steps = st + 1;
            if (sx < 10 || sx > W - 10 || sy < 16) break;
            if (Math.abs(sx - goal.x) < 18 && Math.abs(sy - (goal.y + 6)) < 26) { hitGoal = true; break; }
            if (st > 4 && isSolid(this.getMat(sx + c.dir * 4, sy + 2))) break;
          }
          if (hitGoal || steps >= 10) {
            const simAfter = hitGoal ? { outcome: 'goal', bestDist: 0 } : this.aiSimulateGhost(sx, sy, c.dir, goal, 1000);
            if (simAfter.outcome === 'hazard') continue;
            const curDist = Math.hypot(c.x - goal.x, c.y - goal.y);
            const tipDist = Math.hypot(sx - goal.x, sy - goal.y);
            const climbsWell = hitGoal || simAfter.outcome === 'goal' || tipDist < curDist - 18 || (onStairTip && sy < c.y - 16);
            if (climbsWell) {
              const pri = (hitGoal || simAfter.outcome === 'goal' ? 500 : 0) + (onStairTip ? 140 : 0) - Math.abs(dxG - idealDx) * 0.6 - dyG * 0.5;
              if (!bestClimber || pri > bestClimber.pri) bestClimber = { c, pri };
            }
          }
        }
        if (bestClimber) {
          if (this.applyTool(myTeam, { slot: stairIdx, critterId: bestClimber.c.id })) {
            this.aiRecord(ai, 'stairs', bestClimber.c.x, bestClimber.c.y);
            ai.aiCooldown = 34; return;
          }
        }
      }

      // 2D. IF TRAPPED OR STALLED: ONLY ACT RIGHT AT THE FRONTIER (`bestPt`), NEVER PANIC BACK AT SPAWN!
      if (spawnRoll.outcome === 'trapped' || spawnRoll.outcome === 'timeout') {
        const bp = spawnRoll.bestPt || spawnRoll;
        const frontierWalkers = walkers.filter(c => Math.hypot(c.x - bp.x, c.y - bp.y) < 26);
        if (frontierWalkers.length > 0) {
          let bestMove = null;
          const baseScore = scoreRoll(spawnRoll);
          for (const c of frontierWalkers.slice(0, 5)) {
            // Full-direction DIGGING from frontier toward goal (avoid digging down into basements when goal is level/above!)
            if (digIdx >= 0 && !this.aiRecentNear(ai, 'dig', c.x, c.y, 20, 210)) {
              const direct = Math.atan2(goal.y - c.y, goal.x - c.x);
              const fwd = c.dir > 0 ? 0 : Math.PI;
              const angles = [direct, fwd, c.dir > 0 ? -0.32 : Math.PI + 0.32, c.dir > 0 ? 0.32 : Math.PI - 0.32, c.dir > 0 ? 0.72 : Math.PI - 0.72, Math.PI * 0.5];
              for (const ang of angles) {
                const dx = Math.cos(ang), dy = Math.sin(ang);
                const ray = this.aiScanRay(c.x, c.y - 4, dx, dy, 72, 3);
                if (ray.dirt < 2 || ray.hazard > 0 || ray.endY > H - 34) continue;
                let gain = -999;
                if (ray.brokeOut) {
                  const exitDrop = this.aiDropDepth(ray.endX, ray.endY, 140);
                  if (exitDrop.hit === HAZARD || exitDrop.dist > this.lethalFall) continue;
                  const simAfter = this.aiSimulateGhost(ray.endX, ray.endY, Math.abs(dx) > 0.2 ? (dx >= 0 ? 1 : -1) : c.dir, goal, 1400);
                  const nd = Math.hypot(ray.endX - goal.x, ray.endY - goal.y), cd = Math.hypot(c.x - goal.x, c.y - goal.y);
                  if (simAfter.outcome !== 'hazard' && simAfter.outcome !== 'splat') gain = baseScore - scoreRoll(simAfter);
                  if (gain <= 18 && nd < cd - 16) gain = (cd - nd) * 1.35;
                  gain += Math.max(0, 28 - Math.abs(ray.endY - goal.y) * 0.35);
                } else if (ray.dirt >= 5 && ray.rock === 0 && ray.steel === 0) {
                  const nd = Math.hypot(ray.endX - goal.x, ray.endY - goal.y), cd = Math.hypot(c.x - goal.x, c.y - goal.y);
                  if (nd < cd - 16) gain = (cd - nd) * 1.35 - Math.abs(ray.endY - goal.y) * 0.2;
                }
                if (dy > 0.18 && goal.y <= c.y + 12) gain -= 40;
                if (gain > 18 && (!bestMove || gain > bestMove.gain)) {
                  bestMove = { gain, tool: 'dig', x: c.x, y: c.y, cmd: { slot: digIdx, critterId: c.id, angle: ang } };
                }
              }
            }

            // Multi-stair climbing from frontier out of bowls/valleys or up to higher goals!
            const midStair = this.getMat(c.x, c.y + 1) === STAIRS && isSolid(this.getMat(c.x + c.dir * 5, c.y + 1));
            if (stairIdx >= 0 && !midStair && !this.aiRecentNear(ai, 'stairs', c.x, c.y, 28, 650)) {
              const facingGoal = (goal.x - c.x) * c.dir > 12;
              const ridgeAhead = isSolid(this.getMat(c.x + c.dir * 26, c.y - 16)) || isSolid(this.getMat(c.x + c.dir * 18, c.y - 10));
              if (facingGoal && (goal.y < c.y - 10 || ridgeAhead)) {
                let sx = c.x, sy = c.y, steps = 0;
                for (let st = 0; st < 30; st++) {
                  if (isSolid(this.getMat(sx + c.dir * 6, sy - 7))) break;
                  sx += c.dir * 2.3; sy -= 1.25; steps = st + 1;
                  if (sx < 10 || sx > W - 10 || sy < 16) break;
                  if (st > 4 && isSolid(this.getMat(sx + c.dir * 4, sy + 2))) break;
                }
                if (steps >= 8) {
                  const simAfter = this.aiSimulateGhost(sx, sy, c.dir, goal, 1400);
                  if (simAfter.outcome !== 'hazard') {
                    let gain = baseScore - scoreRoll(simAfter);
                    if (gain <= 20 && steps >= 11 && sy < c.y - 14) gain = 34 + steps;
                    if (gain > 20 && (!bestMove || gain > bestMove.gain)) {
                      bestMove = { gain, tool: 'stairs', x: c.x, y: c.y, cmd: { slot: stairIdx, critterId: c.id } };
                    }
                  }
                }
              }
            }

            // MEGA DRILL straight through Dirt OR Granite ROCK from frontier when goal is below!
            if (drillIdx >= 0 && goal.y > c.y + 14 && !this.aiRecentNear(ai, 'drill', c.x, c.y, 28, 220)) {
              const dr = this.aiScanDrill(c.x, c.y + 4, 96, 3);
              if (dr.solid >= 2 && dr.steel === 0 && dr.hazard === 0 && dr.endY < H - 36 && (dr.brokeOut || dr.solid >= 5)) {
                const simAfter = dr.brokeOut ? this.aiSimulateGhost(c.x, dr.endY, c.dir, goal, 1400) : null;
                const gain = simAfter ? Math.max(95, baseScore - scoreRoll(simAfter)) : 90;
                if ((!simAfter || simAfter.outcome !== 'hazard') && (!bestMove || gain > bestMove.gain)) {
                  bestMove = { gain, tool: 'drill', x: c.x, y: c.y, cmd: { slot: drillIdx, critterId: c.id } };
                }
              }
            }

            // BOMB at frontier if granite ROCK blocks the direct path (or out of Dig while facing a dirt wall) — NEVER breach into hazard!
            if (bombIdx >= 0 && !this.aiRecentNear(ai, 'bomb', c.x, c.y, 38, 240)) {
              const direct = Math.atan2(goal.y - c.y, goal.x - c.x);
              const rRay = this.aiScanRay(c.x, c.y - 4, Math.cos(direct), Math.sin(direct), 30, 3);
              const rockNear = rRay.rock > 0 || this.getMat(c.x + c.dir * 12, c.y - 5) === ROCK;
              const stuckWall = digIdx < 0 && rRay.dirt >= 2 && (goal.x - c.x) * c.dir > 0;
              if ((rockNear || stuckWall) && this.aiBombSafe(ai, c.x, c.y)) {
                const blast = this.aiSimulateGhost(c.x, c.y, c.dir, goal, 90);
                if (this.aiBombSafe(ai, blast.x, blast.y)) {
                  const gain = rockNear ? 112 : 42;
                  if (!bestMove || gain > bestMove.gain) {
                    bestMove = { gain, tool: 'bomb', x: c.x, y: c.y, cmd: { slot: bombIdx, critterId: c.id } };
                  }
                }
              }
            }
          }
          if (bestMove) {
            if (this.applyTool(myTeam, bestMove.cmd)) {
              this.aiRecord(ai, bestMove.tool, bestMove.x, bestMove.y);
              ai.aiCooldown = 32; return;
            }
          }
        }
      }
    }

    // 3. INDEPENDENT OFFENSE & HASTE TIMER (NEVER destroy our own highway/bridges!)
    if (this.tick >= (ai.aiOffenseCooldown || 100) && (highwayOpen || this.tick > 440) && (enemyCritters.length >= 2 || (highwayOpen && myCritters.length >= 4))) {
      let fired = false;

      // Sprint squad home with 2× Haste once highway is open!
      const turboIdx = slotOf('turbo');
      if (!fired && turboIdx >= 0 && highwayOpen && myCritters.length >= 4) {
        const { target, score } = this.aiFindBestCluster(myCritters, 44);
        if (target && score >= 3 && !target.turboTimer && !this.aiRecentNear(ai, 'turbo', target.x, target.y, 50, 220)) {
          if (this.applyTool(myTeam, { slot: turboIdx, x: target.x, y: target.y })) { this.aiRecord(ai, 'turbo', target.x, target.y); fired = true; }
        }
      }

      // Offensive suicide-bomb ONLY when highway is already open, far from our own goal, on thick ground (never on a bridge/floor over hazard!)
      const bombIdx = slotOf('bomb');
      if (!fired && bombIdx >= 0 && highwayOpen && enemyCritters.length >= 3) {
        for (const c of myCritters) {
          if (c.bombTimer > 0 || this.aiRecentNear(ai, 'bomb', c.x, c.y, 32, 180)) continue;
          if (Math.hypot(c.x - goal.x, c.y - goal.y) < 95 || !this.aiBombSafe(ai, c.x, c.y) || !isSolid(this.getMat(c.x, c.y + 24))) continue;
          let nearEnemies = 0, nearAllies = 0;
          for (const e of enemyCritters) if (Math.hypot(e.x - c.x, e.y - c.y) < 26) nearEnemies++;
          for (const a of myCritters) if (a.id !== c.id && Math.hypot(a.x - c.x, a.y - c.y) < 28) nearAllies++;
          if (nearEnemies >= 3 && nearAllies <= 1) {
            if (this.applyTool(myTeam, { slot: bombIdx, critterId: c.id })) { this.aiRecord(ai, 'bomb', c.x, c.y); fired = true; break; }
          }
        }
      }

      // Shared friendly-fire & infrastructure shield: NEVER drop mines, springs, vortices, freeze, or mortars on our own spawn/goal/bridges/allies!
      const safeOffense = (tx, ty, allyR = 54) => {
        if (Math.hypot(tx - goal.x, ty - goal.y) < 76) return false;
        if (Math.hypot(tx - spawn.x, ty - spawn.y) < 76) return false;
        if (this.aiRecentNear(ai, 'stairs', tx, ty, 64, 1200) || this.aiRecentNear(ai, 'bridge', tx, ty, 64, 1200)) return false;
        for (const a of myCritters) if (Math.hypot(a.x - tx, a.y - ty) < allyR) return false;
        return true;
      };

      // Mortar bombardment: wait until highway is open (or late game >900t), and NEVER blast near our own goal/spawn/stairs!
      const mortarIdx = slotOf('mortar');
      if (!fired && mortarIdx >= 0 && (highwayOpen || this.tick > 900) && enemyCritters.length >= 2) {
        const { target, score } = this.aiFindBestCluster(enemyCritters, 34);
        if (target && score >= (highwayOpen ? 1.5 : 2.8) && safeOffense(target.x, target.y, 68)) {
          const shooter = byGoal[0];
          for (const tF of [36, 50, 64]) {
            const predX = target.x + (target.state === 'walk' ? target.dir * 0.65 * tF : 0);
            const predY = target.y - 4;
            const dx = predX - shooter.x, dy = predY - (shooter.y - 6);
            const jitter = this.aiPace > 1 ? 0.45 : 0.18;
            const vx = (dx - 0.5 * this.wind * 0.068 * tF * tF) / tF + (Math.random() - 0.5) * jitter;
            const vy = (dy - 0.5 * 0.19 * tF * tF) / tF + (Math.random() - 0.5) * jitter;
            if (Math.abs(vx) <= 10.0 && vy >= -10.2 && vy <= 1.5 && this.aiMortarArcClear(shooter.x, shooter.y - 6, vx, vy, predX, predY)) {
              if (this.applyTool(myTeam, { slot: mortarIdx, critterId: shooter.id, vx, vy })) { fired = true; break; }
            }
          }
        }
      }

      const vortexIdx = slotOf('vortex');
      if (!fired && vortexIdx >= 0 && enemyCritters.length >= 2) {
        const { target, score } = this.aiFindBestCluster(enemyCritters, 44);
        if (target && score >= 2.2 && safeOffense(target.x, target.y, 56) && !this.aiRecentNear(ai, 'vortex', target.x, target.y, 44, 160)) {
          if (this.applyTool(myTeam, { slot: vortexIdx, x: target.x, y: target.y })) { this.aiRecord(ai, 'vortex', target.x, target.y); fired = true; }
        }
      }

      const freezeIdx = slotOf('freeze');
      if (!fired && freezeIdx >= 0 && enemyCritters.length >= 3) {
        const { target, score } = this.aiFindBestCluster(enemyCritters, 42);
        if (target && score >= 3 && safeOffense(target.x, target.y, 52) && !this.aiRecentNear(ai, 'freeze', target.x, target.y, 44, 180)) {
          if (this.applyTool(myTeam, { slot: freezeIdx, x: target.x, y: target.y })) { this.aiRecord(ai, 'freeze', target.x, target.y); fired = true; }
        }
      }

      if (!fired && enemyCritters.length >= 1) {
        for (const trapId of ['mine', 'spring']) {
          const tIdx = slotOf(trapId);
          if (tIdx < 0) continue;
          const enemyLead = [...enemyCritters]
            .filter(e => e.state === 'walk' && safeOffense(e.x, e.y, 64))
            .sort((a, b) => Math.hypot(a.x - enemyGoal.x, a.y - enemyGoal.y) - Math.hypot(b.x - enemyGoal.x, b.y - enemyGoal.y))[0];
          if (enemyLead) {
            const tx = Math.max(14, Math.min(W - 14, enemyLead.x + enemyLead.dir * 18));
            const ty = enemyLead.y;
            if (safeOffense(tx, ty, 64) && !this.aiRecentNear(ai, trapId, tx, ty, 38, 220)) {
              if (this.applyTool(myTeam, { slot: tIdx, x: tx, y: ty })) { this.aiRecord(ai, trapId, tx, ty); fired = true; break; }
            }
          }
        }
      }

      if (fired) {
        const baseCd = this.playerCount === 4 ? 140 : 74;
        ai.aiOffenseCooldown = this.tick + Math.round((baseCd + Math.random() * 36) * clutch * this.aiPace);
      }
    }

    ai.aiCooldown = hoverWait ? 2 : (highwayOpen ? 18 : 6);
  }

  step() {
    if (this.ended) return;
    this.tick++; this.remainingTicks = Math.max(0, this.remainingTicks - 1);
    if (this.tick >= this.nextWindChangeTick) {
      this.targetWind = (Math.random() * 2 - 1) * 0.92 * (this.biome.windMult || 1.0);
      if (Math.abs(this.targetWind) < 0.14) this.targetWind = 0;
      this.nextWindChangeTick = this.tick + 460 + Math.floor(Math.random() * 280);
    }
    this.wind += (this.targetWind - this.wind) * 0.015;
    for (const t of this.teams) { t.spawnTimer--; if (t.spawnTimer <= 0 && t.spawnQueue > 0) { this.spawnCritter(t.id); t.spawnTimer = this.spawnInterval; } }
    this.stepAI();

    const gxLim = this.playerCount === 4 ? 22 : 16;
    const gyLim = this.playerCount === 4 ? 28 : 24;
    for (const c of this.critters) {
      if (c.state === 'dead' || c.state === 'exited') continue;
      const goal = this.goals[c.team];
      if (Math.abs(c.x - goal.x) < gxLim && Math.abs(c.y - (goal.y + 6)) < gyLim) {
        c.state = 'exited'; this.teams[c.team].exited++; this.teams[c.team].lastActivityTick = this.tick; this.teams[c.team].lastExitTick = this.tick; this.lastExitTick = this.tick;
        this.pendingEvents.push({ type: 'exit', team: c.team }); continue;
      }
      if (c.bombTimer > 0) {
        c.bombTimer--;
        if (c.bombTimer <= 0) {
          c.state = 'dead'; this.teams[c.team].dead++;
          if (c.nukePop) this.pendingEvents.push({ type: 'boom', x: Math.round(c.x), y: Math.round(c.y - 4), r: 12, rockBroken: false, label: '' });
          else this.detonate(c.x, c.y - 4, 24, c.team);
          continue;
        }
      }
      if (this.getMat(c.x, c.y) === HAZARD || this.getMat(c.x, c.y + 1) === HAZARD) { c.state = 'dead'; this.teams[c.team].dead++; continue; }
      if (c.turboTimer > 0) c.turboTimer--;
      if (c.frozenTimer > 0) { c.frozenTimer--; continue; }
      if (c.state === 'block') { if (!isSolid(this.getMat(c.x, c.y + 1))) { c.state = 'fall'; c.fallStartY = c.y; } continue; }
      if (c.state === 'fall') {
        if (isSolid(this.getMat(c.x, c.y + 1)) && c.vy >= 0) {
          const drop = c.y - c.fallStartY; c.vy = 0; c.vx = 0;
          if (drop > this.lethalFall && !c.hasChute) { c.state = 'dead'; this.teams[c.team].dead++; continue; }
          c.state = 'walk'; continue;
        }
        if (c.hasChute && c.vy > 0.65) { c.vy = 0.8; c.vx = this.wind * 1.1; }
        else { c.vy = Math.min(4.6, c.vy + 0.23); c.vx *= 0.96; c.vx += this.wind * 0.024; }
        const nx = Math.max(8, Math.min(W - 8, c.x + c.vx));
        if (!isSolid(this.getMat(nx, c.y - 4))) c.x = nx; else c.vx = 0;
        const steps = Math.max(1, Math.ceil(Math.abs(c.vy))), sy = c.vy / steps;
        for (let i = 0; i < steps; i++) {
          const ny = c.y + sy;
          if (sy > 0 && isSolid(this.getMat(c.x, ny + 1))) { c.y = Math.floor(ny); break; }
          if (sy < 0 && isSolid(this.getMat(c.x, ny - 9))) { c.vy = 0.35; break; }
          c.y = ny;
        }
        if (c.y > H - 4) { c.state = 'dead'; this.teams[c.team].dead++; }
        continue;
      }
      if (c.state === 'dig') {
        c.digTicks += c.turboTimer > 0 ? 2 : 1;
        if (c.digTicks % 4 === 0) {
          const tx = c.x + c.digDx * 7.2, ty = (c.y - 4) + c.digDy * 7.2;
          const { carved, hitHard } = this.carveDigCircle(tx, ty, 6.2);
          if (carved > 0) {
            c.x = Math.max(8, Math.min(W - 8, c.x + c.digDx * 1.9)); c.y = Math.max(10, Math.min(H - 12, c.y + c.digDy * 1.9));
            c.digProgress++; if (c.digProgress > 32) c.state = 'walk';
          } else if (hitHard) {
            this.pendingEvents.push({ type: 'clink', x: Math.round(c.x), y: Math.round(c.y - 12) });
            c.state = 'walk'; if (Math.abs(c.digDx) > 0.2) c.dir *= -1;
          } else {
            c.x = Math.max(8, Math.min(W - 8, c.x + c.digDx * 2)); c.y += c.digDy * 1.6;
            c.state = isSolid(this.getMat(c.x, c.y + 2)) ? 'walk' : 'fall'; c.fallStartY = c.y;
          }
        }
        continue;
      }
      if (c.state === 'drill') {
        c.digTicks += c.turboTimer > 0 ? 2 : 1;
        if (c.digTicks % 3 === 0) {
          const { carved, rockBroken } = this.carveDrillCircle(c.x, c.y + 3, 7.2);
          if (carved > 0) {
            c.y = Math.min(H - 14, c.y + 2.2);
            c.digProgress++;
            if (rockBroken > 0 && c.digProgress % 4 === 0) this.pendingEvents.push({ type: 'drill_spark', x: Math.round(c.x), y: Math.round(c.y + 2) });
            if (c.digProgress > 34) c.state = 'walk';
          } else {
            c.y += 2;
            c.state = isSolid(this.getMat(c.x, c.y + 2)) ? 'walk' : 'fall';
            c.fallStartY = c.y;
          }
        }
        continue;
      }
      if (c.state === 'build') {
        c.buildTimer += c.turboTimer > 0 ? 2 : 1;
        if (c.buildTimer % 7 === 0) {
          const bx = Math.round(c.x), by = Math.round(c.y);
          if (isSolid(this.getMat(bx + c.dir * 6, by - 7))) { c.dir *= -1; c.state = 'walk'; continue; }
          for (let ox = 0; ox < 6; ox++) {
            const px = bx + c.dir * ox;
            if (px >= 0 && px < W && by >= 0 && by < H && this.grid[by * W + px] === EMPTY) this.grid[by * W + px] = STAIRS;
            if (px >= 0 && px < W && by + 1 >= 0 && by + 1 < H && this.grid[(by + 1) * W + px] === EMPTY) this.grid[(by + 1) * W + px] = STAIRS;
          }
          this.pendingTerrainOps.push({ op: 'stairs', x: bx, y: by, dir: c.dir });
          c.x += c.dir * 2.3; c.y -= 1.25; c.buildSteps--; if (c.buildSteps <= 0) c.state = 'walk';
        }
        continue;
      }
      for (const o of this.critters) if (o.id !== c.id && o.state === 'block' && Math.abs(c.y - o.y) < 12 && Math.abs(c.x - o.x) < 8) {
        if ((c.dir > 0 && c.x < o.x) || (c.dir < 0 && c.x > o.x)) { c.dir *= -1; c.x += c.dir * 2; }
      }
      if (!isSolid(this.getMat(c.x, c.y + 1)) && !isSolid(this.getMat(c.x, c.y + 2))) { c.state = 'fall'; c.fallStartY = c.y; c.vy = 0.25; continue; }
      const nx = c.x + c.dir * (c.turboTimer > 0 ? 1.55 : 0.85);
      if (nx < 8 || nx > W - 8) { c.dir *= -1; continue; }
      if (isSolid(this.getMat(nx, c.y - 1))) {
        let climbed = false;
        for (let up = 2; up <= 6; up++) if (!isSolid(this.getMat(nx, c.y - up)) && !isSolid(this.getMat(nx, c.y - up - 5))) { c.x = nx; c.y -= up - 1; climbed = true; break; }
        if (!climbed) c.dir *= -1;
      } else {
        c.x = nx;
        if (!isSolid(this.getMat(c.x, c.y + 1)) && isSolid(this.getMat(c.x, c.y + 2))) c.y += 1;
        else if (!isSolid(this.getMat(c.x, c.y + 2)) && isSolid(this.getMat(c.x, c.y + 3))) c.y += 2;
      }
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.vy += 0.19; p.vx += this.wind * 0.068; p.x += p.vx; p.y += p.vy; p.life--;
      let hit = false;
      for (const c of this.critters) if (c.team !== p.team && c.state !== 'dead' && c.state !== 'exited' && (c.x - p.x) ** 2 + (c.y - 5 - p.y) ** 2 < 84) { hit = true; break; }
      if (hit || isSolid(this.getMat(p.x, p.y)) || this.getMat(p.x, p.y) === HAZARD || p.life <= 0 || p.x < 4 || p.x > W - 4 || p.y > H - 4) {
        this.detonate(p.x, p.y, 24, p.team, hit ? 'DIRECT HIT!' : ''); this.projectiles.splice(i, 1);
      }
    }
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      if (h.type === 'mine') {
        if (h.armed > 0) { h.armed--; continue; }
        for (const c of this.critters) if (c.team !== h.team && c.state !== 'dead' && c.state !== 'exited' && (c.x - h.x) ** 2 + (c.y - h.y) ** 2 < 169) {
          const slot = this.teams[h.team].tools.find(s => s.id === 'mine');
          if (slot && !slot.revealed) { slot.revealed = true; this.pendingEvents.push({ type: 'secret_revealed', team: h.team, toolId: 'mine' }); }
          this.detonate(h.x, h.y - 2, 20, h.team, 'MINE!'); this.hazards.splice(i, 1); break;
        }
      } else {
        if (h.bounceAnim > 0) h.bounceAnim--;
        for (const c of this.critters) if (c.state !== 'dead' && c.state !== 'exited' && c.state !== 'block' && Math.abs(c.x - h.x) < 11 && Math.abs(c.y - h.y) < 10 && c.vy >= -0.2) {
          const pd = -(c.dir || (c.team % 2 === 0 ? 1 : -1)); c.state = 'fall'; c.fallStartY = c.y; c.vx = pd * 2.8; c.vy = -4.2; c.dir = pd;
          h.bounceAnim = 12; h.charges--; if (h.charges <= 0) { this.hazards.splice(i, 1); break; }
        }
      }
    }
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i];
      if (z.type === 1) {
        for (const c of this.critters) {
          if (c.team === z.team && c.state !== 'dead' && c.state !== 'exited') {
            if ((c.x - z.x) ** 2 + (c.y - z.y) ** 2 <= z.r * z.r) c.turboTimer = Math.max(c.turboTimer || 0, 120);
          }
        }
      }
      z.life--;
      if (z.life <= 0) this.zones.splice(i, 1);
    }

    for (const t of this.teams) {
      t.alive = 0;
      const sum = t.tools.reduce((acc, s) => acc + s.count, 0);
      if (sum !== t.lastToolsSum) { t.lastToolsSum = sum; t.lastActivityTick = this.tick; }
    }
    for (const c of this.critters) if (c.state !== 'dead' && c.state !== 'exited') this.teams[c.team].alive++;
    if (this.tick % 60 === 0) this.critters = this.critters.filter(c => c.state !== 'dead' && c.state !== 'exited');

    for (const tid of this.aiTeams) {
      const t = this.teams[tid];
      if (t && !t.nuked && !t.forfeited && t.spawnQueue === 0 && t.alive > 0 && (this.tick - t.lastActivityTick) >= 240) {
        this.nukeTeam(tid);
      }
    }

    const allSpawned = this.teams.every(t => t.spawnQueue === 0);
    if (allSpawned && !this.suddenDeathTriggered && this.remainingTicks > 300 && (this.tick - this.lastExitTick) >= 300) {
      this.suddenDeathTriggered = true;
      this.remainingTicks = 300;
      this.pendingEvents.push({ type: 'sudden_death' });
    }

    const allDone = this.teams.every(t => t.spawnQueue === 0 && t.alive === 0);
    if (this.remainingTicks <= 0 || allDone) {
      this.ended = true;
      this.endReason = this.remainingTicks <= 0 ? (this.suddenDeathTriggered ? 'Sudden Death expired!' : 'Time expired!') : 'All burrows resolved!';
      this.winner = this.computeWinner();
    }
  }

  getMatchStart() {
    return {
      type: 'match_start', teamId: 0, mapId: this.mapId, mapName: this.map.name,
      roomCode: this.playerCount === 4 ? '4P CHAOS' : 'SOLO',
      playerCount: this.playerCount, crittersPerTeam: this.crittersPerTeam,
      teamNames: this.teams.map(t => t.name),
      spawns: this.spawns, goals: this.goals, wind: Number(this.wind.toFixed(3)),
      myTools: this.teams[0].tools.map(t => ({ id: t.id, count: t.count, secret: t.secret }))
    };
  }

  getSnapshot() {
    const terrainOps = this.pendingTerrainOps, events = this.pendingEvents;
    this.pendingTerrainOps = []; this.pendingEvents = [];
    return {
      type: 'state', tick: this.tick, remainingTicks: this.remainingTicks, wind: Number(this.wind.toFixed(3)),
      teams: this.teams.map(t => ({ exited: t.exited, alive: t.alive, queue: t.spawnQueue, forfeited: t.forfeited })),
      myTools: this.teams[0].tools.map(t => ({ id: t.id, count: t.count, secret: t.secret })),
      critters: this.critters.filter(c => c.state !== 'dead' && c.state !== 'exited').map(c => [
        c.id, c.team, Math.round(c.x * 10) / 10, Math.round(c.y * 10) / 10,
        c.dir, STATE_CODES[c.state] ?? 0, c.hasChute ? 1 : 0, c.bombTimer, c.frozenTimer, c.turboTimer || 0
      ]),
      projectiles: this.projectiles.map(p => [p.team, Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10]),
      hazards: this.hazards.filter(h => h.type !== 'mine' || h.team === 0).map(h => [h.type === 'mine' ? 0 : 1, h.team, h.x, h.y, h.bounceAnim || 0]),
      zones: this.zones.map(z => [Math.round(z.x), Math.round(z.y), z.r, z.life, z.type || 0]),
      terrainOps, events
    };
  }

  getMatchEnd() {
    return {
      type: 'match_end', winner: this.winner, reason: this.endReason,
      playerCount: this.playerCount,
      teamNames: this.teams.map(t => t.name),
      scores: this.teams.map(t => t.exited),
      allSecrets: this.teams.map(t => t.tools.slice(3).map(x => x.id))
    };
  }
}
