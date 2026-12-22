// Generator for 22 distinct asymmetric portrait maps (360 x 560)
// Maps 0..5: 6 FREE maps (2 originals + 4 new)
// Maps 6..21: 16 PREMIUM (Pro Paywall) maps across varied biomes & vertical layouts
import fs from 'node:fs';
import path from 'node:path';

// 7 distinct visual sky/cavern themes so all 22 maps look rich & fresh!
const THEMES = {
  canyon:   { skyTop: '#1e3a5f', skyMid: '#7dd3fc', glow: '#fde68a', cave: '#1b1d33', lava: '#3f1515' },
  spire:    { skyTop: '#172554', skyMid: '#60a5fa', glow: '#fef08a', cave: '#1e1b4b', lava: '#451a1a' },
  volcano:  { skyTop: '#3b0764', skyMid: '#c2410c', glow: '#fb923c', cave: '#271217', lava: '#7f1d1d' },
  glacier:  { skyTop: '#0c4a6e', skyMid: '#a5f3fc', glow: '#e0f2fe', cave: '#16253b', lava: '#2e1065' },
  jungle:   { skyTop: '#064e3b', skyMid: '#34d399', glow: '#fef08a', cave: '#142620', lava: '#431407' },
  twilight: { skyTop: '#2e1065', skyMid: '#a855f7', glow: '#f9a8d4', cave: '#1a1430', lava: '#4c0519' },
  desert:   { skyTop: '#78350f', skyMid: '#fbbf24', glow: '#fef3c7', cave: '#291d16', lava: '#7c2d12' }
};

function makeSeededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Handcrafted specs for Maps 0 & 1 (our beloved originals)
const ORIGINAL_MAPS = [
  {
    id: 0, name: 'Sunken Canyon', premium: false, theme: 'canyon',
    spawns: [{ x: 38, y: 102, dir: 1 }, { x: 322, y: 128, dir: -1 }],
    goals:  [{ x: 314, y: 452 }, { x: 46, y: 452 }],
    polys: [
      [[6,126],[148,126],[160,140],[146,158],[6,162]],
      [[354,152],[220,152],[204,164],[220,184],[354,184]],
      [[100,198],[264,198],[272,224],[250,240],[116,240],[92,220]],
      [[6,272],[116,272],[124,294],[108,310],[6,310]],
      [[354,260],[234,260],[226,276],[244,292],[354,292]],
      [[56,356],[192,356],[202,378],[184,394],[64,394],[48,376]],
      [[354,344],[228,344],[218,364],[238,384],[354,384]],
      [[144,418],[214,418],[218,434],[140,434]],
      [[6,464],[148,464],[154,502],[6,502]],
      [[212,464],[354,464],[354,502],[206,502]]
    ],
    rocks: [
      [182,218,20,true], [202,222,13,true], [76,286,12,true], [284,256,15,false],
      [266,364,14,true], [116,456,11,false], [242,458,10,false]
    ],
    steel: [[10,126,58,9],[292,152,58,9],[14,464,66,9],[280,464,66,9]],
    vines: [[96,160,26],[256,184,24],[162,240,22],[298,292,28],[74,310,20],[132,394,24],[274,384,22]]
  },
  {
    id: 1, name: 'Sky Spire', premium: false, theme: 'spire',
    spawns: [{ x: 38, y: 100, dir: 1 }, { x: 322, y: 146, dir: -1 }],
    goals:  [{ x: 314, y: 452 }, { x: 46, y: 452 }],
    polys: [
      [[6,124],[120,124],[128,150],[6,152]],
      [[354,170],[238,170],[228,198],[354,198]],
      [[134,162],[218,146],[232,336],[128,344]],
      [[6,208],[108,208],[116,232],[6,232]],
      [[354,252],[250,252],[242,276],[354,276]],
      [[6,294],[114,294],[120,318],[6,318]],
      [[354,338],[244,338],[236,362],[354,362]],
      [[6,384],[148,384],[156,408],[6,408]],
      [[354,398],[210,398],[202,422],[354,422]],
      [[6,464],[140,464],[146,502],[6,502]],
      [[220,464],[354,464],[354,502],[214,502]],
      [[158,468],[202,468],[206,492],[154,492]]
    ],
    rocks: [
      [178,196,19,true],[184,248,22,true],[172,302,18,true],[62,290,11,false]
    ],
    steel: [[10,124,58,9],[292,170,58,9],[14,464,66,9],[280,464,66,9]],
    vines: [[84,232,24],[276,276,22],[176,344,26],[82,408,18],[284,422,20]]
  }
];

// 20 NEW asymmetric map blueprints (4 Free: ids 2..5, 16 Pro Paywall: ids 6..21)
const NEW_BLUEPRINTS = [
  // 4 NEW FREE MAPS (total 6 free)
  { name: 'Mossy Terraces',  premium: false, theme: 'jungle',   archetype: 'zigzag',    seed: 101 },
  { name: 'Granite Arch',    premium: false, theme: 'canyon',   archetype: 'arch',      seed: 102 },
  { name: 'Ember Drop',      premium: false, theme: 'volcano',  archetype: 'funnel',    seed: 103 },
  { name: 'Windstep Cliffs', premium: false, theme: 'desert',   archetype: 'islands',   seed: 104 },

  // 16 PRO PAYWALL MAPS
  { name: 'Obsidian Vault',  premium: true,  theme: 'volcano',  archetype: 'vault',     seed: 201 },
  { name: 'Frostbite Chasm', premium: true,  theme: 'glacier',  archetype: 'zigzag',    seed: 202 },
  { name: 'Twin Pillars',    premium: true,  theme: 'spire',    archetype: 'pillars',   seed: 203 },
  { name: 'Emerald Canopy',  premium: true,  theme: 'jungle',   archetype: 'islands',   seed: 204 },
  { name: 'Twilight Rift',   premium: true,  theme: 'twilight', archetype: 'cross',     seed: 205 },
  { name: 'Sandstone Mesa',  premium: true,  theme: 'desert',   archetype: 'arch',      seed: 206 },
  { name: 'Magma Gauntlet',  premium: true,  theme: 'volcano',  archetype: 'funnel',    seed: 207 },
  { name: 'Crystal Cavern',  premium: true,  theme: 'glacier',  archetype: 'vault',     seed: 208 },
  { name: 'Bramble Hollow',  premium: true,  theme: 'jungle',   archetype: 'cross',     seed: 209 },
  { name: 'Starlight Steps', premium: true,  theme: 'twilight', archetype: 'islands',   seed: 210 },
  { name: 'Iron Faultline',  premium: true,  theme: 'canyon',   archetype: 'pillars',   seed: 211 },
  { name: 'Scorpion Gorge',  premium: true,  theme: 'desert',   archetype: 'zigzag',    seed: 212 },
  { name: 'Caldera Crown',   premium: true,  theme: 'volcano',  archetype: 'arch',      seed: 213 },
  { name: 'Glacier Spire',   premium: true,  theme: 'glacier',  archetype: 'pillars',   seed: 214 },
  { name: 'Shadow Maze',     premium: true,  theme: 'twilight', archetype: 'vault',     seed: 215 },
  { name: 'Apex Citadel',    premium: true,  theme: 'spire',    archetype: 'cross',     seed: 216 }
];

function buildFromBlueprint(id, bp) {
  const rnd = makeSeededRand(bp.seed * 7919 + id * 313);
  const ri = (a, b) => Math.floor(a + rnd() * (b - a + 1));

  // Asymmetric spawn & goal heights (always unobstructed below HUD y>=96, above lava y<=468)
  const sp0Y = ri(98, 128);
  const sp1Y = ri(106, 152);
  const g0Y = ri(444, 464); // Mosskins goal (bottom-right)
  const g1Y = ri(444, 464); // Embers goal (bottom-left)

  const polys = [];
  const rocks = [];
  const vines = [];

  const addPlatform = (x0, x1, y, thick = 26, bevel = 8) => {
    const lx = Math.max(6, Math.round(x0));
    const rx = Math.min(354, Math.round(x1));
    const ty = Math.round(y);
    const by = Math.min(510, ty + thick);
    polys.push([
      [lx, ty], [rx, ty],
      [Math.min(354, rx + (rx < 350 ? bevel : 0)), ty + Math.round(thick * 0.45)],
      [Math.max(6, rx - (rx < 350 ? bevel : 0)), by],
      [Math.min(354, lx + (lx > 10 ? bevel : 0)), by],
      [Math.max(6, lx - (lx > 10 ? bevel : 0)), ty + Math.round(thick * 0.45)]
    ]);
    if (rx - lx > 65 && ty < 420) {
      vines.push([Math.round((lx + rx) * 0.5 + ri(-18, 18)), by, ri(16, 26)]);
    }
  };

  // Spawn shelves (asymmetric widths!)
  const sp0W = ri(112, 146);
  const sp1W = ri(112, 146);
  addPlatform(6, sp0W, sp0Y + 24, ri(26, 34), 6);
  addPlatform(354 - sp1W, 354, sp1Y + 24, ri(26, 34), 6);

  // Archetype-specific mid-arena vertical architecture (190..430)
  if (bp.archetype === 'zigzag') {
    addPlatform(ri(82, 118), ri(246, 286), ri(194, 212), 34);
    rocks.push([ri(165, 205), ri(212, 224), ri(16, 21), true]);
    addPlatform(6, ri(126, 154), ri(266, 284), 30);
    addPlatform(ri(214, 242), 354, ri(256, 276), 30);
    rocks.push([ri(252, 294), ri(254, 268), ri(12, 16), false]);
    addPlatform(ri(68, 102), ri(232, 266), ri(338, 356), 32);
    rocks.push([ri(125, 165), ri(352, 364), ri(14, 18), true]);
    addPlatform(6, ri(110, 134), ri(396, 412), 24);
    addPlatform(ri(230, 256), 354, ri(390, 408), 24);
  } else if (bp.archetype === 'arch') {
    // Sweeping bridge arch across center + lower twin caves
    addPlatform(ri(64, 96), ri(268, 300), ri(188, 206), 36);
    rocks.push([ri(130, 165), ri(202, 214), ri(15, 19), true]);
    rocks.push([ri(205, 240), ri(204, 216), ri(14, 18), true]);
    // Side pillars framing an open wind drop
    addPlatform(6, ri(98, 122), ri(264, 284), 34);
    addPlatform(ri(238, 264), 354, ri(272, 292), 34);
    addPlatform(ri(128, 152), ri(218, 244), ri(312, 330), 28);
    rocks.push([ri(170, 198), ri(324, 332), ri(12, 15), true]);
    addPlatform(ri(44, 72), ri(168, 196), ri(378, 396), 28);
    addPlatform(ri(198, 224), 354, ri(374, 392), 28);
  } else if (bp.archetype === 'funnel') {
    // Wide upper ledges funneling into a rock-plugged central shaft!
    addPlatform(6, ri(156, 174), ri(216, 232), 32);
    addPlatform(ri(190, 210), 354, ri(208, 226), 32);
    rocks.push([ri(132, 152), ri(228, 240), ri(14, 17), true]);
    addPlatform(ri(108, 132), ri(232, 258), ri(288, 304), 38);
    rocks.push([ri(168, 196), ri(306, 314), ri(19, 23), true]);
    addPlatform(6, ri(128, 148), ri(364, 382), 30);
    addPlatform(ri(214, 236), 354, ri(356, 374), 30);
    rocks.push([ri(260, 296), ri(354, 366), ri(12, 15), false]);
    addPlatform(ri(146, 160), ri(204, 218), ri(414, 426), 18);
  } else if (bp.archetype === 'islands') {
    // Sky archipelago — awesome for Mortar wind shots & Stairs/Parachutes!
    addPlatform(ri(134, 154), ri(222, 248), ri(176, 194), 24);
    rocks.push([ri(175, 200), ri(186, 194), ri(11, 14), true]);
    addPlatform(ri(36, 62), ri(134, 156), ri(238, 254), 26);
    addPlatform(ri(210, 232), ri(312, 336), ri(246, 264), 26);
    rocks.push([ri(252, 286), ri(256, 266), ri(13, 16), true]);
    addPlatform(ri(118, 142), ri(236, 260), ri(314, 332), 28);
    rocks.push([ri(165, 200), ri(326, 334), ri(14, 18), true]);
    addPlatform(6, ri(122, 146), ri(382, 398), 26);
    addPlatform(ri(218, 240), 354, ri(376, 394), 26);
  } else if (bp.archetype === 'vault') {
    // Huge underground rock-fortified vaults requiring strategic bombs!
    addPlatform(ri(72, 98), ri(266, 292), ri(202, 218), 46);
    rocks.push([ri(138, 164), ri(222, 232), ri(19, 23), true]);
    rocks.push([ri(198, 224), ri(224, 234), ri(18, 22), true]);
    addPlatform(6, ri(116, 134), ri(292, 308), 32);
    addPlatform(ri(228, 248), 354, ri(286, 304), 32);
    addPlatform(ri(94, 118), ri(246, 272), ri(360, 378), 38);
    rocks.push([ri(166, 198), ri(376, 386), ri(17, 21), true]);
  } else if (bp.archetype === 'pillars') {
    // Vertical granite-cored columns dividing left/center/right lanes
    polys.push([[116, 168], [164, 160], [170, 344], [112, 350]]);
    rocks.push([140, 214, 17, true], [142, 286, 19, true]);
    polys.push([[204, 184], [252, 176], [258, 352], [198, 360]]);
    rocks.push([228, 242, 18, true], [226, 314, 16, true]);
    addPlatform(6, 102, ri(224, 244), 26);
    addPlatform(268, 354, ri(238, 258), 26);
    addPlatform(6, 114, ri(368, 386), 28);
    addPlatform(246, 354, ri(374, 394), 28);
    addPlatform(142, 224, ri(402, 418), 22);
  } else {
    // 'cross' — dramatic diagonal X-rift where both teams cross paths mid-map!
    addPlatform(ri(88, 116), ri(208, 232), ri(192, 208), 28);
    addPlatform(ri(146, 172), ri(272, 298), ri(254, 270), 30);
    rocks.push([ri(192, 224), ri(266, 274), ri(15, 19), true]);
    addPlatform(ri(56, 84), ri(196, 220), ri(322, 338), 30);
    rocks.push([ri(118, 152), ri(334, 342), ri(15, 18), true]);
    addPlatform(ri(208, 232), 354, ri(372, 388), 28);
    addPlatform(6, ri(144, 166), ri(386, 402), 28);
  }

  // Bottom goal sanctuaries + central chasm over magma (with optional stepping rock!)
  const leftGoalW = ri(134, 154);
  const rightGoalX = ri(206, 226);
  addPlatform(6, leftGoalW, g1Y + 12, 38, 4);
  addPlatform(rightGoalX, 354, g0Y + 12, 38, 4);
  if (rnd() > 0.35) {
    addPlatform(leftGoalW + 14, rightGoalX - 14, Math.min(g0Y, g1Y) + 18, 22, 3);
  }
  // Guardian boulders near bottom goals (blast to clear!)
  rocks.push([leftGoalW - ri(22, 36), g1Y + 4, ri(9, 12), false]);
  rocks.push([rightGoalX + ri(22, 36), g0Y + 4, ri(9, 12), false]);

  const steel = [
    [10, sp0Y + 24, 58, 9],
    [292, sp1Y + 24, 58, 9],
    [14, g1Y + 12, 66, 9],
    [280, g0Y + 12, 66, 9]
  ];

  return {
    id,
    name: bp.name,
    premium: bp.premium,
    theme: bp.theme,
    spawns: [{ x: 38, y: sp0Y, dir: 1 }, { x: 322, y: sp1Y, dir: -1 }],
    goals:  [{ x: 314, y: g0Y }, { x: 46, y: g1Y }],
    polys,
    rocks,
    steel,
    vines
  };
}

const ALL_MAPS = [
  ...ORIGINAL_MAPS,
  ...NEW_BLUEPRINTS.map((bp, i) => buildFromBlueprint(i + 2, bp))
];

const payload = { version: 2, total: ALL_MAPS.length, freeCount: ALL_MAPS.filter(m => !m.premium).length, premiumCount: ALL_MAPS.filter(m => m.premium).length, themes: THEMES, maps: ALL_MAPS };

const outSharedJson = '/home/antigravity/burrow-brawl/shared/maps.json';
const outGodotJson = '/home/antigravity/burrow-brawl/client-godot/data/maps.json';
const outWebJson = '/home/antigravity/burrow-brawl/client-web/maps.json';

fs.mkdirSync(path.dirname(outGodotJson), { recursive: true });
fs.writeFileSync(outSharedJson, JSON.stringify(payload, null, 2));
fs.writeFileSync(outGodotJson, JSON.stringify(payload));
fs.writeFileSync(outWebJson, JSON.stringify(payload));

console.log(`Generated ${payload.total} maps (${payload.freeCount} free, ${payload.premiumCount} premium) -> shared, web, & Godot!`);
