// Burrow Brawl — High-Definition 24x24 Cute 16-bit Pixel-Art Burrows & Cozy Hobbit Doorways
// Pre-rendered pixel-by-pixel once into tiny offscreen canvases (mirrored for both facings)
// and blitted with nearest-neighbor crispness. Feet sit on y = 23 so draw at (x - 12*s, y - 24*s).
// SPRITES-BEGIN
function createCritterSprites(doc) {
  const SW = 24, SH = 24;
  const PAL = [
    // Team 0: Mosskins — plump mint-teal forest burrows with golden helmet & clover sprout
    {
      body: '#14b8a6', light: '#5eead4', belly: '#ccfbf1', dark: '#0f766e',
      ear: '#2dd4bf', earIn: '#fda4af',
      hat: '#facc15', hatL: '#fef9c3', hatD: '#ca8a04', lamp: '#e0f2fe',
      crestA: '#4ade80', crestB: '#86efac', crestStem: '#15803d',
      canopyA: '#22c55e', canopyB: '#fef9c3', canopyC: '#14b8a6',
      blush: '#fda4af', glow: 'rgba(45,212,191,0.55)', roof: '#22c55e', flag: '#2dd4bf'
    },
    // Team 1: Embers — plump warm tangerine cinder burrows with charcoal-gold miner hat & flame tuft
    {
      body: '#f97316', light: '#fdba74', belly: '#ffedd5', dark: '#c2410c',
      ear: '#fb923c', earIn: '#fecdd3',
      hat: '#334155', hatL: '#64748b', hatD: '#facc15', lamp: '#fef08a',
      crestA: '#facc15', crestB: '#fef08a', crestStem: '#ef4444',
      canopyA: '#fb7185', canopyB: '#fff7ed', canopyC: '#f97316',
      blush: '#fb7185', glow: 'rgba(251,146,60,0.55)', roof: '#ea580c', flag: '#fb923c'
    }
  ];

  const OUT = '#0b1020', EYE = '#ffffff', PUP = '#0b1020', GLINT = '#ffffff';
  const BOOT = '#452617', BOOTH = '#7c4a2d', GLOVE = '#f8fafc', GLOVED = '#cbd5e1';
  const WOOD = '#c0842c', WOODL = '#eab308', WOODD = '#78350f';
  const STEEL = '#f1f5f9', STEELD = '#64748b';
  const MOUTH = '#7f1d1d', TONGUE = '#fb7185', SWEAT = '#7dd3fc', STAR = '#fef08a';

  // Walk has 6 frames (frame 4 is a cute natural blink!)
  const FRAMES = { walk: 6, fall: 2, chute: 2, dig: 4, build: 4, block: 2, panic: 2, cheer: 2, frozen: 1 };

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

  function pickaxe(g, px, py, ang) {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const ex = px + ca * 7, ey = py + sa * 7;
    line(g, px, py, ex, ey, WOOD, false);
    line(g, px + ca, py + sa, px + ca * 4, py + sa * 4, WOODD, false);
    const nx = -sa, ny = ca;
    for (let k = -3; k <= 3; k++) {
      set(g, ex + nx * k, ey + ny * k, Math.abs(k) >= 2 ? STEELD : STEEL, false);
      set(g, ex + nx * k - ca * 0.8, ey + ny * k - sa * 0.8, Math.abs(k) === 3 ? OUT : STEELD, false);
    }
    set(g, ex + nx * 3 - ca * 1.6, ey + ny * 3 - sa * 1.6, STEELD, false);
    set(g, ex - nx * 3 - ca * 1.6, ey - ny * 3 - sa * 1.6, STEELD, false);
  }

  function mallet(g, px, py, ang) {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const ex = px + ca * 5, ey = py + sa * 5;
    line(g, px, py, ex, ey, WOOD, false);
    const nx = -sa, ny = ca;
    for (let k = -2; k <= 2; k++) {
      set(g, ex + nx * k, ey + ny * k, STEELD, false);
      set(g, ex + nx * k + ca, ey + ny * k + sa, STEEL, false);
    }
  }

  function plank(g, x, y, w) {
    rect(g, x, y, w, 1, WOODL, false);
    rect(g, x, y + 1, w, 1, WOOD, false);
    rect(g, x, y + 2, w, 1, WOODD, false);
  }

  // Paint our super-cute chubby fuzzy mole-burrow character!
  function paintCritter(team, o) {
    const P = PAL[team], g = grid(), b = o.bob || 0, sq = o.squash || 0;
    const top = 8 - b + sq;

    // 1. Cute stubby legs + rounded boots
    const legMap = {
      stand: [[8, 22, 8, 20], [14, 22, 14, 20]],
      a:     [[6, 22, 8, 20], [15, 22, 14, 20]],
      b:     [[9, 22, 9, 20], [15, 21, 14, 20]],
      c:     [[7, 22, 8, 20], [13, 22, 13, 20]],
      d:     [[7, 21, 8, 20], [12, 22, 12, 20]],
      dangle:[[8, 22, 8, 20], [14, 22, 14, 20]],
      splay: [[5, 21, 7, 20], [16, 21, 15, 20]],
      wide:  [[5, 22, 6, 20], [16, 22, 15, 20]],
      hop:   [[7, 20, 8, 19], [14, 20, 14, 19]]
    };
    const legs = legMap[o.legs || 'stand'];
    for (const [bx, by, lx, ly] of legs) {
      for (let yy = ly; yy >= top + 10; yy--) { set(g, lx, yy, P.dark); set(g, lx + 1, yy, P.body); }
      rect(g, bx, by, 3, 2, BOOT);
      set(g, bx + 1, by, BOOTH);
    }

    // 2. Cute little fuzzy ears peeking out from under the helmet
    const earY = top + 2 + (o.earsUp ? -1 : 0);
    rect(g, 4, earY, 2, 3, P.ear); set(g, 5, earY + 1, P.earIn);
    rect(g, 17, earY, 2, 3, P.ear); set(g, 17, earY + 1, P.earIn);

    // 3. Plump, squishy bean body with soft belly patch & shading
    rect(g, 8, top, 8, 1, P.body);
    rect(g, 6, top + 1, 12, 1, P.body);
    rect(g, 5, top + 2, 14, 8 - sq, P.body);
    rect(g, 6, top + 10 - sq, 12, 2, P.body);
    rect(g, 8, top + 12 - sq, 8, 1, P.dark);
    // Soft upper highlight & cute pale cream/mint belly
    rect(g, 7, top + 1, 5, 1, P.light);
    rect(g, 6, top + 2, 2, 4, P.light);
    rect(g, 9, top + 8 - sq, 6, 3, P.belly);
    rect(g, 10, top + 7 - sq, 4, 1, P.belly);
    // Right/bottom gentle shading
    rect(g, 17, top + 5, 2, 5 - sq, P.dark);
    rect(g, 14, top + 11 - sq, 4, 1, P.dark);

    // 4. Expressive Construction / Miner Hard-Hat with glowing headlamp!
    rect(g, 8, top - 4, 8, 1, P.hat);
    rect(g, 6, top - 3, 12, 2, P.hat);
    rect(g, 8, top - 4, 3, 1, P.hatL);
    rect(g, 7, top - 3, 3, 1, P.hatL);
    // Hat brim (extends slightly forward on right!)
    rect(g, 5, top - 1, 15, 1, P.hatD);
    rect(g, 16, top - 2, 2, 1, P.lamp); // Cute glowing front headlamp!
    set(g, 17, top - 2, '#ffffff');

    // 5. Team Crest on top of helmet (bouncy clover sprout vs flickering flame!)
    const fl = o.flick ? 1 : 0;
    if (team === 0) {
      // Cute 2-leaf mossy clover sprout bobbing gently
      set(g, 11, top - 5, P.crestStem);
      set(g, 11 + fl, top - 6, P.crestStem);
      rect(g, 8 + fl, top - 7, 3, 2, P.crestA); set(g, 9 + fl, top - 7, P.crestB);
      rect(g, 12 + fl, top - 7, 3, 2, P.crestA); set(g, 13 + fl, top - 7, P.crestB);
    } else {
      // Flickering lively flame-tuft!
      rect(g, 10, top - 5, 4, 1, P.crestStem);
      rect(g, 10, top - 6, 4, 1, P.crestA);
      rect(g, 11 + (fl ? 0 : -1), top - 7, 2, 1, P.crestB);
      set(g, 11 + (fl ? 1 : -1), top - 8, P.crestStem);
    }

    // 6. Expressive stubby arms (with cute white gloves on Blocker!)
    const ay = top + 6 - sq;
    const armMap = {
      down:      [[4, ay], [4, ay + 1], [4, ay + 2], [19, ay], [19, ay + 1], [19, ay + 2]],
      swingF:    [[4, ay + 1], [3, ay + 2], [19, ay], [20, ay + 1]],
      swingB:    [[4, ay], [3, ay + 1], [19, ay + 1], [20, ay + 2]],
      up:        [[4, ay - 1], [3, ay - 2], [3, ay - 3], [19, ay - 1], [20, ay - 2], [20, ay - 3]],
      upWave:    [[4, ay - 1], [2, ay - 2], [2, ay - 4], [19, ay - 1], [21, ay - 2], [21, ay - 4]],
      headHold:  [[4, ay - 1], [4, ay - 2], [5, ay - 3], [19, ay - 1], [19, ay - 2], [18, ay - 3]],
      out:       [[4, ay], [3, ay], [2, ay], [19, ay], [20, ay], [21, ay]],
      front:     [[4, ay + 1], [19, ay], [20, ay], [21, ay]],
      frontHigh: [[4, ay + 1], [19, ay - 1], [20, ay - 2], [21, ay - 2]],
      frontLow:  [[4, ay + 1], [19, ay + 1], [20, ay + 2], [21, ay + 2]]
    };
    const arms = armMap[o.arms || 'down'];
    for (const [x, y] of arms) set(g, x, y, P.body);
    if (o.arms === 'out') {
      // Big cute white "STOP!" hands!
      rect(g, 1, ay - 2, 2, 3, GLOVE); set(g, 2, ay, GLOVED);
      rect(g, 21, ay - 2, 2, 3, GLOVE); set(g, 21, ay, GLOVED);
    }

    // 7. BIG ADORABLE FACE (facing right): big glossy sparkling eyes + rosy cheeks + snout/mouth!
    const ey = top + 3, face = o.face || 'normal';
    const bigEyes = (lookY = 0) => {
      // Left eye (back): 3x3 glossy rounded; Right eye (front): 3x3 glossy rounded
      rect(g, 8, ey, 3, 3, EYE); rect(g, 13, ey, 3, 3, EYE);
      rect(g, 9, ey + 1 + lookY, 2, 2, PUP); rect(g, 14, ey + 1 + lookY, 2, 2, PUP);
      set(g, 9, ey + lookY, GLINT); set(g, 14, ey + lookY, GLINT); // Sparkling anime catchlights!
    };
    // Rosy cheeks!
    rect(g, 6, ey + 3, 2, 1, P.blush);
    rect(g, 16, ey + 3, 2, 1, P.blush);

    if (face === 'normal') {
      bigEyes(0);
      // Cute happy smile (Embers gets a tiny cheeky smirk!)
      if (team === 0) { set(g, 11, ey + 4, MOUTH); set(g, 12, ey + 4, MOUTH); set(g, 13, ey + 3, MOUTH); }
      else { rect(g, 11, ey + 4, 3, 1, MOUTH); set(g, 14, ey + 3, MOUTH); set(g, 13, ey + 4, EYE); }
    } else if (face === 'blink') {
      // Adorable happy curved closed eyes!
      rect(g, 8, ey + 1, 3, 1, PUP); rect(g, 13, ey + 1, 3, 1, PUP);
      set(g, 11, ey + 4, MOUTH); set(g, 12, ey + 4, MOUTH); set(g, 13, ey + 3, MOUTH);
    } else if (face === 'focus') {
      bigEyes(0);
      // Determined brows + tiny cute tongue sticking out!
      rect(g, 8, ey - 1, 3, 1, PUP); rect(g, 13, ey - 1, 3, 1, PUP);
      rect(g, 11, ey + 4, 3, 1, MOUTH); set(g, 13, ey + 5, TONGUE);
    } else if (face === 'wide') {
      // Falling "O_O" saucer eyes!
      rect(g, 7, ey - 1, 4, 4, EYE); rect(g, 13, ey - 1, 4, 4, EYE);
      rect(g, 9, ey + 1, 2, 2, PUP); rect(g, 14, ey + 1, 2, 2, PUP);
      set(g, 8, ey, GLINT); set(g, 14, ey, GLINT);
      rect(g, 11, ey + 4, 2, 2, MOUTH);
    } else if (face === 'grin') {
      // Joyful ^ ^ eyes & huge cheerful grin!
      set(g, 8, ey + 1, PUP); set(g, 9, ey, PUP); set(g, 10, ey + 1, PUP);
      set(g, 13, ey + 1, PUP); set(g, 14, ey, PUP); set(g, 15, ey + 1, PUP);
      rect(g, 10, ey + 3, 5, 2, MOUTH); rect(g, 11, ey + 3, 3, 1, EYE); set(g, 12, ey + 4, TONGUE);
    } else if (face === 'angry') {
      // Cute puffed-out grumpy blocker brows!
      bigEyes(0);
      set(g, 8, ey - 1, PUP); set(g, 9, ey - 1, PUP); set(g, 10, ey, PUP);
      set(g, 13, ey, PUP); set(g, 14, ey - 1, PUP); set(g, 15, ey - 1, PUP);
      rect(g, 10, ey + 4, 4, 1, MOUTH);
    } else if (face === 'panic') {
      // Uh-oh bomb fuse panic!
      rect(g, 7, ey - 1, 4, 4, EYE); rect(g, 13, ey - 1, 4, 4, EYE);
      set(g, 9, ey + 1, PUP); set(g, 14, ey + 1, PUP);
      rect(g, 10, ey + 4, 4, 2, MOUTH); rect(g, 11, ey + 4, 2, 1, EYE);
    } else if (face === 'frozen') {
      bigEyes(0);
      rect(g, 10, ey + 4, 4, 1, '#e0f2fe'); set(g, 11, ey + 4, MOUTH); set(g, 13, ey + 4, MOUTH);
    }

    outline(g);
    return g;
  }

  function buildPose(team, pose, f) {
    let g;
    if (pose === 'walk') {
      const legsCycle = ['a', 'b', 'c', 'd', 'a', 'c'][f];
      const bob = (f === 1 || f === 3 || f === 5) ? 1 : 0;
      const squash = (f === 2 || f === 4) ? 1 : 0;
      g = paintCritter(team, {
        bob, squash, legs: legsCycle,
        arms: f % 2 === 0 ? 'swingF' : 'swingB',
        face: f === 4 ? 'blink' : 'normal',
        flick: f % 2
      });
    } else if (pose === 'fall') {
      g = paintCritter(team, { bob: 0, legs: f ? 'splay' : 'dangle', arms: f ? 'upWave' : 'up', face: 'wide', earsUp: true, flick: f });
    } else if (pose === 'chute') {
      g = paintCritter(team, { bob: 0, legs: f ? 'b' : 'dangle', arms: 'up', face: 'grin', flick: f });
    } else if (pose === 'dig') {
      const ang = [-1.95, -0.95, 0.05, 0.8][f];
      g = paintCritter(team, { bob: f === 3 ? 0 : 1, legs: 'a', arms: f < 2 ? 'frontHigh' : 'frontLow', face: 'focus', flick: f % 2 });
      pickaxe(g, 18.5, 13.5 + (f < 2 ? -2 : 1), ang);
      if (f === 3) {
        set(g, 22, 19, '#eab308', false); set(g, 23, 17, '#fef08a', false); set(g, 21, 21, '#a16207', false);
      }
    } else if (pose === 'build') {
      g = paintCritter(team, { bob: f % 2, legs: f % 2 ? 'stand' : 'c', arms: f < 2 ? 'front' : (f === 2 ? 'frontHigh' : 'frontLow'), face: 'focus', flick: f % 2 });
      if (f === 0) plank(g, 16, 12, 7);
      else if (f === 1) plank(g, 16, 16, 7);
      else {
        plank(g, 16, 20, 7);
        mallet(g, 18, 14, f === 2 ? -1.5 : 0.65);
        if (f === 3) { set(g, 22, 19, STAR, false); set(g, 20, 18, '#ffffff', false); }
      }
    } else if (pose === 'block') {
      g = paintCritter(team, { bob: 0, legs: 'wide', arms: 'out', face: 'angry', flick: f });
      if (f) { set(g, 0, 12, STAR, false); set(g, 23, 12, STAR, false); }
    } else if (pose === 'panic') {
      g = paintCritter(team, { bob: f, legs: f ? 'b' : 'a', arms: 'headHold', face: 'panic', earsUp: true, flick: f });
      set(g, 2, 10 - f, SWEAT, false); set(g, 2, 11 - f, SWEAT, false);
      set(g, 21, 9 + f, SWEAT, false); set(g, 21, 10 + f, SWEAT, false);
    } else if (pose === 'cheer') {
      g = paintCritter(team, { bob: f ? 2 : 0, legs: f ? 'hop' : 'stand', arms: f ? 'upWave' : 'up', face: 'grin', earsUp: Boolean(f), flick: f });
      if (f) { set(g, 3, 4, STAR, false); set(g, 20, 5, STAR, false); }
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

  function makeChute(team) {
    const W2 = 26, H2 = 16, cv = doc.createElement('canvas'); cv.width = W2; cv.height = H2;
    const c = cv.getContext('2d'), P = PAL[team];
    const rows = [[7, 18], [4, 21], [2, 23], [1, 24], [1, 24], [1, 24], [2, 23]];
    rows.forEach(([a, b2], y) => {
      for (let x = a; x <= b2; x++) {
        const stripe = Math.floor((x - 1) / 4) % 3;
        c.fillStyle = stripe === 0 ? P.canopyA : stripe === 1 ? P.canopyB : P.canopyC;
        c.fillRect(x, y + 1, 1, 1);
      }
    });
    // Dark outline top & scalloped bottom edge
    c.fillStyle = OUT; c.fillRect(7, 0, 12, 1);
    for (let x = 1; x <= 24; x += 4) c.fillRect(x, 7, 1, 1);
    // Suspension cords down to critter hands
    c.fillStyle = '#f8fafc';
    for (let y = 8; y < H2; y++) {
      const u = (y - 8) / (H2 - 9);
      c.fillRect(Math.round(3 + u * 5), y, 1, 1);
      c.fillRect(Math.round(22 - u * 5), y, 1, 1);
      if (y < H2 - 2) {
        c.fillRect(Math.round(10 + u * 2), y, 1, 1);
        c.fillRect(Math.round(15 - u * 2), y, 1, 1);
      }
    }
    return cv;
  }

  function makeBomb(f) {
    const cv = doc.createElement('canvas'); cv.width = 13; cv.height = 14;
    const c = cv.getContext('2d');
    const body = [[4, 4, 5], [3, 5, 7], [2, 6, 9], [2, 7, 9], [2, 8, 9], [2, 9, 9], [3, 10, 7], [4, 11, 5]];
    c.fillStyle = '#0f172a'; for (const [x, y, w] of body) c.fillRect(x, y, w, 1);
    c.fillStyle = '#334155'; c.fillRect(4, 5, 5, 5);
    c.fillStyle = '#94a3b8'; c.fillRect(4, 6, 2, 2); c.fillRect(5, 5, 1, 1);
    c.fillStyle = '#cbd5e1'; c.fillRect(5, 3, 3, 1); // cap
    c.fillStyle = '#d97706'; c.fillRect(6, 2, 1, 1); c.fillRect(7, 1, 1, 1); // fuse
    // Big sparkling cartoon star spark!
    c.fillStyle = f ? '#fde047' : '#f97316';
    c.fillRect(8, 0, 2, 2); c.fillRect(f ? 10 : 7, f ? 1 : 0, 2, 1); c.fillRect(9, 2, 1, 1);
    c.fillStyle = '#ffffff'; c.fillRect(8, 1, 1, 1);
    return cv;
  }

  function makeIce() {
    const cv = doc.createElement('canvas'); cv.width = 20; cv.height = 22;
    const c = cv.getContext('2d');
    c.fillStyle = 'rgba(186,230,253,0.48)'; c.fillRect(1, 1, 18, 20);
    c.fillStyle = '#e0f2fe'; c.fillRect(1, 0, 18, 1); c.fillRect(0, 1, 1, 20); c.fillRect(19, 1, 1, 20); c.fillRect(1, 21, 18, 1);
    c.fillStyle = '#ffffff'; c.fillRect(3, 2, 2, 5); c.fillRect(5, 2, 3, 2); c.fillRect(15, 15, 2, 3);
    c.fillStyle = 'rgba(56,189,248,0.55)'; c.fillRect(12, 4, 2, 2); c.fillRect(3, 16, 2, 2);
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
    const speed = pose === 'dig' ? 7.5 : pose === 'build' ? 5.5 : pose === 'walk' ? 7.2 : pose === 'panic' ? 9 : pose === 'cheer' ? 5 : 3;
    return Math.floor(t * speed + (id || 0) * 0.43) % n;
  }

  function poseFor(state, hasChute, bombTimer, frozenTimer) {
    if (typeof state === 'number') state = ['walk', 'fall', 'dig', 'build', 'block'][state] || 'walk';
    if (frozenTimer > 0) return 'frozen';
    if (state === 'fall') return hasChute ? 'chute' : (bombTimer > 0 ? 'panic' : 'fall');
    if (bombTimer > 0 && state !== 'block') return 'panic';
    return FRAMES[state] ? state : 'walk';
  }

  // Draw a crisp 24x24 pixel-art burrow critter. Default scale = 0.85 (~20px tall on 360x640 portrait!).
  function drawCritter(ctx, team, x, y, dir, state, t, opts = {}) {
    const pose = poseFor(state, opts.hasChute, opts.bombTimer || 0, opts.frozenTimer || 0);
    const f = frameOf(pose, t, opts.id);
    const s = opts.scale || 0.88;
    const prevSmooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    const sway = pose === 'chute' ? Math.round(Math.sin(t * 3 + (opts.id || 0)) * 1.5) : 0;
    const shiver = pose === 'panic' ? (f ? 1 : -1) * 0.6 : 0;
    const bx = Math.round(x - 12 * s) + sway + shiver, by = Math.round(y - 23 * s);
    if (pose === 'chute') ctx.drawImage(chutes[team], Math.round(bx - 1 * s), Math.round(by - 12 * s), Math.round(26 * s), Math.round(16 * s));
    ctx.drawImage(cache[team + pose + f + (dir < 0 ? 'L' : 'R')], bx, by, Math.round(24 * s), Math.round(24 * s));
    if (pose === 'frozen') ctx.drawImage(ice, Math.round(bx + 2 * s), Math.round(by + 1 * s), Math.round(20 * s), Math.round(22 * s));
    if ((opts.bombTimer || 0) > 0) {
      const bf = Math.floor(t * 12) % 2;
      ctx.drawImage(bombs[bf], Math.round(bx + 5.5 * s), Math.round(by - 11 * s), Math.round(13 * s), Math.round(14 * s));
      const secs = Math.max(1, Math.ceil(opts.bombTimer / (opts.tickHz || 30)));
      ctx.font = `bold ${Math.round(8.5 * s)}px monospace`; ctx.textAlign = 'center';
      ctx.lineWidth = 2.4; ctx.strokeStyle = OUT; ctx.strokeText(String(secs), bx + 12 * s, by - 12 * s);
      ctx.fillStyle = secs <= 1 ? '#ef4444' : '#fde047'; ctx.fillText(String(secs), bx + 12 * s, by - 12 * s);
    }
    ctx.imageSmoothingEnabled = prevSmooth;
    return pose;
  }

  // Cozy Timber-Framed Spawn Burrow with hanging lantern & waving team pennant!
  function drawSpawnBurrow(ctx, x, y, team, dir, t, wind = 0, label = '') {
    const P = PAL[team];
    ctx.save();
    // Wooden burrow frame & grassy/fiery roof cap
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x - 12, y - 16, 24, 21);
    ctx.fillStyle = '#5c361c';
    ctx.fillRect(x - 14, y - 18, 28, 4);
    ctx.fillRect(x - 14, y - 16, 3, 21);
    ctx.fillRect(x + 11, y - 16, 3, 21);
    // Roof turf / ember cap
    ctx.fillStyle = P.roof;
    ctx.beginPath(); ctx.ellipse(x, y - 18, 15, 5, 0, Math.PI, 0); ctx.fill();
    // Little fluttering pennant flag on the roof
    const wave = Math.sin(t * 5 + team) * 2 + wind * 4;
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x + (dir > 0 ? -9 : 9), y - 21); ctx.lineTo(x + (dir > 0 ? -9 : 9), y - 31); ctx.stroke();
    ctx.fillStyle = P.flag;
    ctx.beginPath();
    const fx = x + (dir > 0 ? -9 : 9);
    ctx.moveTo(fx, y - 31); ctx.lineTo(fx + dir * 10 + wave * 0.4, y - 28 + Math.sin(t * 6) * 1); ctx.lineTo(fx, y - 25); ctx.closePath(); ctx.fill();
    // Warm swinging lantern inside doorway
    const lx = x + Math.sin(t * 3 + wind) * 1.4, ly = y - 12;
    ctx.fillStyle = 'rgba(254,240,138,0.35)'; ctx.beginPath(); ctx.arc(lx, ly, 5, 0, 6.28); ctx.fill();
    ctx.fillStyle = '#fef08a'; ctx.fillRect(lx - 1.5, ly - 1.5, 3, 3);
    // Direction sign
    ctx.fillStyle = P.light; ctx.font = 'bold 7.5px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(dir > 0 ? '►' : '◄', x, y + 1);
    if (label) {
      ctx.font = 'bold 6.8px sans-serif'; ctx.strokeStyle = 'rgba(8,13,24,0.9)'; ctx.lineWidth = 2.4;
      ctx.strokeText(label, x, y - 34); ctx.fillStyle = P.light; ctx.fillText(label, x, y - 34);
    }
    ctx.restore();
  }

  // Adorable Hobbit-Style Goal Burrow Home with glowing hearth, chimney smoke & flowers/embers!
  function drawGoalBurrow(ctx, x, y, team, t, wind = 0, label = '') {
    const P = PAL[team];
    ctx.save();
    // Cozy warm aura
    const rg = ctx.createRadialGradient(x, y - 2, 3, x, y - 2, 26);
    rg.addColorStop(0, P.glow); rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y - 2, 26, 0, 6.28); ctx.fill();

    // Little stone chimney puffing cute rising smoke rings!
    const chX = x + (team === 0 ? 10 : -10), chY = y - 19;
    ctx.fillStyle = '#64748b'; ctx.fillRect(chX - 3, chY - 5, 6, 9);
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(chX - 4, chY - 6, 8, 2);
    for (let k = 0; k < 3; k++) {
      const p = (t * 0.45 + k * 0.33) % 1;
      const sx = chX + wind * p * 16 + Math.sin(t * 2 + k) * 2;
      const sy = chY - 7 - p * 16;
      ctx.fillStyle = `rgba(241,245,249,${(1 - p) * 0.65})`;
      ctx.beginPath(); ctx.arc(sx, sy, 2 + p * 2.4, 0, 6.28); ctx.fill();
    }

    // Mound body + mossy/volcanic roof dome
    ctx.fillStyle = '#6b4226';
    ctx.beginPath(); ctx.arc(x, y + 6, 17, Math.PI, 0); ctx.lineTo(x + 17, y + 12); ctx.lineTo(x - 17, y + 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = P.roof;
    ctx.beginPath(); ctx.arc(x, y + 3, 17.5, Math.PI * 1.05, Math.PI * 1.95); ctx.lineTo(x + 15, y - 2); ctx.quadraticCurveTo(x, y - 9, x - 15, y - 2); ctx.closePath(); ctx.fill();

    // Round wooden hobbit door arch + warm glowing hearth inside!
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(x, y + 1, 10.5, Math.PI, 0); ctx.lineTo(x + 10.5, y + 12); ctx.lineTo(x - 10.5, y + 12); ctx.closePath(); ctx.fill();
    const hg = ctx.createRadialGradient(x, y + 4, 1, x, y + 4, 11);
    hg.addColorStop(0, '#fef08a'); hg.addColorStop(0.55, P.body); hg.addColorStop(1, '#0f172a');
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.arc(x, y + 2, 8.5, Math.PI, 0); ctx.lineTo(x + 8.5, y + 12); ctx.lineTo(x - 8.5, y + 12); ctx.closePath(); ctx.fill();

    // Timber arch border + studs
    ctx.strokeStyle = '#d97706'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(x, y + 1, 10.5, Math.PI, 0); ctx.lineTo(x + 10.5, y + 12); ctx.moveTo(x - 10.5, y + 1); ctx.lineTo(x - 10.5, y + 12); ctx.stroke();

    // Cute doorstep flower (Mosskins) or ember crystal (Embers)
    ctx.fillStyle = P.crestA; ctx.fillRect(x - 15, y + 9, 3, 3);
    ctx.fillStyle = P.crestB; ctx.fillRect(x + 12, y + 9, 3, 3);

    if (label) {
      ctx.font = 'bold 6.8px sans-serif'; ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(8,13,24,0.92)'; ctx.lineWidth = 2.4;
      ctx.strokeText(label, x, y - 28); ctx.fillStyle = P.light; ctx.fillText(label, x, y - 28);
    }
    ctx.restore();
  }

  function spawnExplosion(list, x, y, rock) {
    const dirt = rock ? ['#94a3b8', '#64748b', '#cbd5e1', '#fb923c', '#fef08a'] : ['#8b5a2b', '#a16207', '#78350f', '#fb923c', '#fef08a'];
    list.push({ ring: true, x, y, r: 3, life: 14, maxLife: 14 });
    for (let k = 0; k < 28; k++) {
      const a = Math.random() * 6.283, sp = 1.2 + Math.random() * 3.8;
      list.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.3, life: 26 + (Math.random() * 18 | 0), maxLife: 44, size: 1.5 + (Math.random() * 3 | 0), color: dirt[k % dirt.length], grav: 0.16 });
    }
    for (let k = 0; k < 8; k++) list.push({ x: x + (Math.random() - 0.5) * 10, y: y + (Math.random() - 0.5) * 6, vx: (Math.random() - 0.5) * 0.6, vy: -0.35 - Math.random() * 0.5, life: 40, maxLife: 40, size: 3 + (Math.random() * 3 | 0), color: 'rgba(148,163,184,0.75)', grav: -0.004, smoke: true });
  }

  function drawParticles(ctx, list) {
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      p.life--;
      if (p.ring) {
        p.r += 2.2; const a = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = `rgba(254,240,138,${a})`;
        for (let k = 0; k < 18; k++) { const an = k / 18 * 6.283; ctx.fillRect(Math.round(p.x + Math.cos(an) * p.r) - 1, Math.round(p.y + Math.sin(an) * p.r) - 1, 2, 2); }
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

  return { drawCritter, drawSpawnBurrow, drawGoalBurrow, poseFor, frameOf, spawnExplosion, drawParticles, FRAMES };
}
// SPRITES-END
export { createCritterSprites };
