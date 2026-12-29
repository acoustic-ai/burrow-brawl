// Burrow Brawl — procedural 16-bit pixel-art critters (Mosskins & Embers).
// Every pose is painted pixel-by-pixel into a 16x16 grid once, auto-outlined, cached into tiny
// offscreen canvases (both facings) and blitted with image smoothing off. 1 sprite px = 1 arena unit.
// Feet sit on the bottom row, so a critter at (x, y) is drawn at (x - 8, y - 16).
// SPRITES-BEGIN (this block is also inlined verbatim into the standalone single-file build)
function createCritterSprites(doc) {
  const SW = 16, SH = 16;
  const PAL = [
    { body: '#14b8a6', light: '#5eead4', dark: '#0f766e', accent: '#4ade80', accent2: '#15803d', canopyA: '#4ade80', canopyB: '#f0fdf4' },
    { body: '#f97316', light: '#fdba74', dark: '#c2410c', accent: '#facc15', accent2: '#ef4444', canopyA: '#fb7185', canopyB: '#fff7ed' }
  ];
  const OUT = '#0b1020', HAT = '#facc15', HATL = '#fef9c3', HATD = '#b45309', EYE = '#ffffff', PUP = '#0b1020';
  const BOOT = '#3f2a1d', WOOD = '#b7791f', WOODD = '#78350f', STEEL = '#e2e8f0', STEELD = '#64748b';
  const MOUTH = '#7f1d1d', TONGUE = '#fb7185', SWEAT = '#7dd3fc', BLUSH = '#fda4af';

  const FRAMES = { walk: 4, fall: 2, chute: 2, dig: 4, build: 4, block: 2, panic: 2, cheer: 2, frozen: 1 };

  function grid() { return { px: new Array(SW * SH).fill(null), ol: new Uint8Array(SW * SH) }; }
  function set(g, x, y, c, outline = true) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= SW || y >= SH) return;
    g.px[y * SW + x] = c; g.ol[y * SW + x] = outline ? 1 : 0;
  }
  function rect(g, x, y, w, h, c, o = true) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(g, x + i, y + j, c, o); }
  function line(g, x0, y0, x1, y1, c, o = false) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) set(g, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c, o);
  }
  function outline(g) {
    const add = [];
    for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
      if (g.px[y * SW + x]) continue;
      const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
        const nx = x + dx, ny = y + dy;
        return nx >= 0 && ny >= 0 && nx < SW && ny < SH && g.ol[ny * SW + nx];
      });
      if (nb) add.push(y * SW + x);
    }
    for (const i of add) { g.px[i] = OUT; g.ol[i] = 0; }
  }

  // Tool painting helpers (drawn after the outline pass so thin tools stay crisp)
  function pickaxe(g, px, py, ang) {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const ex = px + ca * 5, ey = py + sa * 5;
    line(g, px, py, ex, ey, WOOD);
    set(g, px + ca * 2, py + sa * 2, WOODD, false);
    const nx = -sa, ny = ca; // head is perpendicular to the handle
    for (let k = -2; k <= 2; k++) set(g, ex + nx * k, ey + ny * k, Math.abs(k) === 2 ? STEELD : STEEL, false);
    set(g, ex + nx * 2 - ca, ey + ny * 2 - sa, STEELD, false); // curved tips
    set(g, ex - nx * 2 - ca, ey - ny * 2 - sa, STEELD, false);
  }
  function hammer(g, px, py, ang) {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const ex = px + ca * 3, ey = py + sa * 3;
    line(g, px, py, ex, ey, WOOD);
    const nx = -sa, ny = ca;
    for (let k = -1; k <= 1; k++) { set(g, ex + nx * k, ey + ny * k, STEELD, false); set(g, ex + nx * k + ca, ey + ny * k + sa, STEEL, false); }
  }
  function plank(g, x, y, w) { rect(g, x, y, w, 1, WOOD, false); rect(g, x, y + 1, w, 1, WOODD, false); }

  // o: { bob, legs, arms, face, flick }
  function paintCritter(team, o) {
    const P = PAL[team], g = grid(), b = o.bob || 0;
    // Legs + boots (not bobbed)
    const legs = {
      stand: [[6, 15, 6, 14], [9, 15, 9, 14]],
      a: [[4, 15, 5, 14], [10, 15, 10, 14]],
      b: [[7, 15, 7, 14], [10, 14, 9, 14]],
      c: [[5, 15, 6, 14], [9, 15, 9, 14]],
      d: [[5, 14, 6, 14], [8, 15, 8, 14]],
      dangle: [[6, 15, 6, 14], [9, 15, 9, 14]],
      splay: [[4, 14, 5, 14], [11, 14, 10, 14]],
      wide: [[3, 15, 4, 14], [11, 15, 11, 14]],
      hop: [[5, 14, 6, 13], [9, 14, 9, 13]]
    }[o.legs || 'stand'];
    for (const [bx, by, lx, ly] of legs) {
      for (let yy = ly; yy >= 13 - b; yy--) set(g, lx, yy, P.dark);
      set(g, bx, by, BOOT); if (o.legs !== 'dangle' && o.legs !== 'splay') set(g, bx + 1, by, BOOT);
    }
    // Body (egg)
    const top = 6 - b;
    rect(g, 6, top, 4, 1, P.body); rect(g, 5, top + 1, 6, 1, P.body);
    rect(g, 4, top + 2, 8, 5, P.body); rect(g, 5, top + 7, 6, 1, P.body);
    set(g, 6, top + 1, P.light); set(g, 5, top + 2, P.light); set(g, 5, top + 3, P.light);
    rect(g, 6, top + 5, 3, 2, P.light); // belly
    rect(g, 8, top + 7, 3, 1, P.dark); set(g, 11, top + 5, P.dark); set(g, 11, top + 6, P.dark);
    // Hard hat
    rect(g, 5, top - 3, 6, 1, HAT); rect(g, 4, top - 2, 8, 1, HAT); set(g, 6, top - 3, HATL); set(g, 5, top - 2, HATL); set(g, 6, top - 2, HATL);
    set(g, 8, top - 3, '#eab308'); set(g, 8, top - 2, '#eab308'); // helmet ridge
    rect(g, 3, top - 1, 10, 1, HATD); set(g, 13, top - 1, HATD);
    // Team crest on the hat
    if (team === 0) { set(g, 7, top - 4, P.accent2); set(g, 8, top - 5, P.accent); set(g, 9, top - 5, P.accent); set(g, 6, top - 5, P.accent); }
    else { set(g, 7, top - 4, P.accent2); set(g, 8, top - 4, P.accent); set(g, o.flick ? 8 : 7, top - 5, P.accent); if (o.flick) set(g, 7, top - 6, P.accent2); }
    // Arms
    const ay = top + 4;
    const arms = {
      down: [[3, ay], [3, ay + 1], [12, ay], [12, ay + 1]],
      swingF: [[3, ay + 1], [12, ay], [13, ay + 1]],
      swingB: [[3, ay], [2, ay + 1], [12, ay + 1]],
      up: [[3, ay - 1], [3, ay - 2], [3, ay - 3], [12, ay - 1], [12, ay - 2], [12, ay - 3]],
      upWave: [[3, ay - 1], [2, ay - 2], [2, ay - 3], [12, ay - 1], [13, ay - 2], [13, ay - 3]],
      out: [[3, ay - 1], [2, ay - 1], [1, ay - 1], [1, ay - 2], [12, ay - 1], [13, ay - 1], [14, ay - 1], [14, ay - 2]],
      front: [[3, ay + 1], [12, ay], [13, ay]],
      frontHigh: [[3, ay + 1], [12, ay - 1], [13, ay - 2]],
      frontLow: [[3, ay + 1], [12, ay + 1], [13, ay + 2]]
    }[o.arms || 'down'];
    for (const [x, y] of arms) set(g, x, y, P.body);
    // Face (facing right): back eye cols 6-7, front eye cols 9-10
    const ey = top + 2, face = o.face || 'normal';
    const eyes = () => { rect(g, 6, ey, 2, 2, EYE); rect(g, 9, ey, 2, 2, EYE); };
    if (face === 'normal' || face === 'focus') { eyes(); set(g, 7, ey + 1, PUP); set(g, 10, ey + 1, PUP); }
    if (face === 'normal') { set(g, 9, ey + 4, MOUTH); set(g, 10, ey + 3, MOUTH); set(g, 11, ey + 3, BLUSH); }
    if (face === 'focus') { set(g, 6, ey - 1, PUP); set(g, 10, ey - 1, PUP); set(g, 9, ey + 3, MOUTH); set(g, 10, ey + 3, TONGUE); }
    if (face === 'wide') { eyes(); set(g, 7, ey, PUP); set(g, 10, ey, PUP); rect(g, 9, ey + 3, 2, 2, MOUTH); }
    if (face === 'panic') {
      eyes(); set(g, 6, ey + 1, PUP); set(g, 9, ey + 1, PUP);
      set(g, 6, ey - 1, PUP); set(g, 10, ey - 1, PUP);
      rect(g, 8, ey + 3, 4, 1, MOUTH); set(g, 9, ey + 3, EYE); set(g, 10, ey + 4, MOUTH); set(g, 9, ey + 4, MOUTH);
    }
    if (face === 'grin') {
      set(g, 6, ey + 1, PUP); set(g, 7, ey, PUP); set(g, 9, ey + 1, PUP); set(g, 10, ey, PUP); // happy ^ ^ eyes
      set(g, 8, ey + 2, MOUTH); rect(g, 8, ey + 3, 4, 1, MOUTH); set(g, 9, ey + 3, EYE); set(g, 10, ey + 3, EYE); set(g, 11, ey + 2, MOUTH);
      set(g, 5, ey + 2, BLUSH);
    }
    if (face === 'angry') { eyes(); set(g, 7, ey + 1, PUP); set(g, 9, ey + 1, PUP); set(g, 6, ey - 1, PUP); set(g, 7, ey, PUP); set(g, 9, ey, PUP); set(g, 10, ey - 1, PUP); rect(g, 8, ey + 3, 3, 1, MOUTH); }
    if (face === 'frozen') { eyes(); set(g, 7, ey + 1, PUP); set(g, 10, ey + 1, PUP); rect(g, 8, ey + 3, 3, 1, '#e0f2fe'); set(g, 9, ey + 3, MOUTH); }
    outline(g);
    return g;
  }

  function buildPose(team, pose, f) {
    let g;
    if (pose === 'walk') {
      g = paintCritter(team, { bob: f % 2, legs: ['a', 'b', 'c', 'd'][f], arms: f < 2 ? 'swingF' : 'swingB', face: 'normal', flick: f % 2 });
    } else if (pose === 'fall') {
      g = paintCritter(team, { bob: 0, legs: f ? 'splay' : 'dangle', arms: f ? 'upWave' : 'up', face: 'wide', flick: f });
    } else if (pose === 'chute') {
      g = paintCritter(team, { bob: 0, legs: 'dangle', arms: 'up', face: 'grin', flick: f });
    } else if (pose === 'dig') {
      const ang = [-1.9, -0.9, 0.05, 0.75][f];
      g = paintCritter(team, { bob: f === 3 ? 0 : 1, legs: 'a', arms: f < 2 ? 'frontHigh' : 'frontLow', face: 'focus', flick: f % 2 });
      pickaxe(g, 12.5, 8.5 + (f < 2 ? -1 : 1), ang);
      if (f === 3) { set(g, 15, 14, '#a16207', false); set(g, 14, 12, '#ca8a04', false); }
    } else if (pose === 'build') {
      g = paintCritter(team, { bob: f % 2, legs: f % 2 ? 'stand' : 'c', arms: f < 2 ? 'front' : (f === 2 ? 'frontHigh' : 'frontLow'), face: 'focus', flick: f % 2 });
      if (f === 0) plank(g, 11, 8, 5);
      else if (f === 1) plank(g, 11, 11, 5);
      else { plank(g, 11, 14, 5); hammer(g, 12.5, 9, f === 2 ? -1.6 : 0.6); }
    } else if (pose === 'block') {
      g = paintCritter(team, { bob: 0, legs: 'wide', arms: 'out', face: 'angry', flick: f });
      if (f) { set(g, 0, 7, PAL[team].light, false); set(g, 15, 7, PAL[team].light, false); }
    } else if (pose === 'panic') {
      g = paintCritter(team, { bob: f, legs: f ? 'b' : 'a', arms: f ? 'upWave' : 'up', face: 'panic', flick: f });
      set(g, 2, 7 - f, SWEAT, false); set(g, 2, 8 - f, SWEAT, false); set(g, 13, 6 + f, SWEAT, false);
    } else if (pose === 'cheer') {
      g = paintCritter(team, { bob: f ? 2 : 0, legs: f ? 'hop' : 'stand', arms: f ? 'upWave' : 'up', face: 'grin', flick: f });
    } else {
      g = paintCritter(team, { bob: 0, legs: 'stand', arms: 'down', face: 'frozen' });
    }
    return g;
  }

  function toCanvas(g, mirror) {
    const cv = doc.createElement('canvas'); cv.width = SW; cv.height = SH;
    const c = cv.getContext('2d');
    for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
      const col = g.px[y * SW + x]; if (!col) continue;
      c.fillStyle = col; c.fillRect(mirror ? SW - 1 - x : x, y, 1, 1);
    }
    return cv;
  }

  // Extras: parachute canopy, bomb, ice block
  function makeChute(team) {
    const W2 = 18, H2 = 12, cv = doc.createElement('canvas'); cv.width = W2; cv.height = H2;
    const c = cv.getContext('2d'), P = PAL[team];
    const rows = [[5, 12], [3, 14], [2, 15], [1, 16], [1, 16]];
    rows.forEach(([a, b2], y) => { for (let x = a; x <= b2; x++) { c.fillStyle = (Math.floor((x - 1) / 3) % 2) ? P.canopyB : P.canopyA; c.fillRect(x, y, 1, 1); } });
    c.fillStyle = OUT; for (const [a, b2] of [[5, 12]]) { c.fillRect(a, 0, b2 - a + 1, 1); }
    c.fillStyle = 'rgba(11,16,32,0.55)'; for (let x = 1; x <= 16; x += 3) c.fillRect(x, 4, 1, 1);
    c.fillStyle = '#e2e8f0';
    for (let y = 5; y < H2; y++) { const t = (y - 5) / (H2 - 6); c.fillRect(Math.round(1 + t * 3), y, 1, 1); c.fillRect(Math.round(16 - t * 3), y, 1, 1); }
    return cv;
  }
  function makeBomb(f) {
    const cv = doc.createElement('canvas'); cv.width = 9; cv.height = 10;
    const c = cv.getContext('2d');
    const body = [[3, 3, 3], [2, 4, 5], [1, 5, 7], [1, 6, 7], [1, 7, 7], [2, 8, 5], [3, 9, 3]];
    c.fillStyle = '#1e293b'; for (const [x, y, w] of body) c.fillRect(x, y, w, 1);
    c.fillStyle = '#475569'; c.fillRect(3, 5, 1, 2); c.fillRect(4, 4, 1, 1);
    c.fillStyle = '#94a3b8'; c.fillRect(4, 2, 1, 1); c.fillRect(5, 1, 1, 1);
    c.fillStyle = f ? '#fde047' : '#f97316'; c.fillRect(6, 0, 1, 1); c.fillRect(f ? 7 : 5, f ? 1 : 0, 1, 1);
    c.fillStyle = '#ffffff'; c.fillRect(6, f ? 1 : 0, 1, 1);
    return cv;
  }
  function makeIce() {
    const cv = doc.createElement('canvas'); cv.width = 14; cv.height = 15;
    const c = cv.getContext('2d');
    c.fillStyle = 'rgba(186,230,253,0.5)'; c.fillRect(1, 1, 12, 13);
    c.fillStyle = '#e0f2fe'; c.fillRect(1, 0, 12, 1); c.fillRect(0, 1, 1, 13); c.fillRect(13, 1, 1, 13); c.fillRect(1, 14, 12, 1);
    c.fillStyle = '#ffffff'; c.fillRect(3, 2, 1, 3); c.fillRect(4, 2, 2, 1); c.fillRect(10, 10, 1, 2);
    c.fillStyle = 'rgba(56,189,248,0.55)'; c.fillRect(8, 3, 1, 1); c.fillRect(9, 4, 1, 1); c.fillRect(2, 11, 1, 1);
    return cv;
  }

  const cache = {};
  for (let team = 0; team < 2; team++) for (const pose in FRAMES) for (let f = 0; f < FRAMES[pose]; f++) {
    const g = buildPose(team, pose, f);
    cache[team + pose + f + 'R'] = toCanvas(g, false);
    cache[team + pose + f + 'L'] = toCanvas(g, true);
  }
  const chutes = [makeChute(0), makeChute(1)], bombs = [makeBomb(0), makeBomb(1)], ice = makeIce();

  function frameOf(pose, t, id) {
    const n = FRAMES[pose] || 1;
    const speed = pose === 'dig' ? 7 : pose === 'build' ? 5 : pose === 'walk' ? 8 : pose === 'panic' ? 9 : pose === 'cheer' ? 5 : 3;
    return Math.floor(t * speed + (id || 0) * 0.37) % n;
  }

  // Maps sim state -> pose. state: 'walk'|'fall'|'dig'|'build'|'block' (or codes 0..4).
  function poseFor(state, hasChute, bombTimer, frozenTimer) {
    if (typeof state === 'number') state = ['walk', 'fall', 'dig', 'build', 'block'][state] || 'walk';
    if (frozenTimer > 0) return 'frozen';
    if (state === 'fall') return hasChute ? 'chute' : (bombTimer > 0 ? 'panic' : 'fall');
    if (bombTimer > 0 && state !== 'block') return 'panic';
    return FRAMES[state] ? state : 'walk';
  }

  // t: seconds-ish animation clock; opts: { id, hasChute, bombTimer (ticks), frozenTimer, scale, tickHz }
  function drawCritter(ctx, team, x, y, dir, state, t, opts = {}) {
    const pose = poseFor(state, opts.hasChute, opts.bombTimer || 0, opts.frozenTimer || 0);
    const f = frameOf(pose, t, opts.id);
    const s = opts.scale || 1;
    const prevSmooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    const sway = pose === 'chute' ? Math.round(Math.sin(t * 3 + (opts.id || 0)) * 1) : 0;
    const shiver = pose === 'panic' ? (f ? 1 : -1) * 0.5 : 0;
    const bx = Math.round(x - 8 * s) + sway + shiver, by = Math.round(y - 16 * s);
    if (pose === 'chute') ctx.drawImage(chutes[team], bx - 1 * s, by - 9 * s, 18 * s, 12 * s);
    ctx.drawImage(cache[team + pose + f + (dir < 0 ? 'L' : 'R')], bx, by, 16 * s, 16 * s);
    if (pose === 'frozen') ctx.drawImage(ice, bx + 1 * s, by + 1 * s, 14 * s, 15 * s);
    if ((opts.bombTimer || 0) > 0) {
      const bf = Math.floor(t * 12) % 2;
      ctx.drawImage(bombs[bf], bx + 3.5 * s, by - 9 * s, 9 * s, 10 * s);
      const secs = Math.max(1, Math.ceil(opts.bombTimer / (opts.tickHz || 30)));
      ctx.font = `bold ${Math.round(7 * s)}px monospace`; ctx.textAlign = 'center';
      ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.strokeText(String(secs), bx + 8 * s, by - 10 * s);
      ctx.fillStyle = secs <= 1 ? '#ef4444' : '#fde047'; ctx.fillText(String(secs), bx + 8 * s, by - 10 * s);
    }
    ctx.imageSmoothingEnabled = prevSmooth;
    return pose;
  }

  // Chunky pixel explosion: debris squares, smoke puffs and a flash ring.
  function spawnExplosion(list, x, y, rock) {
    const dirt = rock ? ['#94a3b8', '#64748b', '#cbd5e1', '#fb923c', '#fef08a'] : ['#8b5a2b', '#a16207', '#78350f', '#fb923c', '#fef08a'];
    list.push({ ring: true, x, y, r: 3, life: 14, maxLife: 14 });
    for (let k = 0; k < 26; k++) {
      const a = Math.random() * 6.283, sp = 1.2 + Math.random() * 3.6;
      list.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.2, life: 26 + (Math.random() * 18 | 0), maxLife: 44, size: 1 + (Math.random() * 3 | 0), color: dirt[k % dirt.length], grav: 0.16 });
    }
    for (let k = 0; k < 7; k++) list.push({ x: x + (Math.random() - 0.5) * 10, y: y + (Math.random() - 0.5) * 6, vx: (Math.random() - 0.5) * 0.6, vy: -0.35 - Math.random() * 0.5, life: 40, maxLife: 40, size: 3 + (Math.random() * 3 | 0), color: 'rgba(148,163,184,0.75)', grav: -0.004, smoke: true });
  }
  function drawParticles(ctx, list) {
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      p.life--;
      if (p.ring) {
        p.r += 2.2; const a = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = `rgba(254,240,138,${a})`;
        const n = 18; for (let k = 0; k < n; k++) { const an = k / n * 6.283; ctx.fillRect(Math.round(p.x + Math.cos(an) * p.r) - 1, Math.round(p.y + Math.sin(an) * p.r) - 1, 2, 2); }
        if (p.life > p.maxLife - 4) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(Math.round(p.x) - 5, Math.round(p.y) - 5, 10, 10); }
      } else {
        p.x += p.vx; p.y += p.vy; p.vy += (p.grav ?? 0.12); if (!p.smoke) p.vx *= 0.985;
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life / (p.maxLife || 26) * 1.6));
        ctx.fillStyle = p.color; const sz = p.size || 2;
        ctx.fillRect(Math.round(p.x - sz / 2), Math.round(p.y - sz / 2), sz, sz);
        ctx.globalAlpha = 1;
      }
      if (p.life <= 0) list.splice(i, 1);
    }
  }

  return { drawCritter, poseFor, frameOf, spawnExplosion, drawParticles, FRAMES };
}
// SPRITES-END
export { createCritterSprites };
