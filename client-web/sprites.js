// Burrow Brawl — 21st-Century HD Illustrated Characters, Sweeping Action FX & Cozy Hobbit Burrows
// Retro arcade charm (bold dark ink outlines, vibrant palettes, snappy squash-and-stretch)
// upgraded with smooth HD vector illustration, radial shading, rim-lighting, glossy blinking eyes,
// sweeping pickaxe motion arcs, sizzling cartoon bombs, and multi-layered comic explosions!
// SPRITES-BEGIN
function createCritterSprites(doc) {
  const PAL = [
    // Team 0: Mosskins — Plump Mint-Teal Forest Miners with Golden Hard-Hat, Cyan Headlamp & Clover Sprout
    {
      bodyDark: '#0f766e', bodyMid: '#14b8a6', bodyLight: '#5eead4', belly: '#ccfbf1',
      earOuter: '#14b8a6', earInner: '#fda4af', blush: 'rgba(251, 113, 133, 0.58)',
      hatTop: '#fef08a', hatMid: '#facc15', hatDark: '#ca8a04', hatRim: '#a16207',
      lampCore: '#ffffff', lampGlow: 'rgba(125, 211, 252, 0.55)',
      crestStem: '#15803d', crestA: '#22c55e', crestB: '#86efac',
      bootDark: '#3f2212', bootMid: '#6b3a1e', bootHi: '#9a5b32',
      canopy: ['#22c55e', '#fef9c3', '#14b8a6'],
      roofA: '#4ade80', roofB: '#15803d', flag: '#2dd4bf', glow: 'rgba(45, 212, 191, 0.62)',
      iris: '#0f172a', accent: '#5eead4', spark: '#fef08a'
    },
    // Team 1: Embers — Plump Fiery Tangerine Magma Miners with Slate-Gold Helmet, Amber Headlamp & Flame Plume
    {
      bodyDark: '#b91c1c', bodyMid: '#f97316', bodyLight: '#fdba74', belly: '#ffedd5',
      earOuter: '#ea580c', earInner: '#fecdd3', blush: 'rgba(244, 63, 94, 0.55)',
      hatTop: '#64748b', hatMid: '#334155', hatDark: '#1e293b', hatRim: '#facc15',
      lampCore: '#fef9c3', lampGlow: 'rgba(251, 191, 36, 0.62)',
      crestStem: '#dc2626', crestA: '#f97316', crestB: '#fef08a',
      bootDark: '#1e293b', bootMid: '#475569', bootHi: '#94a3b8',
      canopy: ['#fb7185', '#fff7ed', '#f97316'],
      roofA: '#fb923c', roofB: '#9a3412', flag: '#fb923c', glow: 'rgba(251, 146, 60, 0.62)',
      iris: '#1e1b4b', accent: '#fdba74', spark: '#fde047'
    },
    // Team 2: Frosties — Plump Ice-Blue Snow Miners with White Explorer Hat & Crystal Snowflake Crest!
    {
      bodyDark: '#0369a1', bodyMid: '#38bdf8', bodyLight: '#bae6fd', belly: '#f0f9ff',
      earOuter: '#0ea5e9', earInner: '#fbcfe8', blush: 'rgba(244, 114, 182, 0.55)',
      hatTop: '#ffffff', hatMid: '#e0f2fe', hatDark: '#7dd3fc', hatRim: '#0284c7',
      lampCore: '#ffffff', lampGlow: 'rgba(186, 230, 253, 0.65)',
      crestStem: '#0284c7', crestA: '#e0f2fe', crestB: '#ffffff',
      bootDark: '#1e3a8a', bootMid: '#3b82f6', bootHi: '#93c5fd',
      canopy: ['#38bdf8', '#f0f9ff', '#0284c7'],
      roofA: '#7dd3fc', roofB: '#0369a1', flag: '#38bdf8', glow: 'rgba(56, 189, 248, 0.62)',
      iris: '#0c4a6e', accent: '#7dd3fc', spark: '#e0f2fe'
    },
    // Team 3: Volts — Plump Electric Violet Miners with Cyber-Gold Helmet & Lightning Bolt Antenna!
    {
      bodyDark: '#6b21a8', bodyMid: '#a855f7', bodyLight: '#e9d5ff', belly: '#faf5ff',
      earOuter: '#9333ea', earInner: '#fde047', blush: 'rgba(244, 114, 182, 0.55)',
      hatTop: '#fde047', hatMid: '#7e22ce', hatDark: '#4c1d95', hatRim: '#facc15',
      lampCore: '#fef08a', lampGlow: 'rgba(250, 204, 21, 0.65)',
      crestStem: '#ca8a04', crestA: '#facc15', crestB: '#fef9c3',
      bootDark: '#3b0764', bootMid: '#6b21a8', bootHi: '#c084fc',
      canopy: ['#a855f7', '#fef9c3', '#ec4899'],
      roofA: '#c084fc', roofB: '#6b21a8', flag: '#c084fc', glow: 'rgba(192, 132, 252, 0.62)',
      iris: '#2e1065', accent: '#e9d5ff', spark: '#fef08a'
    }
  ];

  const INK = '#0b1020';
  const FRAMES = { walk: 6, fall: 2, chute: 2, dig: 4, build: 4, block: 2, panic: 2, cheer: 2, frozen: 1, drill: 2 };

  function poseFor(state, hasChute, bombTimer, frozenTimer) {
    if (typeof state === 'number') state = ['walk', 'fall', 'dig', 'build', 'block', 'drill'][state] || 'walk';
    if (frozenTimer > 0) return 'frozen';
    if (state === 'fall') return hasChute ? 'chute' : (bombTimer > 0 ? 'panic' : 'fall');
    if (bombTimer > 0 && state !== 'block') return 'panic';
    return FRAMES[state] ? state : 'walk';
  }

  function frameOf(pose, t, id) {
    const n = FRAMES[pose] || 1;
    const sp = pose === 'dig' ? 7 : pose === 'build' ? 5 : pose === 'walk' ? 7 : pose === 'panic' ? 9 : 4;
    return Math.floor(t * sp + (id || 0) * 0.43) % n;
  }

  // Helper: smooth capsule / rounded pill
  function pill(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  // Draw a gleaming 21st-century curved steel pickaxe with swoosh arc & impact sparks!
  function drawPickaxe(ctx, swingPhase, t) {
    // Dramatic overhead wind-up (-1.85 rad) -> blazing fast power smash (+0.95 rad)!
    const eased = swingPhase < 0.38
      ? -1.85 + (swingPhase / 0.38) * 0.25
      : -1.60 + Math.pow((swingPhase - 0.38) / 0.62, 1.65) * 2.55;

    ctx.save();
    ctx.translate(5.0, -7.2);

    // Big vibrant golden-white crescent motion-blur swoosh across the swing!
    if (swingPhase > 0.42 && swingPhase < 0.98) {
      const alpha = Math.sin(((swingPhase - 0.42) / 0.56) * Math.PI) * 0.85;
      ctx.save();
      ctx.strokeStyle = `rgba(254, 240, 138, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 5.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, 14.5, eased - 1.25, eased + 0.08);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255, 255, 255, ${(alpha * 0.9).toFixed(2)})`;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, 15.2, eased - 0.85, eased + 0.1);
      ctx.stroke();
      ctx.restore();
    }

    ctx.rotate(eased);

    // Bold wooden handle with warm highlight & ink outline
    ctx.fillStyle = '#a16207';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    pill(ctx, -1.5, -1.35, 15.5, 2.7, 1.2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0.5, -0.8, 11.2, 0.9);

    // Gleaming oversized curved steel pickaxe blade!
    const hg = ctx.createLinearGradient(10, -9, 16, 9);
    hg.addColorStop(0, '#ffffff');
    hg.addColorStop(0.45, '#cbd5e1');
    hg.addColorStop(1, '#475569');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(12.8, -1.8);
    ctx.quadraticCurveTo(16.0, -6.2, 10.6, -9.6);
    ctx.quadraticCurveTo(12.2, -4.2, 10.4, -1.6);
    ctx.lineTo(10.4, 1.6);
    ctx.quadraticCurveTo(12.2, 4.2, 10.6, 9.6);
    ctx.quadraticCurveTo(16.0, 6.2, 12.8, 1.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Metallic collar & shiny tip glint
    ctx.fillStyle = '#334155';
    ctx.fillRect(10.2, -2.1, 3.0, 4.2);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(12.9, -5.6, 1.2, 0, 6.28); ctx.fill();
    ctx.restore();

    // Crisp impact sparks & flying dirt clods right on strike!
    if (swingPhase > 0.78) {
      const sp = (swingPhase - 0.78) / 0.22;
      ctx.save();
      for (let k = 0; k < 4; k++) {
        const ang = -0.9 + k * 0.55 + Math.sin(t * 9 + k) * 0.15;
        const dist = 3 + sp * 7;
        const sx = 12.5 + Math.cos(ang) * dist;
        const sy = -2.2 + Math.sin(ang) * dist;
        ctx.fillStyle = k % 2 === 0 ? '#fef08a' : '#d97706';
        ctx.globalAlpha = 1 - sp;
        ctx.beginPath(); ctx.arc(sx, sy, 1.6 - sp * 0.8, 0, 6.28); ctx.fill();
      }
      ctx.restore();
    }
  }

  // Draw a wooden stair plank & animated carpenter mallet with star spark!
  function drawBuilderTools(ctx, cycle) {
    // cycle 0..1: lift plank -> hammer slam -> nail sparkle!
    const plankY = cycle < 0.35 ? -6.5 + (cycle / 0.35) * 4.5 : -2.0;
    ctx.save();
    // Wooden plank
    const pg = ctx.createLinearGradient(5, plankY, 5, plankY + 3.2);
    pg.addColorStop(0, '#f59e0b');
    pg.addColorStop(1, '#92400e');
    ctx.fillStyle = pg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    pill(ctx, 5.2, plankY, 10.5, 3.2, 1.0);
    ctx.fill(); ctx.stroke();

    // Swinging carpenter mallet
    const hitAng = cycle < 0.5 ? -1.4 : -1.4 + Math.sin(((cycle - 0.5) / 0.5) * Math.PI) * 2.15;
    ctx.translate(4.5, -7.2);
    ctx.rotate(hitAng);
    ctx.fillStyle = '#b45309';
    pill(ctx, -1, -1, 8.5, 2, 0.8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    pill(ctx, 5.5, -3.2, 3.8, 6.4, 1.2); ctx.fill(); ctx.stroke();
    ctx.restore();

    // Golden nail sparkle at peak hit!
    if (cycle > 0.68 && cycle < 0.92) {
      const a = 1 - Math.abs(cycle - 0.8) / 0.12;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = '#fef08a';
      ctx.translate(11.5, -2.5);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? 4.2 : 1.4, an = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(Math.cos(an) * r, Math.sin(an) * r);
        else ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r);
      }
      ctx.closePath(); ctx.fill();
      for (let k = 0; k < 3; k++) {
        ctx.fillStyle = k % 2 ? '#f59e0b' : '#fde68a';
        ctx.fillRect(2 + k * 2.5, -3 - k * 1.4, 2.0, 1.2);
      }
      ctx.restore();
    }
  }

  // Spinning HD Tungsten Mega Drill boring straight down through Dirt & Granite Rock!
  function drawMegaDrill(ctx, t) {
    const vib = Math.sin(t * 68) * 1.1;
    ctx.save();
    ctx.translate(0.5 + vib, -3.5);
    const hg = ctx.createLinearGradient(-6, -4, 6, 2);
    hg.addColorStop(0, '#fde047'); hg.addColorStop(0.5, '#f59e0b'); hg.addColorStop(1, '#92400e');
    ctx.fillStyle = hg; ctx.strokeStyle = INK; ctx.lineWidth = 1.3;
    pill(ctx, -6.5, -4.5, 13, 3.2, 1.2); ctx.fill(); ctx.stroke();
    pill(ctx, -4.2, -2.2, 8.4, 5.2, 1.5); ctx.fill(); ctx.stroke();
    const cg = ctx.createLinearGradient(-4, 3, 4, 12);
    cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.5, '#94a3b8'); cg.addColorStop(1, '#334155');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.moveTo(-3.8, 3.0); ctx.lineTo(3.8, 3.0); ctx.lineTo(0, 12.2); ctx.closePath();
    ctx.fill(); ctx.stroke();
    const off = (t * 24) % 3;
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.15;
    for (let y = 3.5 + off; y < 11.2; y += 2.8) {
      const hw = Math.max(0.5, (1 - (y - 3) / 9.4) * 3.4);
      ctx.beginPath(); ctx.moveTo(-hw, y); ctx.lineTo(hw, y + 1.0); ctx.stroke();
    }
    for (let k = 0; k < 5; k++) {
      const sp = (t * 9 + k * 0.21) % 1;
      const ang = -Math.PI * 0.85 + k * 0.42;
      const sx = Math.cos(ang) * (3 + sp * 9), sy = 10.5 + Math.sin(ang) * (2 + sp * 6);
      ctx.fillStyle = k % 2 === 0 ? '#7dd3fc' : '#fef08a';
      ctx.globalAlpha = 1 - sp;
      ctx.beginPath(); ctx.arc(sx, sy, 1.5 - sp * 0.8, 0, 6.28); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // Draw a lush billowing scalloped parachute canopy with wind tilt!
  function drawParachute(ctx, P, t, sway) {
    ctx.save();
    ctx.translate(0, -21.5);
    ctx.rotate(sway * 0.06);

    // Suspension harness cords down to critter hands
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-13.5, -2); ctx.lineTo(-5.5, 10);
    ctx.moveTo(-4.8, -2);  ctx.lineTo(-3.2, 10);
    ctx.moveTo(4.8, -2);   ctx.lineTo(3.2, 10);
    ctx.moveTo(13.5, -2);  ctx.lineTo(5.5, 10);
    ctx.stroke();

    // Smooth billowing rounded dome path with gentle scalloped bottom edge!
    const domePath = () => {
      ctx.beginPath();
      ctx.arc(0, -2, 15.2, Math.PI, 0);
      ctx.quadraticCurveTo(10.2, -5.2, 5.2, -2);
      ctx.quadraticCurveTo(0, -5.2, -5.2, -2);
      ctx.quadraticCurveTo(-10.2, -5.2, -15.2, -2);
      ctx.closePath();
    };

    // Clip colorful fabric panels cleanly inside the rounded dome!
    ctx.save();
    domePath();
    ctx.clip();
    ctx.fillStyle = P.canopy[0];
    ctx.fillRect(-16, -18, 32, 18);
    // Curved center & mid stripes
    ctx.fillStyle = P.canopy[1];
    ctx.beginPath(); ctx.ellipse(-5.2, -4, 4.6, 16, 0.14, 0, 6.28); ctx.fill();
    ctx.beginPath(); ctx.ellipse(5.2, -4, 4.6, 16, -0.14, 0, 6.28); ctx.fill();
    ctx.fillStyle = P.canopy[2];
    ctx.beginPath(); ctx.ellipse(0, -4, 4.4, 16, 0, 0, 6.28); ctx.fill();
    // Soft underside canopy shade + top sunlit sheen
    const sg = ctx.createLinearGradient(0, -18, 0, -2);
    sg.addColorStop(0, 'rgba(255,255,255,0.34)');
    sg.addColorStop(0.55, 'rgba(255,255,255,0)');
    sg.addColorStop(1, 'rgba(11,16,32,0.28)');
    ctx.fillStyle = sg; ctx.fillRect(-16, -18, 32, 18);
    ctx.restore();

    // Crisp outer dome ink outline + curved rib seams
    domePath();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.45; ctx.stroke();
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, -17.2); ctx.quadraticCurveTo(-6.2, -10, -5.2, -2);
    ctx.moveTo(0, -17.2); ctx.quadraticCurveTo(6.2, -10, 5.2, -2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
    const wWave = Math.sin(t * 9) * 2.2;
    ctx.beginPath();
    ctx.moveTo(-15.2, -2); ctx.quadraticCurveTo(-18.5, -5 + wWave, -21, -2 - wWave);
    ctx.moveTo(15.2, -2);  ctx.quadraticCurveTo(18.5, -5 - wWave, 21, -2 + wWave);
    ctx.stroke();
    ctx.restore();
  }

  // Draw a glossy cartoon bomb with sparking fuse & pulsing countdown badge!
  function drawOverheadBomb(ctx, t, bombTimer, tickHz) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 22);
    const secs = Math.max(1, Math.ceil(bombTimer / (tickHz || 30)));
    ctx.save();
    ctx.translate(0, -26.5);

    // Pulsing danger glow aura
    const ag = ctx.createRadialGradient(0, 0, 2, 0, 0, 13 + pulse * 3);
    ag.addColorStop(0, secs <= 1 ? 'rgba(239,68,68,0.68)' : 'rgba(251,146,60,0.45)');
    ag.addColorStop(1, 'rgba(239,68,68,0)');
    ctx.fillStyle = ag; ctx.beginPath(); ctx.arc(0, 0, 15, 0, 6.28); ctx.fill();

    // Sizzling curved braided rope fuse
    ctx.strokeStyle = '#d97706'; ctx.lineWidth = 2.0; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.quadraticCurveTo(3.5, -11.5, 7.2 + Math.sin(t * 18) * 1.2, -9.5 + Math.cos(t * 15) * 1.0);
    ctx.stroke();

    // Animated sizzling star-spark at fuse tip!
    const fx = 7.2 + Math.sin(t * 18) * 1.2, fy = -9.5 + Math.cos(t * 15) * 1.0;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(t * 14);
    ctx.fillStyle = pulse > 0.5 ? '#fef08a' : '#fb923c';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? (3.8 + pulse * 1.4) : 1.3, an = (i * Math.PI) / 4;
      if (i === 0) ctx.moveTo(Math.cos(an) * r, Math.sin(an) * r);
      else ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, 1.3, 0, 6.28); ctx.fill();
    ctx.restore();

    // Brass fuse collar
    ctx.fillStyle = '#94a3b8'; ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
    pill(ctx, -2.6, -7.2, 5.2, 2.6, 0.8); ctx.fill(); ctx.stroke();

    // Glossy metallic iron bomb sphere (flashes red-hot on last second!)
    const bg = ctx.createRadialGradient(-2.4, -2.4, 1, 0, 0, 6.8);
    if (secs <= 1 && pulse > 0.55) {
      bg.addColorStop(0, '#fca5a5'); bg.addColorStop(0.45, '#dc2626'); bg.addColorStop(1, '#450a0a');
    } else {
      bg.addColorStop(0, '#64748b'); bg.addColorStop(0.45, '#1e293b'); bg.addColorStop(1, '#020617');
    }
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.arc(0, 0, 6.4, 0, 6.28); ctx.fill(); ctx.stroke();
    // Crisp curved specular shine
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(-2.3, -2.2, 2.0, 1.1, -0.65, 0, 6.28); ctx.fill();

    // Bold countdown number right on the bomb face!
    ctx.font = '900 8.5px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 2.4; ctx.strokeStyle = INK;
    ctx.strokeText(String(secs), 0, 0.8);
    ctx.fillStyle = secs <= 1 ? '#fef08a' : '#fde047';
    ctx.fillText(String(secs), 0, 0.8);
    ctx.restore();
  }

  // Main 21st-century HD Character Renderer!
  // Feet sit cleanly at (x, y); logical character height ~19px * scale.
  function drawCritter(ctx, team, x, y, dir, state, t, opts = {}) {
    const P = PAL[team] || PAL[0];
    const pose = poseFor(state, opts.hasChute, opts.bombTimer || 0, opts.frozenTimer || 0);
    const id = opts.id || 0;
    const s = opts.scale || 0.86;
    const isTurbo = (opts.turboTimer || 0) > 0;
    const phase = t * (isTurbo ? 13.5 : 7.8) + id * 1.37;
    const facing = dir < 0 ? -1 : 1;

    // Natural smooth squash-and-stretch + bouncy waddle!
    let bob = 0, sx = 1, sy = 1, tilt = 0, sway = 0, shiver = 0;
    if (pose === 'walk') {
      const hop = Math.abs(Math.sin(phase));
      bob = hop * 2.1;
      sx = 1 + (0.5 - hop) * 0.1;
      sy = 1 - (0.5 - hop) * 0.1;
      tilt = Math.sin(phase) * 0.06;
    } else if (pose === 'cheer') {
      const hop = Math.abs(Math.sin(t * 7 + id));
      bob = hop * 4.2;
      sx = 1 - hop * 0.08;
      sy = 1 + hop * 0.1;
    } else if (pose === 'panic') {
      shiver = Math.sin(t * 48 + id) * 1.1;
      bob = Math.abs(Math.sin(t * 14 + id)) * 1.5;
    } else if (pose === 'chute') {
      sway = Math.sin(t * 3.2 + id) * 2.6;
      tilt = sway * 0.035;
    } else if (pose === 'dig') {
      const dc = (t * 2.5 + id * 0.3) % 1;
      tilt = dc > 0.55 ? 0.16 : -0.1; // leans back on windup, lunges into strike!
      sx = dc > 0.78 ? 1.08 : 1;
      sy = dc > 0.78 ? 0.93 : 1;
    } else if (pose === 'drill') {
      shiver = Math.sin(t * 64 + id) * 1.1;
      bob = Math.abs(Math.sin(t * 32 + id)) * 1.2;
    } else if (pose === 'block') {
      sx = 1.08; sy = 0.95;
    }

    ctx.save();
    ctx.translate(x + sway + shiver, y);
    ctx.scale(s, s);

    // Parachute canopy behind/above character (not flipped horizontally so stripes stay consistent)
    if (pose === 'chute') drawParachute(ctx, P, t, sway);

    // Golden Haste speed-streak lines trailing behind boosted critters!
    if (isTurbo) {
      ctx.save();
      const tg = ctx.createRadialGradient(0, -10, 2, 0, -10, 15);
      tg.addColorStop(0, 'rgba(254, 240, 138, 0.45)'); tg.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = tg; ctx.beginPath(); ctx.arc(0, -10, 15, 0, 6.28); ctx.fill();
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      const trailDir = -facing;
      for (let k = 0; k < 3; k++) {
        const yOff = -4 - k * 5.2, len = 6 + ((t * 25 + k * 4) % 6);
        ctx.beginPath(); ctx.moveTo(trailDir * 8, yOff); ctx.lineTo(trailDir * (8 + len), yOff); ctx.stroke();
      }
      ctx.restore();
    }

    // Holographic Blocker neon energy shields with STOP chevrons!
    if (pose === 'block') {
      const bp = 0.5 + 0.5 * Math.sin(t * 9 + id);
      ctx.save();
      const col = (team === 0 ? `rgba(45,212,191,` : team === 1 ? `rgba(251,146,60,` : team === 2 ? `rgba(56,189,248,` : `rgba(192,132,252,`) + `${(0.48 + bp * 0.42).toFixed(2)})`;
      ctx.strokeStyle = col; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-13, -18); ctx.lineTo(-13, -1); ctx.moveTo(13, -18); ctx.lineTo(13, -1); ctx.stroke();
      ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-14.5, -12.5); ctx.lineTo(-16.8, -9.5); ctx.lineTo(-14.5, -6.5);
      ctx.moveTo(14.5, -12.5);  ctx.lineTo(16.8, -9.5);  ctx.lineTo(14.5, -6.5);
      ctx.stroke();
      ctx.restore();
    }

    // Apply facing mirror + bounce + squash-and-stretch!
    ctx.save();
    ctx.translate(0, -bob);
    ctx.rotate(tilt * facing);
    ctx.scale(facing * sx, sy);

    // 1. CUTE STUBBY ANIMATED BOOTS
    const stride = pose === 'walk' ? Math.sin(phase) : pose === 'panic' ? Math.sin(t * 16 + id) : 0;
    const drawBoot = (bx, by, rot) => {
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(rot);
      const bg = ctx.createLinearGradient(0, -3, 0, 2);
      bg.addColorStop(0, P.bootHi); bg.addColorStop(0.5, P.bootMid); bg.addColorStop(1, P.bootDark);
      ctx.fillStyle = bg; ctx.strokeStyle = INK; ctx.lineWidth = 1.3;
      pill(ctx, -3.0, -2.5, 6.2, 3.8, 1.8);
      ctx.fill(); ctx.stroke();
      ctx.restore();
    };
    if (pose === 'block') {
      drawBoot(-5.2, -1.2, -0.08); drawBoot(4.8, -1.2, 0.08);
    } else if (pose === 'fall' || pose === 'chute') {
      const kick = Math.sin(t * 12 + id) * 0.35;
      drawBoot(-3.4, -1.6, 0.3 + kick); drawBoot(3.2, -1.6, -0.25 - kick);
    } else {
      drawBoot(-3.2 - stride * 2.4, -1.2 - Math.max(0, -stride) * 1.4, -stride * 0.28);
      drawBoot(3.0 + stride * 2.4, -1.2 - Math.max(0, stride) * 1.4, stride * 0.28);
    }

    // 2. BACK ARM (behind body)
    ctx.fillStyle = P.bodyDark; ctx.strokeStyle = INK; ctx.lineWidth = 1.3;
    const backArmY = pose === 'fall' || pose === 'chute' || pose === 'cheer' ? -13.5 : pose === 'panic' ? -12.8 : -7.6;
    const backArmRot = pose === 'fall' ? -0.9 + Math.sin(t * 18 + id) * 0.45
      : pose === 'chute' ? -1.1
      : pose === 'cheer' ? -1.2 + Math.sin(t * 10 + id) * 0.25
      : pose === 'block' ? 0.0
      : -0.35 - stride * 0.45;
    ctx.save();
    ctx.translate(pose === 'block' ? -7.2 : -6.2, backArmY);
    ctx.rotate(backArmRot);
    pill(ctx, -3.5, -1.6, 4.8, 3.2, 1.5); ctx.fill(); ctx.stroke();
    if (pose === 'block') {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.arc(-4.2, 0, 2.5, 0, 6.28); ctx.fill(); ctx.stroke();
    }
    ctx.restore();

    // 3. CUTE FUZZY EARS (peeking gently out from under the helmet!)
    const earLift = (pose === 'fall' || pose === 'panic' || pose === 'cheer') ? -1.2 : 0;
    const drawEar = (ex, ey, rot) => {
      ctx.save(); ctx.translate(ex, ey + earLift); ctx.rotate(rot);
      ctx.fillStyle = P.earOuter; ctx.strokeStyle = INK; ctx.lineWidth = 1.3;
      ctx.beginPath();
      if (team === 0 || team === 2) ctx.ellipse(0, 0, 2.7, 2.9, 0, 0, 6.28); // Mosskin/Frosty cute round ear
      else { ctx.moveTo(-2.4, 2.2); ctx.quadraticCurveTo(0, -4.0, 2.6, 1.8); ctx.closePath(); } // Ember/Volt perky ear
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = P.earInner;
      ctx.beginPath(); ctx.arc(0, 0.4, 1.25, 0, 6.28); ctx.fill();
      ctx.restore();
    };
    drawEar(-7.0, -11.8, -0.35);
    drawEar(6.6, -11.8, 0.35);

    // 4. PLUMP SQUISHY CHIBI BODY (smooth 3D radial shading + cream belly patch + rim-light!)
    const bg = ctx.createRadialGradient(-2.8, -12.2, 1.2, 0, -8.5, 10.5);
    bg.addColorStop(0, P.bodyLight);
    bg.addColorStop(0.58, P.bodyMid);
    bg.addColorStop(1, P.bodyDark);
    ctx.fillStyle = bg; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, -9.6, 8.2, 7.6, 0, 0, 6.28);
    ctx.fill(); ctx.stroke();

    // Soft pale belly patch
    ctx.fillStyle = P.belly;
    ctx.beginPath();
    ctx.ellipse(1.2, -5.4, 4.8, 3.0, 0, 0, 6.28);
    ctx.fill();

    // 5. SUPER EXPRESSIVE 21st-CENTURY FACE (glossy sparkling eyes, smooth blinks, rosy cheeks!)
    const blinkWindow = (t * 0.65 + id * 0.37) % 1;
    const isBlinking = pose === 'walk' && blinkWindow > 0.94;
    const eyeY = -9.6;

    // Rosy glowing cheeks
    ctx.fillStyle = P.blush;
    ctx.beginPath(); ctx.ellipse(-2.8, eyeY + 2.7, 1.9, 1.05, 0, 0, 6.28); ctx.fill();
    ctx.beginPath(); ctx.ellipse(5.8, eyeY + 2.7, 1.8, 1.05, 0, 0, 6.28); ctx.fill();

    const drawGlossyEye = (ex, ey, r, lookX = 0.55, lookY = 0.2) => {
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 1.05;
      ctx.beginPath(); ctx.ellipse(ex, ey, r, r * 1.12, 0, 0, 6.28); ctx.fill(); ctx.stroke();
      ctx.fillStyle = P.iris;
      ctx.beginPath(); ctx.arc(ex + lookX, ey + lookY, r * 0.58, 0, 6.28); ctx.fill();
      // Dual anime sparkle catchlights!
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(ex + lookX - r * 0.28, ey + lookY - r * 0.32, r * 0.32, 0, 6.28); ctx.fill();
      ctx.beginPath(); ctx.arc(ex + lookX + r * 0.26, ey + lookY + r * 0.26, r * 0.14, 0, 6.28); ctx.fill();
    };

    if (pose === 'chute' || pose === 'cheer') {
      // Ecstatic ^ ^ happy curved eyes & beaming grin!
      ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(-0.8, eyeY + 0.8, 2.0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      ctx.beginPath(); ctx.arc(4.2, eyeY + 0.8, 2.0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      ctx.fillStyle = '#991b1b'; ctx.strokeStyle = INK; ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.arc(2.0, eyeY + 2.4, 2.4, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fb7185';
      ctx.beginPath(); ctx.arc(2.0, eyeY + 4.1, 1.2, Math.PI, 0); ctx.fill();
    } else if (isBlinking) {
      ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(-0.8, eyeY + 0.3, 1.8, 0.2, Math.PI - 0.2); ctx.stroke();
      ctx.beginPath(); ctx.arc(4.2, eyeY + 0.3, 1.8, 0.2, Math.PI - 0.2); ctx.stroke();
      ctx.beginPath(); ctx.arc(2.0, eyeY + 2.6, 1.6, 0.15, Math.PI - 0.15); ctx.stroke();
    } else if (pose === 'fall' || pose === 'panic') {
      // Comedic huge saucer eyes (O_O) & open "AAAAH!" mouth!
      drawGlossyEye(-0.8, eyeY - 0.3, 2.75, 0.25, 0);
      drawGlossyEye(4.2, eyeY - 0.3, 2.75, 0.25, 0);
      ctx.fillStyle = '#7f1d1d'; ctx.strokeStyle = INK; ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.ellipse(2.0, eyeY + 3.4, 2.1, 1.7, 0, 0, 6.28); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fb7185';
      ctx.beginPath(); ctx.arc(2.0, eyeY + 4.2, 1.0, Math.PI, 0); ctx.fill();
    } else {
      // Standard / Focus / Blocker / Frozen glossy eyes
      drawGlossyEye(-0.8, eyeY, 2.25, 0.55, 0.15);
      drawGlossyEye(4.2, eyeY, 2.25, 0.55, 0.15);

      if (pose === 'block' || pose === 'dig' || pose === 'build' || pose === 'drill' || team === 1 || team === 3) {
        // Expressive eyebrows!
        ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
        const angB = pose === 'block' ? 1.5 : pose === 'dig' || pose === 'build' ? 1.0 : 0.7;
        ctx.beginPath();
        ctx.moveTo(-3.0, eyeY - 2.9); ctx.lineTo(1.2, eyeY - 2.9 + angB);
        ctx.moveTo(6.4, eyeY - 2.9);  ctx.lineTo(2.4, eyeY - 2.9 + angB);
        ctx.stroke();
      }

      if (pose === 'dig' || pose === 'build' || pose === 'drill') {
        // Determined concentration mouth with cute pink tongue sticking out!
        ctx.strokeStyle = INK; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0.2, eyeY + 3.1); ctx.lineTo(3.8, eyeY + 2.9); ctx.stroke();
        ctx.fillStyle = '#fb7185'; ctx.strokeStyle = INK; ctx.lineWidth = 0.85;
        ctx.beginPath(); ctx.arc(3.0, eyeY + 3.7, 1.15, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (pose === 'block') {
        ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0.0, eyeY + 3.5); ctx.quadraticCurveTo(2.0, eyeY + 2.4, 4.0, eyeY + 3.5); ctx.stroke();
      } else if (pose === 'frozen') {
        ctx.fillStyle = '#e0f2fe'; ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
        pill(ctx, 0.0, eyeY + 2.4, 4.2, 1.8, 0.6); ctx.fill(); ctx.stroke();
      } else if (team === 0 || team === 2) {
        // Cute cheerful Mosskin smile!
        ctx.strokeStyle = INK; ctx.lineWidth = 1.35; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(2.0, eyeY + 2.3, 1.9, 0.15, Math.PI - 0.15); ctx.stroke();
      } else {
        // Cheeky Ember smirk with cute tiny fang!
        ctx.strokeStyle = INK; ctx.lineWidth = 1.35; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0.2, eyeY + 3.1); ctx.quadraticCurveTo(2.4, eyeY + 4.1, 4.5, eyeY + 2.2); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.moveTo(3.2, eyeY + 3.0); ctx.lineTo(3.8, eyeY + 4.3); ctx.lineTo(4.3, eyeY + 2.6); ctx.closePath(); ctx.fill();
      }
    }

    // 6. SLEEK ILLUSTRATED HARD-HAT / MINER HELMET + GLOWING HEADLAMP + TEAM CREST!
    const hatLift = pose === 'fall' ? -2.0 : 0;
    ctx.save();
    ctx.translate(0, -14.8 + hatLift);
    // Dome with smooth 3D gradient
    const hg = ctx.createLinearGradient(-5, -6, 5, 1);
    hg.addColorStop(0, P.hatTop); hg.addColorStop(0.55, P.hatMid); hg.addColorStop(1, P.hatDark);
    ctx.fillStyle = hg; ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0.4, 7.2, Math.PI, 0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Glossy helmet highlight reflection
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.beginPath(); ctx.ellipse(-2.5, -3.2, 2.6, 1.1, -0.45, 0, 6.28); ctx.fill();

    // Sleek forward brim
    ctx.fillStyle = P.hatRim;
    pill(ctx, -8.2, -0.6, 17.6, 2.6, 1.2);
    ctx.fill(); ctx.stroke();

    // Brass-rimmed glowing front miner headlamp tucked cleanly on the helmet forehead!
    ctx.fillStyle = P.lampGlow;
    ctx.beginPath(); ctx.arc(5.2, -2.8, 4.2, 0, 6.28); ctx.fill();
    ctx.fillStyle = '#94a3b8'; ctx.strokeStyle = INK; ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.ellipse(3.8, -2.8, 2.1, 2.3, 0.15, 0, 6.28); ctx.fill(); ctx.stroke();
    ctx.fillStyle = P.lampCore;
    ctx.beginPath(); ctx.ellipse(4.1, -2.8, 1.35, 1.55, 0.15, 0, 6.28); ctx.fill();

    // Signature Team Crest on top of helmet!
    if (team === 0) {
      // Bouncy 2-leaf clover sprout!
      const sw = Math.sin(t * 6 + id) * 0.24;
      ctx.save(); ctx.translate(0, -6.4); ctx.rotate(sw);
      ctx.strokeStyle = P.crestStem; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0.5); ctx.quadraticCurveTo(0.8, -2.2, 0, -4.2); ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = 1.1;
      ctx.fillStyle = P.crestA;
      ctx.beginPath(); ctx.ellipse(-2.8, -4.5, 3.0, 1.8, -0.4, 0, 6.28); ctx.fill(); ctx.stroke();
      ctx.fillStyle = P.crestB;
      ctx.beginPath(); ctx.ellipse(2.8, -4.5, 3.0, 1.8, 0.4, 0, 6.28); ctx.fill(); ctx.stroke();
      ctx.restore();
    } else if (team === 1) {
      // Layered dancing animated flame plume!
      const fl = Math.sin(t * 14 + id) * 1.4;
      ctx.save(); ctx.translate(0, -6.2);
      ctx.fillStyle = P.crestStem; ctx.strokeStyle = INK; ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-3.6, 0);
      ctx.quadraticCurveTo(-4.4, -4.5, fl * 0.8, -8.2);
      ctx.quadraticCurveTo(4.4, -4.5, 3.6, 0);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = P.crestA;
      ctx.beginPath();
      ctx.moveTo(-2.3, -0.2); ctx.quadraticCurveTo(-2.4, -3.5, fl * 0.6, -6.0); ctx.quadraticCurveTo(2.4, -3.5, 2.3, -0.2);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = P.crestB;
      ctx.beginPath(); ctx.ellipse(fl * 0.25, -2.0, 1.2, 2.1, 0, 0, 6.28); ctx.fill();
      ctx.restore();
    } else if (team === 2) {
      // Sparkling rotating crystal snowflake crest!
      ctx.save(); ctx.translate(0, -8.8); ctx.rotate(t * 1.6 + id);
      ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      for (let b = 0; b < 3; b++) { const a = (b * Math.PI) / 3; ctx.beginPath(); ctx.moveTo(-Math.cos(a) * 3.8, -Math.sin(a) * 3.8); ctx.lineTo(Math.cos(a) * 3.8, Math.sin(a) * 3.8); ctx.stroke(); }
      ctx.strokeStyle = P.crestB; ctx.lineWidth = 1.4;
      for (let b = 0; b < 3; b++) { const a = (b * Math.PI) / 3; ctx.beginPath(); ctx.moveTo(-Math.cos(a) * 3.6, -Math.sin(a) * 3.6); ctx.lineTo(Math.cos(a) * 3.6, Math.sin(a) * 3.6); ctx.stroke(); }
      ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(0, 0, 1.3, 0, 6.28); ctx.fill();
      ctx.restore();
    } else {
      // Crackling golden lightning-bolt antenna!
      const z = Math.sin(t * 18 + id) * 0.16;
      ctx.save(); ctx.translate(0, -6.2); ctx.rotate(z);
      ctx.fillStyle = P.crestA; ctx.strokeStyle = INK; ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(-1.2, 0); ctx.lineTo(2.4, -4.4); ctx.lineTo(0.2, -4.4); ctx.lineTo(2.8, -8.8);
      ctx.lineTo(-2.4, -3.6); ctx.lineTo(-0.2, -3.6); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // 7. FRONT ARM + ACTION TOOLS (Swinging Pickaxe / Carpenter Mallet / Stop Glove!)
    if (pose === 'dig') {
      const dc = (t * 2.5 + id * 0.3) % 1;
      drawPickaxe(ctx, dc, t);
    } else if (pose === 'build') {
      const bc = (t * 2.0 + id * 0.3) % 1;
      drawBuilderTools(ctx, bc);
    } else if (pose === 'drill') {
      drawMegaDrill(ctx, t);
    }

    ctx.fillStyle = P.bodyMid; ctx.strokeStyle = INK; ctx.lineWidth = 1.3;
    ctx.save();
    if (pose === 'block') {
      ctx.translate(7.2, -7.6);
      pill(ctx, -1.2, -1.6, 4.8, 3.2, 1.5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.arc(4.2, 0, 2.6, 0, 6.28); ctx.fill(); ctx.stroke();
    } else if (pose === 'panic') {
      ctx.translate(5.2, -12.6);
      ctx.rotate(-1.05 + Math.sin(t * 24 + id) * 0.2);
      pill(ctx, -1.2, -1.5, 4.6, 3.0, 1.4); ctx.fill(); ctx.stroke();
    } else if (pose === 'fall' || pose === 'chute' || pose === 'cheer') {
      ctx.translate(6.0, -12.2);
      ctx.rotate(-0.85 + Math.sin(t * 15 + id) * 0.35);
      pill(ctx, -1.2, -1.5, 4.6, 3.0, 1.4); ctx.fill(); ctx.stroke();
    } else {
      ctx.translate(6.6, -6.2);
      ctx.rotate(0.45 + stride * 0.45);
      pill(ctx, -1.0, -1.35, 4.2, 2.7, 1.3); ctx.fill(); ctx.stroke();
    }
    ctx.restore();

    // Flying anime sweat drops during Bomb Panic!
    if (pose === 'panic') {
      const dp = (t * 4.5 + id) % 1;
      ctx.fillStyle = '#7dd3fc'; ctx.strokeStyle = INK; ctx.lineWidth = 0.8;
      for (const side of [-1, 1]) {
        const dx = side * (8.5 + dp * 4.5), dy = -13.5 - dp * 3.5 + dp * dp * 5;
        ctx.globalAlpha = 1 - dp;
        ctx.beginPath(); ctx.arc(dx, dy, 1.5, 0, 6.28); ctx.fill(); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore(); // end facing/bounce transform

    // 8. GLEAMING FACETED ICE CUBE (when frozen!)
    if (pose === 'frozen') {
      ctx.save();
      const ig = ctx.createLinearGradient(-10, -21, 10, 0);
      ig.addColorStop(0, 'rgba(224, 242, 254, 0.72)');
      ig.addColorStop(0.5, 'rgba(125, 211, 252, 0.42)');
      ig.addColorStop(1, 'rgba(56, 189, 248, 0.65)');
      ctx.fillStyle = ig; ctx.strokeStyle = '#f0f9ff'; ctx.lineWidth = 1.6;
      pill(ctx, -10.5, -21.5, 21, 22, 3.5); ctx.fill(); ctx.stroke();
      // Diagonal ice shine slashes
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-7, -18); ctx.lineTo(-2, -13); ctx.moveTo(-7.5, -14); ctx.lineTo(-5, -11.5); ctx.stroke();
      ctx.restore();
    }

    // 9. SIZZLING OVERHEAD BOMB & COUNTDOWN!
    if ((opts.bombTimer || 0) > 0) {
      drawOverheadBomb(ctx, t, opts.bombTimer, opts.tickHz);
    }

    ctx.restore();
    return pose;
  }

  // Illustrated Cozy Timber-Framed Spawn Burrow with Swinging Warm Lantern & Rippling Pennant!
  function drawSpawnBurrow(ctx, x, y, team, dir, t, wind = 0, label = '') {
    const P = PAL[team] || PAL[0];
    ctx.save();
    // Dark tunnel interior
    ctx.fillStyle = '#090e1a';
    pill(ctx, x - 12, y - 16, 24, 22, 4); ctx.fill();

    // Rich timber frame beams
    const wg = ctx.createLinearGradient(x - 14, y - 18, x + 14, y + 6);
    wg.addColorStop(0, '#a16207'); wg.addColorStop(0.5, '#78350f'); wg.addColorStop(1, '#451a03');
    ctx.fillStyle = wg; ctx.strokeStyle = INK; ctx.lineWidth = 1.3;
    pill(ctx, x - 15, y - 19, 30, 5, 2); ctx.fill(); ctx.stroke();
    ctx.fillRect(x - 14.5, y - 15, 3.8, 21); ctx.strokeRect(x - 14.5, y - 15, 3.8, 21);
    ctx.fillRect(x + 10.7, y - 15, 3.8, 21); ctx.strokeRect(x + 10.7, y - 15, 3.8, 21);

    // Lush curved roof turf / ember cap
    const rg = ctx.createLinearGradient(x, y - 24, x, y - 17);
    rg.addColorStop(0, P.roofA); rg.addColorStop(1, P.roofB);
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.ellipse(x, y - 18, 16, 5.5, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();

    // Rippling cloth pennant flag
    const fx = x + (dir > 0 ? -10 : 10);
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(fx, y - 21); ctx.lineTo(fx, y - 33); ctx.stroke();
    const w1 = Math.sin(t * 6 + team) * 1.5, w2 = Math.cos(t * 7 + team) * 1.8 + wind * 4;
    ctx.fillStyle = P.flag; ctx.strokeStyle = INK; ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(fx, y - 33);
    ctx.quadraticCurveTo(fx + dir * 6, y - 33 + w1, fx + dir * 12 + w2 * 0.35, y - 29.5 + w1);
    ctx.quadraticCurveTo(fx + dir * 6, y - 26 - w1, fx, y - 26);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // Swinging warm glowing lantern
    const lx = x + Math.sin(t * 3 + wind) * 1.6, ly = y - 10.5;
    const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, 8);
    lg.addColorStop(0, 'rgba(254, 240, 138, 0.75)'); lg.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(lx, ly, 8, 0, 6.28); ctx.fill();
    ctx.fillStyle = '#fef08a'; ctx.strokeStyle = INK; ctx.lineWidth = 0.9;
    pill(ctx, lx - 2, ly - 2.2, 4, 4.4, 1); ctx.fill(); ctx.stroke();

    ctx.fillStyle = P.accent; ctx.font = '900 8px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(dir > 0 ? '►' : '◄', x, y + 2);
    if (label) {
      ctx.font = '900 7px sans-serif'; ctx.strokeStyle = 'rgba(8,13,24,0.92)'; ctx.lineWidth = 2.6;
      ctx.strokeText(label, x, y - 40); ctx.fillStyle = P.accent; ctx.fillText(label, x, y - 40);
    }
    ctx.restore();
  }

  // Illustrated Cozy Hobbit-Hole Home with Glowing Hearth, Stone Chimney Smoke & Flowers!
  function drawGoalBurrow(ctx, x, y, team, t, wind = 0, label = '') {
    const P = PAL[team] || PAL[0];
    ctx.save();
    // Warm cozy home aura
    const ag = ctx.createRadialGradient(x, y - 2, 3, x, y - 2, 28);
    ag.addColorStop(0, P.glow); ag.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ag; ctx.beginPath(); ctx.arc(x, y - 2, 28, 0, 6.28); ctx.fill();

    // Stone chimney + soft drifting smoke puffs!
    const chX = x + (team % 2 === 0 ? 11 : -11), chY = y - 19;
    ctx.fillStyle = '#64748b'; ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
    ctx.fillRect(chX - 3.2, chY - 5, 6.4, 10); ctx.strokeRect(chX - 3.2, chY - 5, 6.4, 10);
    ctx.fillStyle = '#94a3b8';
    pill(ctx, chX - 4.4, chY - 7, 8.8, 2.8, 1); ctx.fill(); ctx.stroke();
    for (let k = 0; k < 3; k++) {
      const p = (t * 0.42 + k * 0.33) % 1;
      const sx = chX + wind * p * 18 + Math.sin(t * 2.2 + k) * 2.2;
      const sy = chY - 8 - p * 18;
      ctx.fillStyle = `rgba(241, 245, 249, ${((1 - p) * 0.58).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(sx, sy, 2.2 + p * 3.2, 0, 6.28); ctx.fill();
    }

    // Hobbit mound + lush roof dome
    const mg = ctx.createLinearGradient(x, y - 10, x, y + 12);
    mg.addColorStop(0, '#9a5b32'); mg.addColorStop(1, '#5c361c');
    ctx.fillStyle = mg; ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(x, y + 6, 18, Math.PI, 0); ctx.lineTo(x + 18, y + 12); ctx.lineTo(x - 18, y + 12); ctx.closePath(); ctx.fill(); ctx.stroke();

    const rg = ctx.createLinearGradient(x, y - 13, x, y + 2);
    rg.addColorStop(0, P.roofA); rg.addColorStop(1, P.roofB);
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(x, y + 3, 18.6, Math.PI * 1.04, Math.PI * 1.96); ctx.quadraticCurveTo(x, y - 6, x - 18.2, y + 1); ctx.closePath(); ctx.fill(); ctx.stroke();

    // Glowing round hobbit doorway!
    const hg = ctx.createRadialGradient(x, y + 4, 1.5, x, y + 4, 11.5);
    hg.addColorStop(0, '#fef9c3'); hg.addColorStop(0.52, P.bodyMid); hg.addColorStop(1, '#090e1a');
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.arc(x, y + 2, 10.2, Math.PI, 0); ctx.lineTo(x + 10.2, y + 12); ctx.lineTo(x - 10.2, y + 12); ctx.closePath(); ctx.fill();

    // Beveled wooden arch frame
    ctx.strokeStyle = '#d97706'; ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.arc(x, y + 2, 10.6, Math.PI, 0); ctx.lineTo(x + 10.6, y + 12); ctx.moveTo(x - 10.6, y + 2); ctx.lineTo(x - 10.6, y + 12); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.arc(x, y + 2, 12.0, Math.PI, 0); ctx.stroke();

    // Cute glowing flowers / magma crystals at doorstep
    ctx.fillStyle = P.crestB; ctx.strokeStyle = INK; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.arc(x - 14.5, y + 10, 2.3, 0, 6.28); ctx.fill(); ctx.stroke();
    ctx.fillStyle = P.crestA;
    ctx.beginPath(); ctx.arc(x + 14.5, y + 10, 2.3, 0, 6.28); ctx.fill(); ctx.stroke();

    if (label) {
      ctx.font = '900 7px sans-serif'; ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(8,13,24,0.92)'; ctx.lineWidth = 2.6;
      ctx.strokeText(label, x, y - 28); ctx.fillStyle = P.accent; ctx.fillText(label, x, y - 28);
    }
    ctx.restore();
  }

  // Illustrated Mortar Rocket-Bomb with flickering flame tail!
  function drawProjectile(ctx, team, x, y, t) {
    const P = PAL[team] || PAL[0];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * 10);
    // Fiery glow
    const pg = ctx.createRadialGradient(0, 0, 1, 0, 0, 9);
    pg.addColorStop(0, 'rgba(254, 240, 138, 0.85)'); pg.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(0, 0, 9, 0, 6.28); ctx.fill();
    // Glossy cannonball bomb
    const bg = ctx.createRadialGradient(-1.5, -1.5, 0.8, 0, 0, 5.2);
    bg.addColorStop(0, '#94a3b8'); bg.addColorStop(0.5, '#1e293b'); bg.addColorStop(1, '#020617');
    ctx.fillStyle = bg; ctx.strokeStyle = P.accent; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, 4.8, 0, 6.28); ctx.fill(); ctx.stroke();
    // Sparkling fuse tip
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.arc(3.8, -3.8, 2.2, 0, 6.28); ctx.fill();
    ctx.restore();
  }

  // Juicy Multi-Layered 21st-Century Comic Explosion (shockwave ring + fireball + smoke puffs + flying debris)!
  function spawnExplosion(list, x, y, rock) {
    const debris = rock ? ['#94a3b8', '#64748b', '#e2e8f0', '#fb923c', '#fef08a'] : ['#9a5b32', '#b45309', '#78350f', '#fb923c', '#fef08a'];
    // Expanding shockwave ring + comic flash core!
    list.push({ ring: true, x, y, r: 4, life: 16, maxLife: 16 });
    // Layered comic fireballs
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * 6.283 + Math.random() * 0.4, sp = 0.6 + Math.random() * 1.6;
      list.push({
        fire: true, x: x + Math.cos(a) * 3, y: y + Math.sin(a) * 3,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.3,
        r: 5 + Math.random() * 5, life: 18 + (Math.random() * 10 | 0), maxLife: 28,
        color: k % 3 === 0 ? '#fef08a' : k % 3 === 1 ? '#fb923c' : '#ef4444'
      });
    }
    // Flying terrain chunks & hot sparks
    for (let k = 0; k < 24; k++) {
      const a = Math.random() * 6.283, sp = 1.6 + Math.random() * 4.2;
      list.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.5,
        life: 24 + (Math.random() * 18 | 0), maxLife: 42,
        size: 1.8 + Math.random() * 2.6, color: debris[k % debris.length], grav: 0.16, rot: Math.random() * 6.28
      });
    }
    // Soft billowing smoke clouds
    for (let k = 0; k < 8; k++) {
      list.push({
        smoke: true, x: x + (Math.random() - 0.5) * 14, y: y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 0.55, vy: -0.35 - Math.random() * 0.55,
        r: 5 + Math.random() * 4.5, life: 36 + (Math.random() * 14 | 0), maxLife: 50
      });
    }
  }

  function drawParticles(ctx, list) {
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      p.life--;
      const ratio = Math.max(0, p.life / (p.maxLife || 26));
      if (p.ring) {
        p.r += 2.6;
        ctx.save();
        ctx.strokeStyle = `rgba(254, 240, 138, ${(ratio * 0.9).toFixed(2)})`;
        ctx.lineWidth = 3.2 * ratio + 0.8;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.28); ctx.stroke();
        if (p.life > p.maxLife - 6) {
          ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#ea580c'; ctx.lineWidth = 1.4;
          ctx.beginPath();
          for (let k = 0; k < 16; k++) {
            const rad = k % 2 === 0 ? 18 : 9, an = (k / 16) * 6.283 + p.r * 0.03;
            if (k === 0) ctx.moveTo(p.x + Math.cos(an) * rad, p.y + Math.sin(an) * rad);
            else ctx.lineTo(p.x + Math.cos(an) * rad, p.y + Math.sin(an) * rad);
          }
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(p.x, p.y, 6.5, 0, 6.28); ctx.fill();
        }
        ctx.restore();
      } else if (p.fire) {
        p.x += p.vx; p.y += p.vy; p.vx *= 0.94; p.vy *= 0.94;
        ctx.save();
        ctx.globalAlpha = ratio;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.4 + ratio * 0.7), 0, 6.28); ctx.fill();
        ctx.restore();
      } else if (p.smoke) {
        p.x += p.vx; p.y += p.vy;
        ctx.save();
        ctx.globalAlpha = ratio * 0.52;
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1.35 - ratio * 0.45), 0, 6.28); ctx.fill();
        ctx.restore();
      } else {
        p.x += p.vx; p.y += p.vy; p.vy += (p.grav ?? 0.14); p.vx *= 0.985;
        ctx.save();
        ctx.globalAlpha = Math.min(1, ratio * 1.5);
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rot || 0) + (p.maxLife - p.life) * 0.2);
        ctx.fillStyle = p.color;
        const sz = p.size || 2.2;
        ctx.fillRect(-sz * 0.5, -sz * 0.5, sz, sz);
        ctx.restore();
      }
      if (p.life <= 0) list.splice(i, 1);
    }
  }

  function drawMine(ctx, team, x, y, t) {
    const blink = Math.sin(t * 10) > 0, pulse = (t * 1.4) % 1;
    ctx.save();
    ctx.strokeStyle = blink ? 'rgba(239,68,68,0.45)' : 'rgba(94,234,212,0.45)'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.arc(x, y - 3, 5 + pulse * 9, Math.PI, 0); ctx.stroke();
    const mg = ctx.createRadialGradient(x - 2, y - 5, 1, x, y - 2, 7.5);
    mg.addColorStop(0, '#64748b'); mg.addColorStop(0.55, '#1e293b'); mg.addColorStop(1, '#020617');
    ctx.fillStyle = mg; ctx.strokeStyle = INK; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.arc(x, y - 1, 6.4, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(x - 7, y - 2, 14, 2.2);
    const led = blink ? '#ef4444' : (PAL[team]?.flag || '#2dd4bf');
    ctx.fillStyle = led; ctx.beginPath(); ctx.arc(x, y - 6.8, 2.4, 0, 6.28); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x - 0.6, y - 7.3, 0.8, 0, 6.28); ctx.fill();
    ctx.restore();
  }

  function drawSpring(ctx, x, y, bounceAnim, t) {
    const lift = bounceAnim > 0 ? Math.sin((bounceAnim / 12) * Math.PI) * 6.5 : 0;
    ctx.save();
    ctx.fillStyle = '#475569'; ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
    pill(ctx, x - 7.5, y - 2.2, 15, 2.8, 1); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2.1; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 5, y - 2); ctx.lineTo(x + 5, y - 4.5 - lift * 0.35);
    ctx.lineTo(x - 5, y - 7.0 - lift * 0.7); ctx.lineTo(x + 5, y - 9.5 - lift); ctx.stroke();
    const pg = ctx.createLinearGradient(x, y - 13 - lift, x, y - 8 - lift);
    pg.addColorStop(0, '#c084fc'); pg.addColorStop(1, '#6d28d9');
    ctx.fillStyle = pg; ctx.strokeStyle = INK; ctx.lineWidth = 1.3;
    pill(ctx, x - 8.5, y - 12.8 - lift, 17, 4.2, 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f5d0fe'; ctx.fillRect(x - 5.5, y - 12.0 - lift, 11, 1.1);
    if (bounceAnim > 0) {
      const a = bounceAnim / 12;
      ctx.strokeStyle = `rgba(192, 132, 252, ${a.toFixed(2)})`; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(x, y - 14 - lift, 6 + (1 - a) * 10, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    }
    ctx.restore();
  }

  function drawZone(ctx, x, y, r, life, type, t) {
    ctx.save();
    if (type === 2) {
      const prog = 1 - Math.max(0, Math.min(1, life / 28));
      const curR = r * (0.28 + prog * 0.85), alpha = (1 - prog) * 0.92;
      const vg = ctx.createRadialGradient(x, y, curR * 0.2, x, y, curR);
      vg.addColorStop(0, `rgba(192, 132, 252, ${(alpha * 0.35).toFixed(2)})`);
      vg.addColorStop(0.75, `rgba(232, 121, 249, ${(alpha * 0.55).toFixed(2)})`);
      vg.addColorStop(1, 'rgba(139, 92, 246, 0)');
      ctx.fillStyle = vg; ctx.beginPath(); ctx.arc(x, y, curR, 0, 6.28); ctx.fill();
      ctx.strokeStyle = `rgba(240, 171, 252, ${alpha.toFixed(2)})`; ctx.lineWidth = 3.2 * (1 - prog) + 1;
      ctx.beginPath(); ctx.arc(x, y, curR, 0, 6.28); ctx.stroke();
      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`; ctx.lineWidth = 1.4;
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * 6.28 + t * 5;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * curR * 0.3, y + Math.sin(a) * curR * 0.3);
        ctx.lineTo(x + Math.cos(a + 0.14) * curR * 0.65, y + Math.sin(a + 0.14) * curR * 0.65);
        ctx.lineTo(x + Math.cos(a) * curR, y + Math.sin(a) * curR); ctx.stroke();
      }
    } else if (type === 1) {
      const alpha = Math.min(1, life / 25);
      const hg = ctx.createRadialGradient(x, y, 4, x, y, r);
      hg.addColorStop(0, `rgba(254, 240, 138, ${(0.28 * alpha).toFixed(2)})`);
      hg.addColorStop(1, `rgba(245, 158, 11, ${(0.06 * alpha).toFixed(2)})`);
      ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.28); ctx.fill();
      ctx.strokeStyle = `rgba(250, 204, 21, ${(0.8 * alpha).toFixed(2)})`; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.arc(x, y, r, t * 2, t * 2 + 6.28); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = `rgba(254, 240, 138, ${(0.85 * alpha).toFixed(2)})`; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
      for (let k = 0; k < 3; k++) {
        const p = (t * 1.4 + k * 0.33) % 1, cy = y + 16 - p * 32, cx = x + (k - 1) * 14;
        ctx.globalAlpha = (1 - Math.abs(p - 0.5) * 2) * alpha;
        ctx.beginPath(); ctx.moveTo(cx - 4, cy + 3); ctx.lineTo(cx, cy - 2); ctx.lineTo(cx + 4, cy + 3); ctx.stroke();
      }
    } else {
      const alpha = Math.min(1, life / 25);
      const fg = ctx.createRadialGradient(x, y, 4, x, y, r);
      fg.addColorStop(0, `rgba(186, 230, 253, ${(0.30 * alpha).toFixed(2)})`);
      fg.addColorStop(0.75, `rgba(56, 189, 248, ${(0.18 * alpha).toFixed(2)})`);
      fg.addColorStop(1, 'rgba(14, 165, 233, 0.04)');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.28); ctx.fill();
      ctx.strokeStyle = `rgba(224, 242, 254, ${(0.85 * alpha).toFixed(2)})`; ctx.lineWidth = 1.8; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.arc(x, y, r, -t * 1.6, -t * 1.6 + 6.28); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.85 * alpha).toFixed(2)})`; ctx.lineWidth = 1.2;
      for (let k = 0; k < 5; k++) {
        const a = t * 1.2 + k * 1.26, dist = r * (0.28 + (k % 2) * 0.34);
        const sx = x + Math.cos(a) * dist, sy = y + Math.sin(a) * dist;
        for (let b = 0; b < 3; b++) {
          const ba = a + (b * Math.PI) / 3;
          ctx.beginPath(); ctx.moveTo(sx - Math.cos(ba) * 3.5, sy - Math.sin(ba) * 3.5); ctx.lineTo(sx + Math.cos(ba) * 3.5, sy + Math.sin(ba) * 3.5); ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  function spawnExitBurst(list, x, y, team) {
    const cols = [PAL[team]?.bodyLight || '#5eead4', PAL[team]?.flag || '#4ade80', '#fef08a'];
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI + (k / 9) * Math.PI + (Math.random() - 0.5) * 0.3, sp = 1.2 + Math.random() * 2.2;
      list.push({ x, y: y - 4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.2, life: 28, maxLife: 28, size: 2.6, color: cols[k % cols.length], grav: 0.06, rot: k });
    }
  }

  function spawnWeldSparks(list, x, y) {
    for (let k = 0; k < 18; k++) {
      const ox = (Math.random() - 0.5) * 44;
      list.push({ x: x + ox, y, vx: (Math.random() - 0.5) * 2.2, vy: -1.2 - Math.random() * 2.4, life: 22, maxLife: 22, size: 2.0, color: k % 2 ? '#e0f2fe' : '#fde047', grav: 0.14, rot: k });
    }
  }

  function spawnDrillSparks(list, x, y) {
    for (let k = 0; k < 8; k++) {
      const a = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7, sp = 1.4 + Math.random() * 2.4;
      list.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 18, maxLife: 18, size: 2.0, color: k % 2 ? '#7dd3fc' : '#fef08a', grav: 0.14, rot: k });
    }
  }

  return { drawCritter, drawSpawnBurrow, drawGoalBurrow, drawProjectile, drawMine, drawSpring, drawZone, poseFor, frameOf, spawnExplosion, spawnExitBurst, spawnWeldSparks, spawnDrillSparks, drawParticles, FRAMES };
}
// SPRITES-END
export { createCritterSprites };
