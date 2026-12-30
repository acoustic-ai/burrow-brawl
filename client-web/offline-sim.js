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
      if (m === DIRT) dirt++;
      else if (m === ROCK) { rock++; break; }
      else if (m === STEEL) { steel++; break; }
      else if (m === HAZARD) { hazard++; break; }
      else if (dirt >= 2) { brokeOut = true; break; }
    }
    return { dirt, rock, steel, hazard, brokeOut, endX, endY };
  }

  // Deep Ghost Rollout (up to 1500 steps) on the real terrain grid!
  // Accurately detects if a route ALREADY reaches the goal, where it falls into hazard/splats, or where it stalls.
  aiSimulateGhost(sx, sy, sdir, goal, maxSteps = 1400) {
    let x = sx, y = sy, dir = sdir, state = 'walk', vx = 0, vy = 0, fallStartY = sy;
    let bestDist = Math.hypot(x - goal.x, y - goal.y);
    let lastEdge = null, firstWall = null, turns = 0;
    const blockers = this.critters.filter(c => c.state === 'block');

    for (let step = 0; step < maxSteps; step++) {
      const d = Math.hypot(x - goal.x, y - goal.y);
      if (d < bestDist) bestDist = d;
      if (Math.abs(x - goal.x) < 16 && Math.abs(y - (goal.y + 6)) < 24) {
        return { outcome: 'goal', bestDist: 0, x, y, dir, lastEdge, firstWall, steps: step };
      }
      if (this.getMat(x, y) === HAZARD || this.getMat(x, y + 1) === HAZARD) {
        return { outcome: 'hazard', bestDist, x, y, dir, lastEdge, firstWall, steps: step };
      }
      if (state === 'fall') {
        if (isSolid(this.getMat(x, y + 1)) && vy >= 0) {
          if (y - fallStartY > this.lethalFall) return { outcome: 'splat', bestDist, x, y, dir, lastEdge, firstWall, steps: step };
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
        if (y > H - 4) return { outcome: 'hazard', bestDist, x, y, dir, lastEdge, firstWall, steps: step };
        continue;
      }
      for (const b of blockers) {
        if (Math.abs(y - b.y) < 12 && Math.abs(x - b.x) < 8) {
          if ((dir > 0 && x < b.x) || (dir < 0 && x > b.x)) { dir *= -1; x += dir * 2; turns++; }
        }
      }
      if (!isSolid(this.getMat(x, y + 1)) && !isSolid(this.getMat(x, y + 2))) {
        lastEdge = { x: x - dir * 5, y, dir };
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
          if (!firstWall) {
            const wm = this.getMat(nx + dir * 2, y - 5);
            const wm2 = this.getMat(nx + dir * 5, y - 5);
            firstWall = { x, y, dir, mat: (wm === ROCK || wm2 === ROCK) ? ROCK : wm };
          }
          dir *= -1; turns++;
        }
      } else {
        x = nx;
        if (!isSolid(this.getMat(x, y + 1)) && isSolid(this.getMat(x, y + 2))) y += 1;
        else if (!isSolid(this.getMat(x, y + 2)) && isSolid(this.getMat(x, y + 3))) y += 2;
      }
    }
    return { outcome: turns >= 2 ? 'trapped' : 'timeout', bestDist, x, y, dir, lastEdge, firstWall, steps: maxSteps };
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
    if (myCritters.length === 0) { ai.aiCooldown = 14; return; }

    const byGoal = [...myCritters].sort((a, b) => Math.hypot(a.x - goal.x, a.y - goal.y) - Math.hypot(b.x - goal.x, b.y - goal.y));
    const slotOf = (id) => ai.tools.findIndex(t => t.id === id && t.count > 0);
    const clutch = (this.remainingTicks < 1350 || ai.exited < this.teams[enemyTeam].exited) ? 0.8 : 1.0;

    // 1. INSTANT EMERGENCY: Parachute rescue if any critter is falling to splat/hazard
    const chuteIdx = slotOf('parachute');
    if (chuteIdx >= 0) {
      for (const c of byGoal) {
        if (c.state === 'fall' && !c.hasChute) {
          const drop = this.aiDropDepth(c.x, c.y, 140);
          const fallen = c.y - (c.fallStartY ?? c.y);
          if (drop.hit === HAZARD || (fallen + drop.dist) > this.lethalFall - 6) {
            if (this.applyTool(myTeam, { slot: chuteIdx, critterId: c.id })) {
              ai.aiCooldown = 14; return;
            }
          }
        }
      }
    }

    const walkers = byGoal.filter(c => c.state === 'walk' && c.bombTimer === 0);
    const activeWorkers = myCritters.filter(c => c.state === 'dig' || c.state === 'build').length;
    const spawn = this.spawns[myTeam];
    const spawnRoll = this.aiSimulateGhost(spawn.x, spawn.y + 6, spawn.dir, goal, 1800);
    const highwayOpen = spawnRoll.outcome === 'goal';

    // 2. GRANDMASTER LOOKAHEAD PLANNER: fix the exact failure point of the army's highway!
    if (!highwayOpen && walkers.length > 0 && activeWorkers === 0) {
      const digIdx = slotOf('dig');
      const stairIdx = slotOf('stairs');
      const bombIdx = slotOf('bomb');
      const blockIdx = slotOf('blocker');
      const drillIdx = slotOf('drill');
      const bridgeIdx = slotOf('bridge');
      const scoreRoll = (r) => (r.outcome === 'goal' ? -700 + r.steps * 0.06 : r.bestDist + (r.outcome === 'hazard' || r.outcome === 'splat' ? 320 : 0));

      // 2A-0. IF ARMY BOUNCED OFF A ROCK/DIRT BARRIER ON ITS WAY TO GOAL (`spawnRoll.firstWall`), BREAK THROUGH IT!
      if (spawnRoll.firstWall) {
        const fw = spawnRoll.firstWall;
        const headingToGoal = (goal.x - fw.x) * fw.dir > -20;
        const atWall = walkers.find(c => c.dir === fw.dir && Math.abs(c.y - fw.y) <= 12 && Math.abs(c.x - fw.x) <= 18);
        if (headingToGoal) {
          const hasWallWorker = Boolean(atWall);
          if (fw.mat === ROCK && stairIdx >= 0 && !this.aiRecentNear(ai, 'stairs', fw.x, fw.y, 28, 220)) {
            // Check if stairs from ~12px before the boulder can climb cleanly over it!
            const approach = walkers.find(c => { const dW = (fw.x - c.x) * fw.dir; return c.dir === fw.dir && Math.abs(c.y - fw.y) <= 10 && dW >= 6 && dW <= 20; });
            if (approach) {
              let sx = approach.x, sy = approach.y, steps = 0;
              for (let st = 0; st < 28; st++) {
                if (isSolid(this.getMat(sx + approach.dir * 6, sy - 7))) break;
                sx += approach.dir * 2.3; sy -= 1.25; steps = st + 1;
                if (st > 5 && isSolid(this.getMat(sx + approach.dir * 4, sy + 2))) break;
              }
              if (steps >= 7) {
                if (this.applyTool(myTeam, { slot: stairIdx, critterId: approach.id })) {
                  this.aiRecord(ai, 'stairs', approach.x, approach.y);
                  ai.aiCooldown = 40; return;
                }
              }
            }
          }
          if (fw.mat === ROCK && bombIdx >= 0 && !this.aiRecentNear(ai, 'bomb', fw.x, fw.y, 40, 240)) {
            // Time the 90-tick (~75px walk) fuse so the bomber explodes RIGHT against the rock wall!
            const bomber = walkers.find(c => { const dW = (fw.x - c.x) * fw.dir; return c.dir === fw.dir && Math.abs(c.y - fw.y) <= 14 && dW >= 46 && dW <= 76; });
            if (bomber && bomber.y < H - 56) {
              if (this.applyTool(myTeam, { slot: bombIdx, critterId: bomber.id })) {
                this.aiRecord(ai, 'bomb', fw.x, fw.y);
                ai.aiCooldown = 48; return;
              }
            }
          }
          if (hasWallWorker && fw.mat === DIRT && digIdx >= 0 && !this.aiRecentNear(ai, 'dig', atWall.x, atWall.y, 26, 200)) {
            const ang = Math.atan2(Math.max(-24, Math.min(24, goal.y - atWall.y)), fw.dir * 48);
            const ray = this.aiScanRay(atWall.x, atWall.y - 4, Math.cos(ang), Math.sin(ang), 60, 3);
            if (ray.dirt >= 2 && ray.rock === 0 && ray.steel === 0 && ray.hazard === 0 && ray.endY < H - 36) {
              if (this.applyTool(myTeam, { slot: digIdx, critterId: atWall.id, angle: ang })) {
                this.aiRecord(ai, 'dig', atWall.x, atWall.y);
                ai.aiCooldown = 40; return;
              }
            }
          }
        }
      }

      // 2A. IF ARMY DIES AT A SPECIFIC CLIFF EDGE (`spawnRoll.lastEdge`), FIX THAT EXACT EDGE!
      if ((spawnRoll.outcome === 'hazard' || spawnRoll.outcome === 'splat') && spawnRoll.lastEdge) {
        const edges = [spawnRoll.lastEdge];
        const leadRoll = this.aiSimulateGhost(walkers[0].x, walkers[0].y, walkers[0].dir, goal, 1200);
        if ((leadRoll.outcome === 'hazard' || leadRoll.outcome === 'splat') && leadRoll.lastEdge) edges.push(leadRoll.lastEdge);
        let atEdge = null, le = spawnRoll.lastEdge;
        for (const e of edges) {
          const hit = walkers.find(c => { const dLip = (e.x - c.x) * e.dir; return c.dir === e.dir && Math.abs(c.y - e.y) <= 12 && dLip >= -6 && dLip <= 6; });
          if (hit) { atEdge = hit; le = e; break; }
        }
        if (atEdge) {
          // Instant mortar-proof Steel Bridge across fatal chasm!
          if (bridgeIdx >= 0 && !this.aiRecentNear(ai, 'bridge', atEdge.x + atEdge.dir * 22, atEdge.y + 1, 36, 240)) {
            const bx = atEdge.x + atEdge.dir * 22, by = atEdge.y + 1;
            if (this.applyTool(myTeam, { slot: bridgeIdx, x: bx, y: by })) {
              this.aiRecord(ai, 'bridge', bx, by);
              ai.aiCooldown = 34; return;
            }
          }
          // Prefer STAIRS right at the fatal lip if building a bridge improves the rollout or moves closer to goal!
          if (stairIdx >= 0 && !this.aiRecentNear(ai, 'stairs', atEdge.x, atEdge.y, 18, 160)) {
            let sx = atEdge.x, sy = atEdge.y, steps = 0;
            for (let st = 0; st < 30; st++) {
              if (isSolid(this.getMat(sx + atEdge.dir * 6, sy - 7))) break;
              sx += atEdge.dir * 2.3; sy -= 1.25; steps = st + 1;
              if (sx < 10 || sx > W - 10 || sy < 16) break;
              if (st > 4 && isSolid(this.getMat(sx + atEdge.dir * 4, sy + 2))) break;
            }
            if (steps >= 5) {
              const simAfter = this.aiSimulateGhost(sx, sy, atEdge.dir, goal, 1400);
              const curScore = scoreRoll(spawnRoll), newScore = scoreRoll(simAfter);
              // Accept if it reaches goal, survives, or pushes across the gap closer to goal!
              if (simAfter.outcome === 'goal' || newScore < curScore - 18 || Math.hypot(sx - goal.x, sy - goal.y) < Math.hypot(atEdge.x - goal.x, atEdge.y - goal.y) - 18) {
                if (this.applyTool(myTeam, { slot: stairIdx, critterId: atEdge.id })) {
                  this.aiRecord(ai, 'stairs', atEdge.x, atEdge.y);
                  ai.aiCooldown = 36; return;
                }
              }
            }
          }
          // Otherwise, if turning around with a BLOCKER saves the stream & leads closer to goal, place a Blocker!
          if (blockIdx >= 0 && myCritters.length >= 3 && !this.aiRecentNear(ai, 'blocker', atEdge.x, atEdge.y, 32, 260)) {
            const revRoll = this.aiSimulateGhost(atEdge.x - atEdge.dir * 6, atEdge.y, -atEdge.dir, goal, 1400);
            if (scoreRoll(revRoll) < scoreRoll(spawnRoll) - 40) {
              if (this.applyTool(myTeam, { slot: blockIdx, critterId: atEdge.id })) {
                this.aiRecord(ai, 'blocker', atEdge.x, atEdge.y);
                ai.aiCooldown = 36; return;
              }
            }
          }
        }
        // Also check if a critter slightly behind the fatal edge can DIG down onto a safe lower island!
        if (digIdx >= 0) {
          const nearBack = walkers.find(c => Math.hypot(c.x - le.x, c.y - le.y) < 42 && !this.aiRecentNear(ai, 'dig', c.x, c.y, 26, 220));
          if (nearBack) {
            for (const ang of [Math.PI * 0.5, nearBack.dir > 0 ? 0.55 : Math.PI - 0.55, Math.atan2(goal.y - nearBack.y, goal.x - nearBack.x)]) {
              const dx = Math.cos(ang), dy = Math.sin(ang);
              const ray = this.aiScanRay(nearBack.x, nearBack.y - 2, dx, dy, 58, 3);
              if (ray.dirt < 2 || ray.rock > 0 || ray.steel > 0 || ray.hazard > 0 || !ray.brokeOut || ray.endY > H - 36) continue;
              const simAfter = this.aiSimulateGhost(ray.endX, ray.endY, Math.abs(dx) > 0.2 ? (dx >= 0 ? 1 : -1) : nearBack.dir, goal, 1400);
              if (simAfter.outcome !== 'hazard' && simAfter.outcome !== 'splat' && scoreRoll(simAfter) < scoreRoll(spawnRoll) - 60) {
                if (this.applyTool(myTeam, { slot: digIdx, critterId: nearBack.id, angle: ang })) {
                  this.aiRecord(ai, 'dig', nearBack.x, nearBack.y);
                  ai.aiCooldown = 36; return;
                }
              }
            }
          }
        }
      }

      // 2B. IF ARMY IS TRAPPED OR STALLED (Ant-Farm, Volcano, Caves, Uphill), CARVE / CLIMB / BLAST TOWARD GOAL!
      if (spawnRoll.outcome === 'trapped' || spawnRoll.outcome === 'timeout') {
        let bestMove = null;
        const baseScore = scoreRoll(spawnRoll);
        for (const c of walkers.slice(0, 6)) {
          // Try full-direction DIGGING toward goal (horizontal, up-diag, down-diag, straight down, direct-to-goal)
          if (digIdx >= 0 && !this.aiRecentNear(ai, 'dig', c.x, c.y, 26, 200)) {
            const direct = Math.atan2(goal.y - c.y, goal.x - c.x);
            const fwd = c.dir > 0 ? 0 : Math.PI;
            const angles = [direct, fwd, c.dir > 0 ? -0.32 : Math.PI + 0.32, c.dir > 0 ? 0.32 : Math.PI - 0.32, Math.PI * 0.5];
            for (const ang of angles) {
              const dx = Math.cos(ang), dy = Math.sin(ang);
              const ray = this.aiScanRay(c.x, c.y - 4, dx, dy, 64, 3);
              if (ray.dirt < 2 || ray.rock > 0 || ray.steel > 0 || ray.hazard > 0 || ray.endY > H - 36) continue;
              let gain = -999;
              if (ray.brokeOut) {
                const simAfter = this.aiSimulateGhost(ray.endX, ray.endY, Math.abs(dx) > 0.2 ? (dx >= 0 ? 1 : -1) : c.dir, goal, 1400);
                if (simAfter.outcome !== 'hazard') gain = baseScore - scoreRoll(simAfter);
              } else if (ray.dirt >= 5) {
                const nd = Math.hypot(ray.endX - goal.x, ray.endY - goal.y);
                const cd = Math.hypot(c.x - goal.x, c.y - goal.y);
                if (nd < cd - 18) gain = (cd - nd) * 1.3;
              }
              if (gain > 20 && (!bestMove || gain > bestMove.gain)) {
                bestMove = { gain, tool: 'dig', x: c.x, y: c.y, cmd: { slot: digIdx, critterId: c.id, angle: ang } };
              }
            }
          }
          // Try STAIRS to climb out of a bowl or up toward a higher goal (Volcano Caldera, Half-Pipe, etc.)
          if (stairIdx >= 0 && !this.aiRecentNear(ai, 'stairs', c.x, c.y, 26, 200)) {
            if (goal.y < c.y - 16 || ((goal.x - c.x) * c.dir > 10 && isSolid(this.getMat(c.x + c.dir * 26, c.y - 18)))) {
              let sx = c.x, sy = c.y, steps = 0;
              for (let st = 0; st < 30; st++) {
                if (isSolid(this.getMat(sx + c.dir * 6, sy - 7))) break;
                sx += c.dir * 2.3; sy -= 1.25; steps = st + 1;
                if (sx < 10 || sx > W - 10 || sy < 16) break;
                if (st > 4 && isSolid(this.getMat(sx + c.dir * 4, sy + 2))) break;
              }
              if (steps >= 7) {
                const simAfter = this.aiSimulateGhost(sx, sy, c.dir, goal, 1400);
                const gain = baseScore - scoreRoll(simAfter);
                if (gain > 22 && (!bestMove || gain > bestMove.gain)) {
                  bestMove = { gain, tool: 'stairs', x: c.x, y: c.y, cmd: { slot: stairIdx, critterId: c.id } };
                }
              }
            }
          }
          // Try MEGA DRILL straight through Dirt OR Granite ROCK when goal is below!
          if (drillIdx >= 0 && goal.y > c.y + 22 && !this.aiRecentNear(ai, 'drill', c.x, c.y, 28, 220)) {
            const matBelow = this.getMat(c.x, c.y + 8);
            if ((matBelow === DIRT || matBelow === ROCK) && c.y < H - 70) {
              const gain = 115;
              if (!bestMove || gain > bestMove.gain) {
                bestMove = { gain, tool: 'drill', x: c.x, y: c.y, cmd: { slot: drillIdx, critterId: c.id } };
              }
            }
          }
          // Try BOMB if granite ROCK blocks the direct path to goal!
          if (bombIdx >= 0 && !this.aiRecentNear(ai, 'bomb', c.x, c.y, 38, 220)) {
            const direct = Math.atan2(goal.y - c.y, goal.x - c.x);
            const rRay = this.aiScanRay(c.x, c.y - 4, Math.cos(direct), Math.sin(direct), 28, 3);
            const rockNear = rRay.rock > 0 || this.getMat(c.x + c.dir * 12, c.y - 5) === ROCK;
            if (rockNear && c.y < H - 52) {
              const gain = 110;
              if (!bestMove || gain > bestMove.gain) {
                bestMove = { gain, tool: 'bomb', x: c.x, y: c.y, cmd: { slot: bombIdx, critterId: c.id } };
              }
            }
          }
        }
        if (bestMove) {
          if (this.applyTool(myTeam, bestMove.cmd)) {
            this.aiRecord(ai, bestMove.tool, bestMove.x, bestMove.y);
            ai.aiCooldown = 36; return;
          }
        }
      }
    }

    // 3. INDEPENDENT OFFENSE TIMER (Mortar, Freeze, Mine, Spring, Kamikaze Bomb — never delays bridge timing!)
    if (this.tick >= (ai.aiOffenseCooldown || 100) && enemyCritters.length >= 2) {
      let fired = false;

      const bombIdx = slotOf('bomb');
      if (!fired && bombIdx >= 0) {
        for (const c of myCritters) {
          if (c.bombTimer > 0 || this.aiRecentNear(ai, 'bomb', c.x, c.y, 32, 180)) continue;
          let nearEnemies = 0, nearAllies = 0;
          for (const e of enemyCritters) if (Math.hypot(e.x - c.x, e.y - c.y) < 26) nearEnemies++;
          for (const a of myCritters) if (a.id !== c.id && Math.hypot(a.x - c.x, a.y - c.y) < 28) nearAllies++;
          if (nearEnemies >= 3 && nearAllies <= 1) {
            if (this.applyTool(myTeam, { slot: bombIdx, critterId: c.id })) { this.aiRecord(ai, 'bomb', c.x, c.y); fired = true; break; }
          }
        }
      }

      const mortarIdx = slotOf('mortar');
      if (!fired && mortarIdx >= 0) {
        const { target, score } = this.aiFindBestCluster(enemyCritters, 34);
        const alliesAtTarget = target ? myCritters.filter(a => Math.hypot(a.x - target.x, a.y - target.y) < 54).length : 0;
        if (target && score >= (highwayOpen ? 1.5 : 2.5) && alliesAtTarget === 0) {
          const shooter = byGoal[0];
          for (const tF of [36, 50, 64]) {
            const predX = target.x + (target.state === 'walk' ? target.dir * 0.65 * tF : 0);
            const predY = target.y - 4;
            const dx = predX - shooter.x, dy = predY - (shooter.y - 6);
            const jitter = this.aiPace > 1 ? 0.5 : 0.22;
            const vx = (dx - 0.5 * this.wind * 0.068 * tF * tF) / tF + (Math.random() - 0.5) * jitter;
            const vy = (dy - 0.5 * 0.19 * tF * tF) / tF + (Math.random() - 0.5) * jitter;
            if (Math.abs(vx) <= 10.0 && vy >= -10.2 && vy <= 1.5) {
              if (this.applyTool(myTeam, { slot: mortarIdx, critterId: shooter.id, vx, vy })) { fired = true; break; }
            }
          }
        }
      }

      const vortexIdx = slotOf('vortex');
      if (!fired && vortexIdx >= 0 && enemyCritters.length >= 2) {
        const { target, score } = this.aiFindBestCluster(enemyCritters, 44);
        if (target && score >= 2.2 && !this.aiRecentNear(ai, 'vortex', target.x, target.y, 44, 160)) {
          if (this.applyTool(myTeam, { slot: vortexIdx, x: target.x, y: target.y })) { this.aiRecord(ai, 'vortex', target.x, target.y); fired = true; }
        }
      }

      const turboIdx = slotOf('turbo');
      if (!fired && turboIdx >= 0 && myCritters.length >= 4) {
        const { target, score } = this.aiFindBestCluster(myCritters, 44);
        if (target && score >= 3 && !target.turboTimer && !this.aiRecentNear(ai, 'turbo', target.x, target.y, 50, 220)) {
          if (this.applyTool(myTeam, { slot: turboIdx, x: target.x, y: target.y })) { this.aiRecord(ai, 'turbo', target.x, target.y); fired = true; }
        }
      }

      const freezeIdx = slotOf('freeze');
      if (!fired && freezeIdx >= 0 && enemyCritters.length >= 3) {
        const { target, score } = this.aiFindBestCluster(enemyCritters, 42);
        if (target && score >= 3 && !this.aiRecentNear(ai, 'freeze', target.x, target.y, 44, 180)) {
          if (this.applyTool(myTeam, { slot: freezeIdx, x: target.x, y: target.y })) { this.aiRecord(ai, 'freeze', target.x, target.y); fired = true; }
        }
      }

      if (!fired) {
        for (const trapId of ['mine', 'spring']) {
          const tIdx = slotOf(trapId);
          if (tIdx < 0) continue;
          const enemyLead = [...enemyCritters]
            .filter(e => e.state === 'walk')
            .sort((a, b) => Math.hypot(a.x - enemyGoal.x, a.y - enemyGoal.y) - Math.hypot(b.x - enemyGoal.x, b.y - enemyGoal.y))[0];
          if (enemyLead) {
            const tx = Math.max(14, Math.min(W - 14, enemyLead.x + enemyLead.dir * 18));
            const ty = enemyLead.y;
            if (!this.aiRecentNear(ai, trapId, tx, ty, 38, 220)) {
              if (this.applyTool(myTeam, { slot: tIdx, x: tx, y: ty })) { this.aiRecord(ai, trapId, tx, ty); fired = true; break; }
            }
          }
        }
      }

      if (fired) {
        const baseCd = this.playerCount === 4 ? 140 : 78;
        ai.aiOffenseCooldown = this.tick + Math.round((baseCd + Math.random() * 40) * clutch * this.aiPace);
      }
    }

    ai.aiCooldown = highwayOpen ? 24 : 4;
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
