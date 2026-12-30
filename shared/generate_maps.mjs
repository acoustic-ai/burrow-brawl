// Generator for 22 WILDLY DISTINCT Asymmetric Landscape Maps (640 x 320)
// Maps 0..5: 6 FREE maps | Maps 6..21: 16 PRO PAYWALL maps
// Every map changes EVERYTHING: silhouette/geometry, subterranean tunnels vs sky islands,
// spawn/goal heights, biome terrain materials, hazard type (lava/acid/icewater/plasma),
// weather particles (snow/ash/sand/sparks/fireflies/petals), and wind intensity!
import fs from 'node:fs';
import path from 'node:path';

export const W = 640;
export const H = 320;

export const BIOMES = {
  meadow: {
    name: 'Meadow', sky: ['#1d4ed8', '#60a5fa', '#fef3c7', '#1e293b'],
    top: [56, 184, 84], topAlt: [254, 240, 138], soil: [138, 88, 52], under: [62, 74, 48],
    rock: [98, 108, 128], hazard: [248, 86, 26], hazardGlow: 'rgba(249,115,22,0.55)',
    hazardType: 'lava', weather: 'clouds', windMult: 1.0
  },
  volcano: {
    name: 'Volcano', sky: ['#2e0621', '#7f1d1d', '#ea580c', '#1c0a0a'],
    top: [72, 58, 66], topAlt: [251, 146, 60], soil: [64, 42, 46], under: [124, 45, 18],
    rock: [44, 42, 54], hazard: [255, 95, 20], hazardGlow: 'rgba(255,95,20,0.72)',
    hazardType: 'lava', weather: 'ash', windMult: 1.15
  },
  glacier: {
    name: 'Glacier', sky: ['#0c4a6e', '#38bdf8', '#e0f2fe', '#0f172a'],
    top: [232, 248, 255], topAlt: [186, 230, 253], soil: [78, 136, 178], under: [34, 72, 114],
    rock: [138, 186, 224], hazard: [14, 165, 233], hazardGlow: 'rgba(56,189,248,0.62)',
    hazardType: 'icewater', weather: 'snow', windMult: 1.45
  },
  jungle: {
    name: 'Jungle', sky: ['#064e3b', '#10b981', '#bef264', '#0b1f1a'],
    top: [34, 197, 94], topAlt: [244, 114, 182], soil: [94, 68, 44], under: [34, 84, 52],
    rock: [86, 106, 94], hazard: [132, 204, 22], hazardGlow: 'rgba(132,204,22,0.62)',
    hazardType: 'acid', weather: 'fireflies', windMult: 0.85
  },
  desert: {
    name: 'Desert', sky: ['#92400e', '#f59e0b', '#fef08a', '#29150b'],
    top: [242, 198, 112], topAlt: [254, 243, 199], soil: [188, 108, 56], under: [120, 58, 28],
    rock: [154, 116, 86], hazard: [234, 88, 12], hazardGlow: 'rgba(245,158,11,0.58)',
    hazardType: 'quicksand', weather: 'sand', windMult: 1.55
  },
  cyber: {
    name: 'Neon Grid', sky: ['#090d1f', '#1e1b4b', '#312e81', '#050712'],
    top: [34, 211, 238], topAlt: [232, 121, 249], soil: [30, 41, 74], under: [17, 24, 48],
    rock: [76, 88, 134], hazard: [236, 72, 153], hazardGlow: 'rgba(236,72,153,0.7)',
    hazardType: 'plasma', weather: 'sparks', windMult: 1.1
  },
  crystal: {
    name: 'Amethyst', sky: ['#1e1038', '#581c87', '#c084fc', '#120822'],
    top: [192, 132, 252], topAlt: [249, 168, 212], soil: [78, 44, 118], under: [46, 22, 74],
    rock: [134, 104, 178], hazard: [168, 85, 247], hazardGlow: 'rgba(192,132,252,0.68)',
    hazardType: 'plasma', weather: 'fireflies', windMult: 1.2
  }
};

// Helper: build a clean map object with optional carve circles (for caves/tunnels/antfarms!)
function defMap(id, name, premium, biome, spec) {
  return {
    id, name, premium, biome,
    tagline: spec.tagline,
    spawns: spec.spawns,
    goals: spec.goals,
    polys: spec.polys || [],
    carves: spec.carves || [],     // [cx, cy, r] hollow caves & underground tunnels!
    rocks: spec.rocks || [],       // [cx, cy, r, onlyDirt]
    steel: spec.steel || [],       // [x, y, w, h]
    hazards: spec.hazards || [[6, 298, W - 12, 16]], // Custom hazard pits!
    vines: spec.vines || []
  };
}

// 22 COMPLETELY DIFFERENT LANDSCAPE ARENAS (6 Free + 16 Pro Paywall)
const ALL_MAPS = [
  // ========= 6 FREE MAPS =========
  defMap(0, 'Twin Ridge Valley', false, 'meadow', {
    tagline: 'Asymmetric canyon peaks with a deep granite vault',
    spawns: [{ x: 40, y: 108, dir: 1 }, { x: 600, y: 176, dir: -1 }],
    goals:  [{ x: 592, y: 126 }, { x: 48, y: 224 }],
    polys: [
      [[6,132],[152,132],[232,162],[298,104],[358,104],[372,174],[248,186],[146,168],[6,168]],
      [[404,136],[524,136],[634,136],[634,162],[414,164]],
      [[634,200],[494,200],[418,224],[358,224],[358,262],[520,264],[634,264]],
      [[172,226],[318,226],[328,260],[182,260]],
      [[6,236],[148,236],[156,274],[6,274]]
    ],
    rocks: [[312,140,26,true],[338,150,18,true],[216,214,18,false],[462,148,13,true]],
    steel: [[10,132,62,9],[560,136,68,9],[566,200,62,9],[10,236,68,9]],
    vines: [[190,174,22],[465,164,20],[250,260,20]]
  }),

  defMap(1, 'Ant-Farm Underworld', false, 'desert', {
    tagline: 'Solid sandstone earth! Dig & blast your own tunnels!',
    spawns: [{ x: 46, y: 98, dir: 1 }, { x: 594, y: 210, dir: -1 }],
    goals:  [{ x: 590, y: 98 }, { x: 48, y: 212 }],
    polys: [
      [[6,78],[634,78],[634,296],[6,296]] // Entire underground mountain!
    ],
    // Hollow starter chambers + winding caves + central crossroads
    carves: [
      [54,102,30],[112,108,24],[170,126,22],[240,148,26],[320,162,36],[404,146,24],[476,120,24],[584,102,32],
      [588,214,30],[520,218,24],[444,208,22],[320,224,26],[214,226,24],[138,218,22],[54,214,32],
      [320,98,26] // Open skylight hole!
    ],
    // Hard rock veins separating the upper and lower ant-farm roads!
    rocks: [[210,178,24,true],[320,192,22,true],[430,176,24,true],[272,118,16,true],[374,244,18,true]],
    steel: [[14,126,64,9],[558,126,66,9],[562,240,62,9],[14,240,66,9]],
    hazards: [[280,298,80,16]]
  }),

  defMap(2, 'Volcano Caldera', false, 'volcano', {
    tagline: 'Giant erupting cone in the center — climb over or blast through!',
    spawns: [{ x: 40, y: 218, dir: 1 }, { x: 600, y: 218, dir: -1 }],
    goals:  [{ x: 592, y: 120 }, { x: 48, y: 120 }],
    polys: [
      // Massive central volcanic cone!
      [[154,296],[262,82],[302,82],[320,118],[346,84],[382,84],[488,296]],
      // Left & right starter shelves
      [[6,242],[146,242],[168,274],[6,274]],
      [[494,242],[634,242],[634,274],[474,274]],
      // High cliff goals
      [[6,134],[118,134],[130,158],[6,158]],
      [[522,134],[634,134],[634,158],[510,158]]
    ],
    carves: [[322,94,22],[320,196,28]], // Crater throat + inner lava chamber
    rocks: [[274,174,24,true],[368,186,26,true],[320,248,28,true],[234,232,18,true]],
    steel: [[10,242,60,9],[570,242,60,9],[10,134,64,9],[566,134,64,9]],
    hazards: [[6,298,W-12,16],[304,108,34,14]] // Magma pool inside volcano rim too!
  }),

  defMap(3, 'Sky Archipelago', false, 'glacier', {
    tagline: 'High-wind floating ice islands — Stairs, Parachutes & Wind Mortars!',
    spawns: [{ x: 42, y: 92, dir: 1 }, { x: 598, y: 108, dir: -1 }],
    goals:  [{ x: 592, y: 236 }, { x: 48, y: 236 }],
    polys: [
      [[6,116],[134,116],[122,142],[6,142]],
      [[506,132],[634,132],[634,158],[518,158]],
      // Floating mid-sky islands!
      [[168,144],[266,138],[254,168],[176,170]],
      [[354,122],[462,130],[452,158],[364,154]],
      [[252,202],[388,198],[376,228],[266,230]],
      [[102,210],[194,218],[184,242],[112,240]],
      [[440,206],[534,196],[524,224],[450,228]],
      // Lower goal islands
      [[6,250],[124,250],[114,278],[6,278]],
      [[516,250],[634,250],[634,278],[526,278]]
    ],
    rocks: [[218,154,14,true],[406,142,15,true],[320,214,18,true]],
    steel: [[10,116,60,9],[570,132,60,9],[10,250,66,9],[564,250,66,9]]
  }),

  defMap(4, 'Jungle Canopy Bridges', false, 'jungle', {
    tagline: 'Double-decker jungle highway over bubbling acid swamp',
    spawns: [{ x: 40, y: 110, dir: 1 }, { x: 600, y: 110, dir: -1 }],
    goals:  [{ x: 592, y: 230 }, { x: 48, y: 230 }],
    polys: [
      // Upper rope-bridge canopy
      [[6,134],[182,134],[192,156],[6,156]],
      [[232,126],[412,134],[404,158],[242,154]],
      [[454,134],[634,134],[634,156],[446,156]],
      // Thick mossy temple pillars
      [[156,154],[202,154],[208,246],[150,246]],
      [[434,154],[484,154],[490,246],[428,246]],
      // Lower swamp floor
      [[6,244],[268,244],[278,274],[6,274]],
      [[356,244],[634,244],[634,274],[346,274]]
    ],
    carves: [[178,200,18],[458,200,18]],
    rocks: [[322,142,15,true],[178,176,14,true],[458,226,15,true],[290,240,14,false]],
    steel: [[10,134,60,9],[570,134,60,9],[10,244,66,9],[564,244,66,9]],
    vines: [[120,156,34],[280,156,38],[368,158,32],[520,156,34]]
  }),

  defMap(5, 'Neon Cyber Fortress', false, 'cyber', {
    tagline: 'Twin steel-backed cyber bunkers facing across a plasma moat!',
    spawns: [{ x: 42, y: 158, dir: 1 }, { x: 598, y: 158, dir: -1 }],
    goals:  [{ x: 590, y: 92 }, { x: 50, y: 92 }],
    polys: [
      // Left bunker + battlements
      [[6,106],[134,106],[142,130],[6,130]],
      [[6,182],[214,182],[226,210],[6,210]],
      [[168,116],[224,116],[228,184],[168,184]],
      // Right bunker (asymmetric taller turret)
      [[506,106],[634,106],[634,130],[498,130]],
      [[426,182],[634,182],[634,210],[414,210]],
      [[416,104],[472,104],[472,184],[412,184]],
      // Center plasma-bridge platform
      [[264,216],[376,204],[384,240],[256,244]],
      [[286,128],[354,136],[348,156],[292,154]]
    ],
    rocks: [[196,150,18,true],[444,144,20,true],[320,224,18,true]],
    steel: [[10,106,64,9],[566,106,64,9],[10,182,62,9],[568,182,62,9],[294,154,52,7]]
  }),

  // ========= 16 PRO PAYWALL MAPS =========
  defMap(6, 'Amethyst Pyramid', true, 'crystal', {
    tagline: 'Giant stepped crystal pyramid with treasure tunnel inside',
    spawns: [{ x: 38, y: 234, dir: 1 }, { x: 602, y: 234, dir: -1 }],
    goals:  [{ x: 594, y: 162 }, { x: 46, y: 162 }],
    polys: [
      [[124,264],[516,264],[464,208],[176,208]],
      [[188,208],[452,208],[402,152],[238,152]],
      [[252,152],[388,152],[320,76]],
      [[6,258],[132,258],[132,286],[6,286]],
      [[508,258],[634,258],[634,286],[508,286]],
      [[6,176],[112,176],[112,200],[6,200]],
      [[528,176],[634,176],[634,200],[528,200]]
    ],
    carves: [[320,232,26],[258,236,18],[382,236,18]],
    rocks: [[320,136,22,true],[256,184,18,true],[384,184,18,true]],
    steel: [[10,258,60,9],[570,258,60,9],[10,176,62,9],[568,176,62,9]]
  }),

  defMap(7, 'Half-Pipe Gorge', true, 'desert', {
    tagline: 'Giant sandstone bowl sweeping both armies into a center mosh pit!',
    spawns: [{ x: 42, y: 86, dir: 1 }, { x: 598, y: 94, dir: -1 }],
    goals:  [{ x: 592, y: 176 }, { x: 48, y: 184 }],
    polys: [
      [[6,110],[96,110],[182,192],[276,242],[364,242],[458,192],[544,118],[634,118],[634,296],[6,296]],
      [[6,198],[118,198],[124,224],[6,224]],
      [[522,190],[634,190],[634,218],[516,218]]
    ],
    carves: [[320,162,96],[172,150,52],[468,150,52],[320,276,26]],
    rocks: [[320,252,22,true],[214,224,18,true],[426,224,18,true]],
    steel: [[10,110,58,9],[572,118,58,9],[10,198,64,9],[566,190,64,9]]
  }),

  defMap(8, 'Swiss Cheese Caves', true, 'crystal', {
    tagline: 'Honeycomb cavern of linked pockets & rock-sealed shortcuts',
    spawns: [{ x: 44, y: 146, dir: 1 }, { x: 596, y: 146, dir: -1 }],
    goals:  [{ x: 590, y: 238 }, { x: 50, y: 238 }],
    polys: [[[6,82],[634,82],[634,296],[6,296]]],
    carves: [
      [54,150,32],[136,126,28],[228,154,32],[320,118,34],[412,154,32],[504,126,28],[586,150,32],
      [144,222,30],[248,240,28],[320,204,28],[392,240,28],[496,222,30],[54,242,32],[586,242,32]
    ],
    rocks: [[186,184,18,true],[282,168,16,true],[358,168,16,true],[454,184,18,true],[320,260,20,true]],
    steel: [[14,174,60,9],[566,174,60,9],[14,266,64,9],[562,266,64,9]]
  }),

  defMap(9, 'Obsidian Twin Towers', true, 'volcano', {
    tagline: 'Two massive lava-moated towers connected only by fragile sky ledges',
    spawns: [{ x: 40, y: 224, dir: 1 }, { x: 600, y: 98, dir: -1 }],
    goals:  [{ x: 592, y: 224 }, { x: 48, y: 98 }],
    polys: [
      [[6,112],[122,112],[132,140],[6,140]],
      [[518,122],[634,122],[634,148],[508,148]],
      [[6,248],[132,248],[138,280],[6,280]],
      [[508,248],[634,248],[634,280],[502,280]],
      // Two tall volcanic towers!
      [[174,94],[252,94],[264,288],[162,288]],
      [[388,108],[466,108],[478,288],[376,288]],
      // Tiny central lava stepping stone
      [[294,182],[346,174],[342,202],[298,204]]
    ],
    carves: [[212,162,22],[214,234,22],[426,176,22],[426,242,22]],
    rocks: [[212,126,18,true],[214,200,19,true],[426,142,18,true],[426,210,19,true]],
    steel: [[10,112,62,9],[568,122,62,9],[10,248,62,9],[568,248,62,9]]
  }),

  defMap(10, 'Glacier Slide', true, 'glacier', {
    tagline: 'Steep slippery alpine slopes plunging into freezing polar water',
    spawns: [{ x: 40, y: 84, dir: 1 }, { x: 600, y: 84, dir: -1 }],
    goals:  [{ x: 592, y: 234 }, { x: 48, y: 234 }],
    polys: [
      [[6,108],[118,108],[242,190],[212,216],[6,146]],
      [[634,108],[522,108],[398,190],[428,216],[634,146]],
      [[256,146],[384,146],[372,174],[268,174]],
      [[204,234],[436,234],[444,264],[196,264]],
      [[6,248],[146,248],[154,282],[6,282]],
      [[494,248],[634,248],[634,282],[486,282]]
    ],
    rocks: [[320,158,15,true],[320,248,20,true],[176,162,15,true],[464,162,15,true]],
    steel: [[10,108,58,9],[572,108,58,9],[10,248,64,9],[566,248,64,9]]
  }),

  defMap(11, 'Bramble Switchbacks', true, 'jungle', {
    tagline: 'Winding triple-tier jungle cliffs packed with ambush vines',
    spawns: [{ x: 40, y: 92, dir: 1 }, { x: 600, y: 214, dir: -1 }],
    goals:  [{ x: 592, y: 96 }, { x: 48, y: 218 }],
    polys: [
      [[6,116],[252,116],[262,138],[6,138]],
      [[386,110],[634,110],[634,136],[376,136]],
      [[144,174],[496,174],[506,198],[134,198]],
      [[6,232],[242,232],[254,262],[6,262]],
      [[396,238],[634,238],[634,268],[386,268]]
    ],
    rocks: [[212,126,13,true],[320,184,20,true],[424,186,15,true],[182,246,16,true]],
    steel: [[10,116,60,9],[568,110,62,9],[10,232,64,9],[568,238,62,9]],
    vines: [[140,138,28],[280,198,32],[360,198,28],[480,136,28]]
  }),

  defMap(12, 'Neon Overpass', true, 'cyber', {
    tagline: 'Elevated steel highway above a glowing underground subway',
    spawns: [{ x: 40, y: 112, dir: 1 }, { x: 600, y: 112, dir: -1 }],
    goals:  [{ x: 592, y: 222 }, { x: 48, y: 222 }],
    polys: [
      [[6,136],[264,136],[274,158],[6,158]],
      [[376,136],[634,136],[634,158],[366,158]],
      // Underground subway tube!
      [[84,198],[556,198],[556,274],[84,274]],
      [[6,236],[96,236],[96,274],[6,274]],
      [[544,236],[634,236],[634,274],[544,274]]
    ],
    carves: [[154,236,24],[234,236,24],[320,236,28],[406,236,24],[486,236,24]],
    rocks: [[204,234,14,false],[436,234,14,false],[320,204,16,true]],
    steel: [[10,136,60,9],[570,136,60,9],[10,236,64,9],[566,236,64,9],[264,136,112,7]] // Indestructible steel overpass span!
  }),

  defMap(13, 'Canyon Archway', true, 'desert', {
    tagline: 'Massive natural red-rock arch spanning an open wind chasm',
    spawns: [{ x: 42, y: 176, dir: 1 }, { x: 598, y: 176, dir: -1 }],
    goals:  [{ x: 592, y: 102 }, { x: 48, y: 102 }],
    polys: [
      [[6,116],[124,116],[134,142],[6,142]],
      [[516,116],[634,116],[634,142],[506,142]],
      [[6,200],[182,200],[228,128],[320,104],[412,128],[458,200],[634,200],[634,274],[444,274],[400,174],[320,152],[240,174],[196,274],[6,274]],
      // Lower canyon floor inside the arch
      [[244,242],[396,242],[404,270],[236,270]]
    ],
    rocks: [[320,126,20,true],[224,162,16,true],[416,162,16,true],[320,254,16,true]],
    steel: [[10,116,62,9],[568,116,62,9],[10,200,60,9],[570,200,60,9]]
  }),

  defMap(14, 'Hourglass Choke', true, 'volcano', {
    tagline: 'Funnel both armies into a single tiny explosive choke point!',
    spawns: [{ x: 42, y: 106, dir: 1 }, { x: 598, y: 106, dir: -1 }],
    goals:  [{ x: 592, y: 234 }, { x: 48, y: 234 }],
    polys: [
      [[6,130],[176,130],[286,184],[286,216],[168,162],[6,162]],
      [[634,130],[464,130],[354,184],[354,216],[472,162],[634,162]],
      // Upper hanging stalactite over the choke!
      [[268,6],[372,6],[344,126],[296,126]],
      [[6,248],[254,248],[266,280],[6,280]],
      [[386,248],[634,248],[634,280],[374,280]]
    ],
    rocks: [[320,100,20,true],[256,186,16,true],[384,186,16,true]],
    steel: [[10,130,60,9],[570,130,60,9],[10,248,64,9],[566,248,64,9]]
  }),

  defMap(15, 'Crystal Stalactites', true, 'crystal', {
    tagline: 'Hanging purple crystal spires & glowing bottom caverns',
    spawns: [{ x: 42, y: 196, dir: 1 }, { x: 598, y: 112, dir: -1 }],
    goals:  [{ x: 592, y: 224 }, { x: 48, y: 112 }],
    polys: [
      // Hanging ceiling stalactites (block high mortar arcs!)
      [[154,6],[208,6],[184,138]],
      [[294,6],[356,6],[324,154]],
      [[434,6],[490,6],[462,126]],
      // Asymmetric floors
      [[6,126],[134,126],[142,152],[6,152]],
      [[506,136],[634,136],[634,162],[498,162]],
      [[6,220],[238,220],[268,188],[384,188],[414,238],[634,238],[634,274],[6,274]]
    ],
    carves: [[324,234,30],[178,248,22],[468,256,20]],
    rocks: [[182,88,16,true],[324,104,20,true],[324,198,16,true]],
    steel: [[10,126,64,9],[566,136,64,9],[10,220,62,9],[566,238,64,9]]
  }),

  defMap(16, 'Iceberg Flotilla', true, 'glacier', {
    tagline: 'Jagged bobbing icebergs across a wide polar sea — watch the Wind!',
    spawns: [{ x: 40, y: 146, dir: 1 }, { x: 600, y: 146, dir: -1 }],
    goals:  [{ x: 592, y: 146 }, { x: 48, y: 146 }],
    polys: [
      [[6,170],[112,170],[126,238],[6,238]],
      [[148,188],[236,152],[264,218],[162,244]],
      [[288,136],[362,164],[376,226],[274,216]],
      [[404,174],[494,148],[508,228],[412,238]],
      [[528,170],[634,170],[634,238],[514,238]]
    ],
    rocks: [[204,196,17,true],[324,184,19,true],[456,194,17,true]],
    steel: [[10,170,64,9],[566,170,64,9]],
    hazards: [[6,284,W-12,30]]
  }),

  defMap(17, 'Ancient Temple Ruins', true, 'jungle', {
    tagline: 'Symmetry-breaking ruined ziggurat with collapsed columns',
    spawns: [{ x: 40, y: 222, dir: 1 }, { x: 600, y: 118, dir: -1 }],
    goals:  [{ x: 592, y: 222 }, { x: 48, y: 118 }],
    polys: [
      [[6,132],[144,132],[152,158],[6,158]],
      [[496,142],[634,142],[634,168],[488,168]],
      [[188,154],[312,126],[452,158],[442,190],[196,188]],
      [[6,246],[208,246],[218,280],[6,280]],
      [[252,226],[394,226],[404,264],[242,264]],
      [[434,246],[634,246],[634,280],[424,280]]
    ],
    rocks: [[262,158,18,true],[378,166,17,true],[322,244,18,true]],
    steel: [[10,132,64,9],[566,142,64,9],[10,246,64,9],[566,246,64,9]],
    vines: [[224,188,30],[320,188,26],[414,190,32]]
  }),

  defMap(18, 'Laser Grid Matrix', true, 'cyber', {
    tagline: 'Stacked floating cyber-decks with vertical blast shafts',
    spawns: [{ x: 40, y: 88, dir: 1 }, { x: 600, y: 220, dir: -1 }],
    goals:  [{ x: 592, y: 92 }, { x: 48, y: 222 }],
    polys: [
      [[6,112],[182,112],[182,134],[6,134]],
      [[224,112],[416,112],[416,134],[224,134]],
      [[458,106],[634,106],[634,130],[458,130]],
      [[92,174],[292,174],[292,198],[92,198]],
      [[348,174],[548,174],[548,198],[348,198]],
      [[6,236],[244,236],[244,264],[6,264]],
      [[396,244],[634,244],[634,272],[396,272]]
    ],
    rocks: [[320,122,15,true],[192,186,15,true],[448,186,15,true]],
    steel: [[10,112,62,9],[566,106,64,9],[10,236,64,9],[566,244,64,9]]
  }),

  defMap(19, 'Magma Pipework', true, 'volcano', {
    tagline: 'Twin underground lava tunnels separated by granite bulkheads',
    spawns: [{ x: 42, y: 112, dir: 1 }, { x: 598, y: 112, dir: -1 }],
    goals:  [{ x: 590, y: 224 }, { x: 50, y: 224 }],
    polys: [[[6,136],[634,136],[634,296],[6,296]]],
    carves: [
      [120,178,24],[220,186,24],[320,174,30],[420,186,24],[520,178,24],
      [60,232,32],[168,248,26],[320,248,28],[472,248,26],[580,232,32]
    ],
    rocks: [[170,184,18,true],[270,182,18,true],[370,182,18,true],[470,184,18,true],[320,214,18,true]],
    steel: [[10,136,62,9],[568,136,62,9],[14,254,64,9],[562,254,64,9]]
  }),

  defMap(20, 'Mesa Sky-Bridges', true, 'desert', {
    tagline: 'Tall slender desert mesas — knock enemies off with Bombs & Springs!',
    spawns: [{ x: 40, y: 102, dir: 1 }, { x: 600, y: 122, dir: -1 }],
    goals:  [{ x: 592, y: 220 }, { x: 48, y: 220 }],
    polys: [
      [[6,126],[112,126],[104,296],[6,296]],
      [[528,146],[634,146],[634,296],[536,296]],
      // Slender mesas rising from canyon floor!
      [[156,144],[226,144],[218,296],[164,296]],
      [[274,116],[366,116],[354,296],[286,296]],
      [[414,154],[484,154],[476,296],[422,296]]
    ],
    carves: [[54,224,32],[586,224,32],[192,226,24],[320,210,28],[450,226,24]],
    rocks: [[192,168,15,true],[320,148,22,true],[450,176,15,true]],
    steel: [[10,126,60,9],[570,146,60,9],[14,248,62,9],[564,248,62,9]]
  }),

  defMap(21, 'Apex Grand Citadel', true, 'crystal', {
    tagline: 'The ultimate 3-lane crystal fortress — Sky, Castle & Catacomb routes!',
    spawns: [{ x: 40, y: 146, dir: 1 }, { x: 600, y: 146, dir: -1 }],
    goals:  [{ x: 592, y: 230 }, { x: 48, y: 230 }],
    polys: [
      // Outer left/right courtyards
      [[6,170],[146,170],[154,200],[6,200]],
      [[494,170],[634,170],[634,200],[486,200]],
      // Central Grand Citadel Keep
      [[216,88],[424,88],[448,274],[192,274]],
      // Bottom goal sanctuaries
      [[6,244],[152,244],[158,280],[6,280]],
      [[488,244],[634,244],[634,280],[482,280]]
    ],
    carves: [
      [320,148,30],[256,164,22],[384,164,22],
      [320,228,32],[246,232,22],[394,232,22]
    ],
    rocks: [[320,104,18,true],[254,124,16,true],[386,124,16,true],[320,188,20,true]],
    steel: [[10,170,62,9],[568,170,62,9],[10,244,64,9],[566,244,64,9],[292,88,56,8]]
  })
];

const payload = {
  version: 3,
  orientation: 'landscape',
  width: W,
  height: H,
  total: ALL_MAPS.length,
  freeCount: ALL_MAPS.filter(m => !m.premium).length,
  premiumCount: ALL_MAPS.filter(m => m.premium).length,
  biomes: BIOMES,
  maps: ALL_MAPS
};

for (const out of [
  '/home/antigravity/burrow-brawl/shared/maps.json',
  '/home/antigravity/burrow-brawl/client-web/maps.json',
  '/home/antigravity/burrow-brawl/client-godot/data/maps.json'
]) {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(payload));
}

console.log(`Generated ${payload.total} DISTINCT LANDSCAPE MAPS (${W}x${H}, ${payload.freeCount} free, ${payload.premiumCount} Pro) across ${Object.keys(BIOMES).length} biomes!`);
