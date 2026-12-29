// Canonical Authoritative Simulation Core for Burrow Brawl (Portrait 360 x 640)
// Shared by Node.js authoritative server and verifiable offline.

import { MAPS, BIOMES, buildMapGrid } from './maps.mjs';
export { MAPS, BIOMES };

export const W = 360;
export const H = 640;
export const TOTAL_CRITTERS = 100;
export const MATCH_SECONDS = 180;
export const TICK_HZ = 30;
export const SPAWN_INTERVAL_TICKS = 32;
export const LETHAL_FALL = 112;

export const EMPTY = 0;
export const DIRT = 1;
export const ROCK = 2;   // Hard underground granite — blocks diggers, requires explosives!
export const STEEL = 3;  // Indestructible borders & gate decks
export const STAIRS = 4; // Player-built ramps
export const HAZARD = 5; // Biome hazard (lava / acid / icewater / quicksand / plasma)

export const STATE_CODES = { walk: 0, fall: 1, dig: 2, build: 3, block: 4 };
export const SECRET_POOL = ['mine', 'freeze', 'spring', 'blocker', 'parachute'];

function hash2(x, y) {
  let n = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

export function isSolid(m) {
  return m === DIRT || m === ROCK || m === STEEL || m === STAIRS;
}

function dealSecrets() {
  const pool = ['mortar', ...SECRET_POOL];
  const first = Math.random() < 0.72 ? 'mortar' : pool[Math.floor(Math.random() * pool.length)];
  const rest = pool.filter(t => t !== first);
  const second = rest[Math.floor(Math.random() * rest.length)];
  return [first, second];
}

export class BurrowSim {
  constructor(mapId = 0, options = {}) {
    this.mapId = ((mapId | 0) % MAPS.length + MAPS.length) % MAPS.length;
    this.map = MAPS[this.mapId];
    this.biome = BIOMES[this.map.biome] || BIOMES.meadow;
    this.aiTeam = options.aiTeam ?? -1;
    // aiPace > 1 slows the bot down with human-like reaction jitter (Quick Match fallback opponent).
    this.aiPace = Math.max(0.5, Number(options.aiPace) || 1);
    this.grid = new Uint8Array(W * H);
    buildMapGrid(this.grid, this.map, W, H, { EMPTY, DIRT, ROCK, STEEL, HAZARD });

    this.tick = 0;
    this.remainingTicks = MATCH_SECONDS * TICK_HZ;
    this.ended = false;
    this.winner = -1;
    this.endReason = '';
    this.nextCritterId = 1;

    this.wind = (Math.random() > 0.5 ? 1 : -1) * (0.32 + Math.random() * 0.42) * this.biome.windMult;
    this.targetWind = this.wind;
    this.nextWindChangeTick = 420 + Math.floor(Math.random() * 240);

    this.critters = [];
    this.projectiles = [];
    this.hazards = [];
    this.zones = [];

    // Pending deltas flushed each snapshot cycle
    this.pendingTerrainOps = [];
    this.pendingEvents = [];

    this.teams = [0, 1].map((id) => {
      const [s1, s2] = dealSecrets();
      return {
        id,
        spawnQueue: TOTAL_CRITTERS,
        exited: 0,
        dead: 0,
        alive: 0,
        spawnTimer: 12,
        aiCooldown: 42,
        aiActions: [],
        tools: [
          { id: 'dig', count: 5, secret: false, revealed: true },
          { id: 'stairs', count: 5, secret: false, revealed: true },
          { id: 'bomb', count: 5, secret: false, revealed: true },
          { id: s1, count: 5, secret: true, revealed: false },
          { id: s2, count: 5, secret: true, revealed: false }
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
        const dx = x - cx, dy = y - cy;
        const wob = (hash2(x >> 1, y >> 1) - 0.5) * 3.2;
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
    const ix = Math.max(8, Math.min(W - 8, x | 0));
    const iy = Math.max(8, Math.min(H - 12, y | 0));
    if (isSolid(this.getMat(ix, iy))) {
      for (let up = 0; up < 22; up++) {
        if (!isSolid(this.getMat(ix, iy - up))) return { x: ix, y: iy - up + 1 };
      }
      return null;
    }
    for (let dn = 0; dn < maxDrop; dn++) {
      if (isSolid(this.getMat(ix, iy + dn))) return { x: ix, y: iy + dn };
    }
    return null;
  }

  findCritterById(id, teamId) {
    return this.critters.find(c => c.id === id && c.team === teamId && c.state !== 'dead' && c.state !== 'exited') || null;
  }

  findFrontmostCritter(teamId) {
    const goal = this.map.goals[teamId];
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
      if (d2 < kr2) {
        c.state = 'dead';
        this.teams[c.team].dead++;
      } else if (d2 < (kr + 18) * (kr + 18)) {
        const d = Math.sqrt(d2) || 1;
        c.vx += (dx / d) * 2.2;
        c.vy -= 2.6;
        if (c.state === 'walk' || c.state === 'dig') { c.state = 'fall'; c.fallStartY = c.y; }
      }
    }
  }

  // Authoritative Tool Validation & Execution
  applyTool(teamId, cmd) {
    if (this.ended) return false;
    const team = this.teams[teamId];
    const slotIdx = cmd.slot | 0;
    if (!team || slotIdx < 0 || slotIdx > 4) return false;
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
      const c = this.findCritterById(cmd.critterId, teamId);
      if (!c) return false;
      const ang = Number.isFinite(cmd.angle) ? cmd.angle : (c.dir > 0 ? 0 : Math.PI);
      c.state = 'dig';
      c.digDx = Math.cos(ang);
      c.digDy = Math.sin(ang);
      c.digProgress = 0;
      c.digTicks = 0;
      if (Math.abs(c.digDx) > 0.25) c.dir = c.digDx >= 0 ? 1 : -1;
      slot.count--;
      return true;
    }

    if (tid === 'stairs') {
      const c = this.findCritterById(cmd.critterId, teamId);
      if (!c) return false;
      c.state = 'build';
      c.buildSteps = 30;
      c.buildTimer = 0;
      slot.count--;
      return true;
    }

    if (tid === 'bomb') {
      const c = this.findCritterById(cmd.critterId, teamId);
      if (!c || c.bombTimer > 0) return false;
      c.bombTimer = 90;
      slot.count--;
      return true;
    }

    if (tid === 'blocker') {
      const c = this.findCritterById(cmd.critterId, teamId);
      if (!c) return false;
      c.state = 'block';
      slot.count--;
      reveal();
      return true;
    }

    if (tid === 'parachute') {
      const c = this.findCritterById(cmd.critterId, teamId);
      if (!c || c.hasChute) return false;
      c.hasChute = true;
      slot.count--;
      reveal();
      return true;
    }

    if (tid === 'mortar') {
      const shooter = this.findCritterById(cmd.critterId, teamId) || this.findFrontmostCritter(teamId);
      const sx = shooter ? shooter.x : this.map.spawns[teamId].x;
      const sy = shooter ? shooter.y : this.map.spawns[teamId].y;
      const vx = Math.max(-10.5, Math.min(10.5, Number(cmd.vx) || 0));
      const vy = Math.max(-10.5, Math.min(10.5, Number(cmd.vy) || -5));
      this.projectiles.push({ team: teamId, x: sx, y: sy - 6, vx, vy, life: 240 });
      slot.count--;
      reveal();
      this.pendingEvents.push({ type: 'launch', team: teamId, x: Math.round(sx), y: Math.round(sy - 6) });
      return true;
    }

    if (tid === 'mine') {
      const pos = this.snapToSurface(Number(cmd.x), Number(cmd.y));
      if (!pos) return false;
      this.hazards.push({ type: 'mine', team: teamId, x: pos.x, y: pos.y, armed: 24 });
      slot.count--;
      // NOTE: Mine does NOT reveal secret until triggered or optionally hidden!
      return true;
    }

    if (tid === 'spring') {
      const pos = this.snapToSurface(Number(cmd.x), Number(cmd.y));
      if (!pos) return false;
      this.hazards.push({ type: 'spring', team: teamId, x: pos.x, y: pos.y, bounceAnim: 0, charges: 8 });
      slot.count--;
      reveal();
      return true;
    }

    if (tid === 'freeze') {
      const fx = Math.max(8, Math.min(W - 8, Number(cmd.x) || W / 2));
      const fy = Math.max(8, Math.min(H - 8, Number(cmd.y) || H / 2));
      this.zones.push({ x: fx, y: fy, r: 42, life: 165 });
      slot.count--;
      reveal();
      this.pendingEvents.push({ type: 'freeze', x: Math.round(fx), y: Math.round(fy) });
      for (const c of this.critters) {
        if (c.team !== teamId && c.state !== 'dead' && c.state !== 'exited') {
          const dx = c.x - fx, dy = (c.y - 4) - fy;
          if (dx * dx + dy * dy <= 42 * 42) c.frozenTimer = 165;
        }
      }
      return true;
    }

    return false;
  }

  spawnCritter(teamId) {
    const t = this.teams[teamId];
    if (t.spawnQueue <= 0) return;
    const sp = this.map.spawns[teamId];
    t.spawnQueue--;
    this.critters.push({
      id: this.nextCritterId++,
      team: teamId,
      x: sp.x + (Math.random() - 0.5) * 4,
      y: sp.y,
      vx: 0, vy: 0,
      dir: sp.dir,
      state: 'fall',
      fallStartY: sp.y,
      hasChute: false,
      bombTimer: 0,
      frozenTimer: 0,
      digDx: sp.dir, digDy: 0, digProgress: 0, digTicks: 0,
      buildSteps: 0, buildTimer: 0
    });
  }

  stepAI() {
    if (this.aiTeam < 0) return;
    const ai = this.teams[this.aiTeam];
    ai.aiCooldown--;
    if (ai.aiCooldown > 0) return;
    this.decideAI(ai);
    if (this.aiPace !== 1 && ai.aiCooldown > 0) {
      ai.aiCooldown = Math.round(ai.aiCooldown * this.aiPace * (0.75 + Math.random() * 0.6));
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
    let x = sx, y = sy, dir = sdir, state = 'walk', vy = 0, fallStartY = sy;
    let bestDist = Math.hypot(x - goal.x, y - goal.y);
    let lastEdge = null, turns = 0;
    const blockers = this.critters.filter(c => c.state === 'block');

    for (let step = 0; step < maxSteps; step++) {
      const d = Math.hypot(x - goal.x, y - goal.y);
      if (d < bestDist) bestDist = d;
      if (Math.abs(x - goal.x) < 16 && Math.abs(y - (goal.y + 6)) < 24) {
        return { outcome: 'goal', bestDist: 0, x, y, dir, lastEdge, steps: step };
      }
      if (this.getMat(x, y) === HAZARD || this.getMat(x, y + 1) === HAZARD) {
        return { outcome: 'hazard', bestDist, x, y, dir, lastEdge, steps: step };
      }
      if (state === 'fall') {
        if (isSolid(this.getMat(x, y + 1)) && vy >= 0) {
          if (y - fallStartY > LETHAL_FALL) return { outcome: 'splat', bestDist, x, y, dir, lastEdge, steps: step };
          vy = 0; state = 'walk'; continue;
        }
        vy = Math.min(4.6, vy + 0.23);
        const n = Math.max(1, Math.ceil(vy)), syStep = vy / n;
        for (let k = 0; k < n; k++) {
          const ny = y + syStep;
          if (isSolid(this.getMat(x, ny + 1))) { y = Math.floor(ny); break; }
          y = ny;
        }
        if (y > H - 4) return { outcome: 'hazard', bestDist, x, y, dir, lastEdge, steps: step };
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
        if (!climbed) { dir *= -1; turns++; }
      } else {
        x = nx;
        if (!isSolid(this.getMat(x, y + 1)) && isSolid(this.getMat(x, y + 2))) y += 1;
        else if (!isSolid(this.getMat(x, y + 2)) && isSolid(this.getMat(x, y + 3))) y += 2;
      }
    }
    return { outcome: turns >= 2 ? 'trapped' : 'timeout', bestDist, x, y, dir, lastEdge, steps: maxSteps };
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

  decideAI(ai) {
    const myTeam = this.aiTeam;
    const enemyTeam = 1 - myTeam;
    const goal = this.map.goals[myTeam];
    const enemyGoal = this.map.goals[enemyTeam];
    const myCritters = this.critters.filter(c => c.team === myTeam && c.state !== 'dead' && c.state !== 'exited');
    const enemyCritters = this.critters.filter(c => c.team === enemyTeam && c.state !== 'dead' && c.state !== 'exited');
    if (myCritters.length === 0) { ai.aiCooldown = 28; return; }

    const byGoal = [...myCritters].sort((a, b) => Math.hypot(a.x - goal.x, a.y - goal.y) - Math.hypot(b.x - goal.x, b.y - goal.y));
    const slotOf = (id) => ai.tools.findIndex(t => t.id === id && t.count > 0);
    const clutch = (this.remainingTicks < 1350 || ai.exited < this.teams[enemyTeam].exited) ? 0.78 : 1.0;

    // 1. INSTANT EMERGENCY: Parachute rescue if any critter is falling to death/hazard
    const chuteIdx = slotOf('parachute');
    if (chuteIdx >= 0) {
      for (const c of byGoal) {
        if (c.state === 'fall' && !c.hasChute) {
          const drop = this.aiDropDepth(c.x, c.y, 180);
          const fallen = c.y - (c.fallStartY ?? c.y);
          if (drop.hit === HAZARD || (fallen + drop.dist) > LETHAL_FALL - 8) {
            if (this.applyTool(myTeam, { slot: chuteIdx, critterId: c.id })) {
              ai.aiCooldown = 20; return;
            }
          }
        }
      }
    }

    // Check if our spawn highway ALREADY reaches the goal cleanly!
    const walkers = byGoal.filter(c => c.state === 'walk' && c.bombTimer === 0);
    const activeWorkers = myCritters.filter(c => c.state === 'dig' || c.state === 'build').length;
    const spawn = this.map.spawns[myTeam];
    const spawnRoll = this.aiSimulateGhost(spawn.x, spawn.y + 8, spawn.dir, goal, 1500);
    const highwayOpen = spawnRoll.outcome === 'goal';

    // 2. LOOKAHEAD PATHFINDING PLANNER (only terraform if our highway isn't already open!)
    if (!highwayOpen && walkers.length > 0 && activeWorkers === 0) {
      // Pick up to 8 diverse walkers: frontmost + any walker right near the predicted failure edge!
      const picked = new Set(walkers.slice(0, 5));
      if (spawnRoll.lastEdge) {
        const nearEdge = [...walkers].sort((a, b) =>
          Math.hypot(a.x - spawnRoll.lastEdge.x, a.y - spawnRoll.lastEdge.y) -
          Math.hypot(b.x - spawnRoll.lastEdge.x, b.y - spawnRoll.lastEdge.y)
        ).slice(0, 3);
        for (const w of nearEdge) picked.add(w);
      }

      const digIdx = slotOf('dig');
      const stairIdx = slotOf('stairs');
      const bombIdx = slotOf('bomb');
      const blockIdx = slotOf('blocker');
      let bestMove = null;

      const scoreRoll = (r) => (r.outcome === 'goal' ? -500 + r.steps * 0.08 : r.bestDist + (r.outcome === 'hazard' || r.outcome === 'splat' ? 320 : 0));

      for (const c of picked) {
        const curRoll = this.aiSimulateGhost(c.x, c.y, c.dir, goal, 1100);
        if (curRoll.outcome === 'goal') continue; // Already winning — don't break it!
        const baseScore = scoreRoll(curRoll);

        // 2a. STAIRS: bridge a fatal gap, cross to goal side, or climb uphill!
        if (stairIdx >= 0 && !this.aiRecentNear(ai, 'stairs', c.x, c.y, 30, 220)) {
          const edgeAhead = !isSolid(this.getMat(c.x + c.dir * 12, c.y + 4));
          const nearFailEdge = curRoll.lastEdge && Math.hypot(c.x - curRoll.lastEdge.x, c.y - curRoll.lastEdge.y) < 26;
          const goalHigher = goal.y < c.y - 16;
          if (edgeAhead || nearFailEdge || goalHigher) {
            let sx = c.x, sy = c.y, blocked = false;
            for (let st = 0; st < 30; st++) {
              if (isSolid(this.getMat(sx + c.dir * 6, sy - 7))) { blocked = true; break; }
              sx += c.dir * 2.3; sy -= 1.25;
              if (sx < 10 || sx > W - 10 || sy < 86) { blocked = true; break; }
              if (st > 5 && isSolid(this.getMat(sx + c.dir * 4, sy + 2))) break;
            }
            if (!blocked) {
              const simAfter = this.aiSimulateGhost(sx, sy, c.dir, goal, 1100);
              const gain = baseScore - scoreRoll(simAfter);
              if (gain > 26 && (!bestMove || gain > bestMove.gain)) {
                bestMove = { gain, tool: 'stairs', x: c.x, y: c.y, cmd: { slot: stairIdx, critterId: c.id } };
              }
            }
          }
        }

        // 2b. PRECISION DIGGING: test 6 directional vectors and pick whichever moves ghost closest to goal!
        if (digIdx >= 0 && !this.aiRecentNear(ai, 'dig', c.x, c.y, 30, 220)) {
          const angles = [
            Math.PI * 0.5,
            Math.PI * 0.32,
            Math.PI * 0.68,
            c.dir > 0 ? 0.16 : Math.PI - 0.16,
            c.dir > 0 ? 0.45 : Math.PI - 0.45,
            Math.atan2(goal.y - c.y, goal.x - c.x)
          ];
          for (const ang of angles) {
            if (ang < -0.2 || ang > Math.PI + 0.2) continue;
            const dx = Math.cos(ang), dy = Math.sin(ang);
            const ray = this.aiScanRay(c.x, c.y - 2, dx, dy, 64, 3);
            if (ray.dirt < 2 || ray.rock > 0 || ray.steel > 0 || ray.hazard > 0) continue;
            let gain = -999;
            if (ray.brokeOut) {
              const exitDir = Math.abs(dx) > 0.22 ? (dx >= 0 ? 1 : -1) : c.dir;
              const simAfter = this.aiSimulateGhost(ray.endX, ray.endY, exitDir, goal, 1100);
              gain = baseScore - scoreRoll(simAfter);
            } else if (curRoll.outcome === 'trapped' && ray.dirt >= 6) {
              // Deep subterranean ant-farm carving: reward punching closer to goal when trapped!
              const newDist = Math.hypot(ray.endX - goal.x, ray.endY - goal.y);
              if (newDist < curRoll.bestDist - 22) gain = (curRoll.bestDist - newDist) * 1.1;
            }
            if (gain > 28 && (!bestMove || gain > bestMove.gain)) {
              bestMove = { gain, tool: 'dig', x: c.x, y: c.y, cmd: { slot: digIdx, critterId: c.id, angle: ang } };
            }
          }
        }

        // 2c. BLOCKER: redirect stream away from fatal drop if reversing direction survives / scores better!
        if (blockIdx >= 0 && myCritters.length >= 3 && (curRoll.outcome === 'hazard' || curRoll.outcome === 'splat')) {
          const nearBlocker = myCritters.some(b => b.state === 'block' && Math.hypot(b.x - c.x, b.y - c.y) < 40);
          if (!nearBlocker && !this.aiRecentNear(ai, 'blocker', c.x, c.y, 38, 280)) {
            const revRoll = this.aiSimulateGhost(c.x - c.dir * 6, c.y, -c.dir, goal, 1100);
            const gain = baseScore - scoreRoll(revRoll);
            if (gain > 45 && (!bestMove || gain > bestMove.gain)) {
              bestMove = { gain, tool: 'blocker', x: c.x, y: c.y, cmd: { slot: blockIdx, critterId: c.id } };
            }
          }
        }

        // 2d. ROCK DEMOLITION BOMB: only blast granite ROCK when stuck/trapped & safe ground exists below!
        if (bombIdx >= 0 && curRoll.outcome === 'trapped' && !this.aiRecentNear(ai, 'bomb', c.x, c.y, 40, 260)) {
          const rockAhead = this.getMat(c.x + c.dir * 12, c.y - 5) === ROCK || this.getMat(c.x + c.dir * 22, c.y - 5) === ROCK;
          const rockBelow = goal.y > c.y + 20 && (this.getMat(c.x, c.y + 9) === ROCK || this.getMat(c.x + c.dir * 8, c.y + 12) === ROCK);
          const safeBelow = this.aiDropDepth(c.x, c.y + 24, 140).hit !== HAZARD;
          if ((rockAhead || rockBelow) && safeBelow) {
            const gain = 95;
            if (!bestMove || gain > bestMove.gain) {
              bestMove = { gain, tool: 'bomb', x: c.x, y: c.y, cmd: { slot: bombIdx, critterId: c.id } };
            }
          }
        }
      }

      if (bestMove) {
        if (this.applyTool(myTeam, bestMove.cmd)) {
          this.aiRecord(ai, bestMove.tool, bestMove.x, bestMove.y);
          ai.aiCooldown = Math.round(48 * clutch);
          return;
        }
      }
    }

    // 3. KAMIKAZE BOMB on a dense pack of 3+ enemies (only when away from our own bridge/goal!)
    const bombIdx = slotOf('bomb');
    if (bombIdx >= 0) {
      for (const c of myCritters) {
        if (c.bombTimer > 0 || this.aiRecentNear(ai, 'bomb', c.x, c.y, 30, 160)) continue;
        let nearEnemies = 0, nearAllies = 0;
        for (const e of enemyCritters) if (Math.hypot(e.x - c.x, e.y - c.y) < 26) nearEnemies++;
        for (const a of myCritters) if (a.id !== c.id && Math.hypot(a.x - c.x, a.y - c.y) < 24) nearAllies++;
        if (nearEnemies >= 3 && nearAllies <= 1) {
          if (this.applyTool(myTeam, { slot: bombIdx, critterId: c.id })) {
            this.aiRecord(ai, 'bomb', c.x, c.y);
            ai.aiCooldown = Math.round(56 * clutch); return;
          }
        }
      }
    }

    // 4. HIGH-IQ OFFENSIVE SABOTAGE (Mortar, Freeze, Mine, Spring) — protects own critters from friendly fire!
    if (this.tick >= 90 && enemyCritters.length >= 2) {
      const mortarIdx = slotOf('mortar');
      if (mortarIdx >= 0) {
        const { target, score } = this.aiFindBestCluster(enemyCritters, 34);
        const alliesAtTarget = target ? myCritters.filter(a => Math.hypot(a.x - target.x, a.y - target.y) < 48).length : 0;
        if (target && score >= (highwayOpen ? 1.5 : 2.2) && alliesAtTarget === 0) {
          const shooter = byGoal[0];
          for (const tF of [30, 42, 54]) {
            const predX = target.x + (target.state === 'walk' ? target.dir * 0.65 * tF : 0);
            const predY = target.y - 4;
            const dx = predX - shooter.x, dy = predY - (shooter.y - 6);
            const jitter = this.aiPace > 1 ? 0.5 : 0.2;
            const vx = (dx - 0.5 * this.wind * 0.068 * tF * tF) / tF + (Math.random() - 0.5) * jitter;
            const vy = (dy - 0.5 * 0.19 * tF * tF) / tF + (Math.random() - 0.5) * jitter;
            if (Math.abs(vx) <= 10.0 && vy >= -10.2 && vy <= 2.5) {
              if (this.applyTool(myTeam, { slot: mortarIdx, critterId: shooter.id, vx, vy })) {
                ai.aiCooldown = Math.round(68 * clutch); return;
              }
            }
          }
        }
      }

      const freezeIdx = slotOf('freeze');
      if (freezeIdx >= 0 && enemyCritters.length >= 3) {
        const { target, score } = this.aiFindBestCluster(enemyCritters, 42);
        if (target && score >= 3 && !this.aiRecentNear(ai, 'freeze', target.x, target.y, 44, 180)) {
          if (this.applyTool(myTeam, { slot: freezeIdx, x: target.x, y: target.y })) {
            this.aiRecord(ai, 'freeze', target.x, target.y);
            ai.aiCooldown = Math.round(74 * clutch); return;
          }
        }
      }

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
            if (this.applyTool(myTeam, { slot: tIdx, x: tx, y: ty })) {
              this.aiRecord(ai, trapId, tx, ty);
              ai.aiCooldown = Math.round(70 * clutch); return;
            }
          }
        }
      }
    }

    ai.aiCooldown = Math.round(30 * clutch);
  }

  step() {
    if (this.ended) return;
    this.tick++;
    this.remainingTicks = Math.max(0, this.remainingTicks - 1);

    if (this.tick >= this.nextWindChangeTick) {
      this.targetWind = (Math.random() * 2 - 1) * 0.92 * this.biome.windMult;
      if (Math.abs(this.targetWind) < 0.14) this.targetWind = 0;
      this.nextWindChangeTick = this.tick + 460 + Math.floor(Math.random() * 280);
      this.pendingEvents.push({ type: 'wind_shift', wind: Number(this.targetWind.toFixed(2)) });
    }
    this.wind += (this.targetWind - this.wind) * 0.015;

    for (const t of this.teams) {
      t.spawnTimer--;
      if (t.spawnTimer <= 0 && t.spawnQueue > 0) {
        this.spawnCritter(t.id);
        t.spawnTimer = SPAWN_INTERVAL_TICKS;
      }
    }

    this.stepAI();

    for (const c of this.critters) {
      if (c.state === 'dead' || c.state === 'exited') continue;
      const goal = this.map.goals[c.team];
      if (Math.abs(c.x - goal.x) < 16 && Math.abs(c.y - (goal.y + 6)) < 24) {
        c.state = 'exited';
        this.teams[c.team].exited++;
        this.pendingEvents.push({ type: 'exit', team: c.team });
        continue;
      }
      if (c.bombTimer > 0) {
        c.bombTimer--;
        if (c.bombTimer <= 0) {
          c.state = 'dead';
          this.teams[c.team].dead++;
          this.detonate(c.x, c.y - 4, 24, c.team);
          continue;
        }
      }
      if (this.getMat(c.x, c.y) === HAZARD || this.getMat(c.x, c.y + 1) === HAZARD) {
        c.state = 'dead';
        this.teams[c.team].dead++;
        continue;
      }
      if (c.frozenTimer > 0) { c.frozenTimer--; continue; }
      if (c.state === 'block') {
        if (!isSolid(this.getMat(c.x, c.y + 1))) { c.state = 'fall'; c.fallStartY = c.y; }
        continue;
      }
      if (c.state === 'fall') {
        if (isSolid(this.getMat(c.x, c.y + 1)) && c.vy >= 0) {
          const drop = c.y - c.fallStartY;
          c.vy = 0; c.vx = 0;
          if (drop > LETHAL_FALL && !c.hasChute) {
            c.state = 'dead'; this.teams[c.team].dead++;
            continue;
          }
          c.state = 'walk';
          continue;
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
        c.digTicks++;
        if (c.digTicks % 4 === 0) {
          const tx = c.x + c.digDx * 7.2, ty = (c.y - 4) + c.digDy * 7.2;
          const { carved, hitHard } = this.carveDigCircle(tx, ty, 6.2);
          if (carved > 0) {
            c.x = Math.max(8, Math.min(W - 8, c.x + c.digDx * 1.9));
            c.y = Math.max(10, Math.min(H - 12, c.y + c.digDy * 1.9));
            c.digProgress++;
            if (c.digProgress > 32) c.state = 'walk';
          } else if (hitHard) {
            this.pendingEvents.push({ type: 'clink', x: Math.round(c.x), y: Math.round(c.y - 12) });
            c.state = 'walk';
            if (Math.abs(c.digDx) > 0.2) c.dir *= -1;
          } else {
            c.x = Math.max(8, Math.min(W - 8, c.x + c.digDx * 2));
            c.y += c.digDy * 1.6;
            c.state = isSolid(this.getMat(c.x, c.y + 2)) ? 'walk' : 'fall';
            c.fallStartY = c.y;
          }
        }
        continue;
      }
      if (c.state === 'build') {
        c.buildTimer++;
        if (c.buildTimer % 7 === 0) {
          const bx = Math.round(c.x), by = Math.round(c.y);
          if (isSolid(this.getMat(bx + c.dir * 6, by - 7))) { c.dir *= -1; c.state = 'walk'; continue; }
          for (let ox = 0; ox < 6; ox++) {
            const px = bx + c.dir * ox;
            if (px >= 0 && px < W && by >= 0 && by < H && this.grid[by * W + px] === EMPTY) this.grid[by * W + px] = STAIRS;
            if (px >= 0 && px < W && by + 1 >= 0 && by + 1 < H && this.grid[(by + 1) * W + px] === EMPTY) this.grid[(by + 1) * W + px] = STAIRS;
          }
          this.pendingTerrainOps.push({ op: 'stairs', x: bx, y: by, dir: c.dir });
          c.x += c.dir * 2.3; c.y -= 1.25; c.buildSteps--;
          if (c.buildSteps <= 0) c.state = 'walk';
        }
        continue;
      }

      // Walking + Blocker collisions
      for (const o of this.critters) {
        if (o.id === c.id || o.state !== 'block') continue;
        if (Math.abs(c.y - o.y) < 12 && Math.abs(c.x - o.x) < 8) {
          if ((c.dir > 0 && c.x < o.x) || (c.dir < 0 && c.x > o.x)) { c.dir *= -1; c.x += c.dir * 2; }
        }
      }
      if (!isSolid(this.getMat(c.x, c.y + 1)) && !isSolid(this.getMat(c.x, c.y + 2))) {
        c.state = 'fall'; c.fallStartY = c.y; c.vy = 0.25; continue;
      }
      const nx = c.x + c.dir * 0.85;
      if (nx < 8 || nx > W - 8) { c.dir *= -1; continue; }
      if (isSolid(this.getMat(nx, c.y - 1))) {
        let climbed = false;
        for (let up = 2; up <= 6; up++) {
          if (!isSolid(this.getMat(nx, c.y - up)) && !isSolid(this.getMat(nx, c.y - up - 5))) { c.x = nx; c.y -= up - 1; climbed = true; break; }
        }
        if (!climbed) c.dir *= -1;
      } else {
        c.x = nx;
        if (!isSolid(this.getMat(c.x, c.y + 1)) && isSolid(this.getMat(c.x, c.y + 2))) c.y += 1;
        else if (!isSolid(this.getMat(c.x, c.y + 2)) && isSolid(this.getMat(c.x, c.y + 3))) c.y += 2;
      }
    }

    // Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.vy += 0.19; p.vx += this.wind * 0.068; p.x += p.vx; p.y += p.vy; p.life--;
      let hit = false;
      for (const c of this.critters) {
        if (c.team === p.team || c.state === 'dead' || c.state === 'exited') continue;
        const dx = c.x - p.x, dy = (c.y - 5) - p.y;
        if (dx * dx + dy * dy < 84) { hit = true; break; }
      }
      if (hit || isSolid(this.getMat(p.x, p.y)) || this.getMat(p.x, p.y) === HAZARD || p.life <= 0 || p.x < 4 || p.x > W - 4 || p.y > H - 4) {
        this.detonate(p.x, p.y, 24, p.team, hit ? 'DIRECT HIT!' : '');
        this.projectiles.splice(i, 1);
      }
    }

    // Hazards (Mines & Springs)
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      if (h.type === 'mine') {
        if (h.armed > 0) { h.armed--; continue; }
        for (const c of this.critters) {
          if (c.team === h.team || c.state === 'dead' || c.state === 'exited') continue;
          const dx = c.x - h.x, dy = c.y - h.y;
          if (dx * dx + dy * dy < 169) {
            // Reveal opponent mine tool only when it actually triggers!
            const ownerSlot = this.teams[h.team].tools.find(s => s.id === 'mine');
            if (ownerSlot && !ownerSlot.revealed) {
              ownerSlot.revealed = true;
              this.pendingEvents.push({ type: 'secret_revealed', team: h.team, toolId: 'mine' });
            }
            this.detonate(h.x, h.y - 2, 20, h.team, 'MINE!');
            this.hazards.splice(i, 1);
            break;
          }
        }
      } else if (h.type === 'spring') {
        if (h.bounceAnim > 0) h.bounceAnim--;
        for (const c of this.critters) {
          if (c.state === 'dead' || c.state === 'exited' || c.state === 'block') continue;
          if (Math.abs(c.x - h.x) < 11 && Math.abs(c.y - h.y) < 10 && c.vy >= -0.2) {
            const pushDir = c.team === 0 ? -1 : 1;
            c.state = 'fall'; c.fallStartY = c.y; c.vx = pushDir * 2.8; c.vy = -4.2; c.dir = pushDir;
            h.bounceAnim = 12; h.charges--;
            if (h.charges <= 0) { this.hazards.splice(i, 1); break; }
          }
        }
      }
    }

    for (let i = this.zones.length - 1; i >= 0; i--) {
      this.zones[i].life--;
      if (this.zones[i].life <= 0) this.zones.splice(i, 1);
    }

    // Alive counts & prune
    this.teams[0].alive = 0; this.teams[1].alive = 0;
    for (const c of this.critters) if (c.state !== 'dead' && c.state !== 'exited') this.teams[c.team].alive++;
    if (this.tick % 60 === 0) this.critters = this.critters.filter(c => c.state !== 'dead' && c.state !== 'exited');

    const p0Done = this.teams[0].spawnQueue === 0 && this.teams[0].alive === 0;
    const p1Done = this.teams[1].spawnQueue === 0 && this.teams[1].alive === 0;
    if (this.remainingTicks <= 0 || (p0Done && p1Done)) {
      this.ended = true;
      this.endReason = this.remainingTicks <= 0 ? 'Time expired!' : 'All 200 critters resolved!';
      const s0 = this.teams[0].exited, s1 = this.teams[1].exited;
      if (s0 > s1 || (s0 === s1 && this.teams[0].alive > this.teams[1].alive)) this.winner = 0;
      else if (s1 > s0 || (s0 === s1 && this.teams[1].alive > this.teams[0].alive)) this.winner = 1;
      else this.winner = -1;
    }
  }

  // Strictly filtered per-player snapshot — NEVER leaks enemy unused secret tools or enemy mines!
  getMatchStartFor(teamId) {
    const enemy = this.teams[1 - teamId];
    return {
      type: 'match_start',
      teamId,
      mapId: this.mapId,
      mapName: this.map.name,
      spawns: this.map.spawns,
      goals: this.map.goals,
      wind: Number(this.wind.toFixed(3)),
      myTools: this.teams[teamId].tools.map(t => ({ id: t.id, count: t.count, secret: t.secret })),
      enemySecrets: enemy.tools.slice(3).map(t => ({ revealed: t.revealed, id: t.revealed ? t.id : null }))
    };
  }

  getSnapshotFor(teamId, terrainOps, events) {
    const enemy = this.teams[1 - teamId];
    return {
      type: 'state',
      tick: this.tick,
      remainingTicks: this.remainingTicks,
      wind: Number(this.wind.toFixed(3)),
      teams: this.teams.map(t => ({ exited: t.exited, alive: t.alive, queue: t.spawnQueue })),
      myTools: this.teams[teamId].tools.map(t => ({ id: t.id, count: t.count, secret: t.secret })),
      enemySecrets: enemy.tools.slice(3).map(t => ({ revealed: t.revealed, id: t.revealed ? t.id : null })),
      critters: this.critters
        .filter(c => c.state !== 'dead' && c.state !== 'exited')
        .map(c => [
          c.id, c.team,
          Math.round(c.x * 10) / 10,
          Math.round(c.y * 10) / 10,
          c.dir,
          STATE_CODES[c.state] ?? 0,
          c.hasChute ? 1 : 0,
          c.bombTimer,
          c.frozenTimer
        ]),
      projectiles: this.projectiles.map(p => [p.team, Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10]),
      // Anti-cheat filter: enemy mines are NEVER sent over the network!
      hazards: this.hazards
        .filter(h => h.type !== 'mine' || h.team === teamId)
        .map(h => [h.type === 'mine' ? 0 : 1, h.team, h.x, h.y, h.bounceAnim || 0]),
      zones: this.zones.map(z => [Math.round(z.x), Math.round(z.y), z.r, z.life]),
      terrainOps,
      events
    };
  }

  flushDeltas() {
    const terrainOps = this.pendingTerrainOps;
    const events = this.pendingEvents;
    this.pendingTerrainOps = [];
    this.pendingEvents = [];
    return { terrainOps, events };
  }
}
