// Shared 22-map Landscape Loader & Grid Builder (640 x 320)
// Supports polygons, subterranean tunnel/cave carves, faceted granite boulders, steel decks, & custom hazard pits!
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'maps.json'), 'utf8'));

export const MAP_DATA = data;
export const BIOMES = data.biomes;
export const MAPS = data.maps;
export const MAP_W = data.width;
export const MAP_H = data.height;

export function buildMapGrid(grid, mapDef, W, H, mats) {
  const { EMPTY, DIRT, ROCK, STEEL, HAZARD } = mats;
  grid.fill(EMPTY);

  const fillRect = (x, y, w, h, m) => {
    const x0 = Math.max(0, x | 0), y0 = Math.max(0, y | 0);
    const x1 = Math.min(W - 1, (x + w - 1) | 0), y1 = Math.min(H - 1, (y + h - 1) | 0);
    for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) grid[yy * W + xx] = m;
  };
  const fillPoly = (pts, m) => {
    let minY = H, maxY = 0;
    for (const p of pts) { if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1]; }
    minY = Math.max(0, Math.floor(minY)); maxY = Math.min(H - 1, Math.ceil(maxY));
    for (let y = minY; y <= maxY; y++) {
      const xs = [];
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const yi = pts[i][1], yj = pts[j][1];
        if ((yi > y) !== (yj > y)) xs.push(pts[i][0] + ((y - yi) * (pts[j][0] - pts[i][0])) / (yj - yi));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k < xs.length; k += 2) {
        const xa = Math.max(0, Math.floor(xs[k])), xb = Math.min(W - 1, Math.ceil(xs[k + 1] ?? xs[k]));
        for (let x = xa; x <= xb; x++) grid[y * W + x] = m;
      }
    }
  };
  const carveCircle = (cx, cy, r) => {
    const x0 = Math.max(6, Math.floor(cx - r)), x1 = Math.min(W - 7, Math.ceil(cx + r));
    const y0 = Math.max(6, Math.floor(cy - r)), y1 = Math.min(H - 7, Math.ceil(cy + r));
    const r2 = r * r;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const dx = x - cx, dy = y - cy;
      if (dx * dx + dy * dy <= r2 && grid[y * W + x] === DIRT) grid[y * W + x] = EMPTY;
    }
  };
  const fillRock = (cx, cy, r, onlyDirt) => {
    const pad = r + 5;
    const x0 = Math.max(6, Math.floor(cx - pad)), x1 = Math.min(W - 7, Math.ceil(cx + pad));
    const y0 = Math.max(6, Math.floor(cy - pad)), y1 = Math.min(H - 7, Math.ceil(cy + pad));
    const seed = cx * 0.13 + cy * 0.07;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx, dy = y - cy;
        const ang = Math.atan2(dy, dx);
        const lim = r * (0.9 + 0.14 * Math.sin(ang * 3 + seed) + 0.08 * Math.cos(ang * 5 - seed * 1.4));
        if (dx * dx + dy * dy <= lim * lim) {
          const cur = grid[y * W + x];
          if (onlyDirt ? cur === DIRT : (cur === DIRT || cur === EMPTY)) grid[y * W + x] = ROCK;
        }
      }
    }
  };

  // Frame
  fillRect(0, 0, W, 6, STEEL);
  fillRect(0, H - 6, W, 6, STEEL);
  fillRect(0, 0, 6, H, STEEL);
  fillRect(W - 6, 0, 6, H, STEEL);

  // Dirt land masses
  for (const poly of (mapDef.polys || [])) fillPoly(poly, DIRT);
  // Hollow subterranean tunnels / caves / craters!
  for (const [cx, cy, r] of (mapDef.carves || [])) carveCircle(cx, cy, r);
  // Granite boulders (bomb-only!)
  for (const [cx, cy, r, onlyDirt] of (mapDef.rocks || [])) fillRock(cx, cy, r, onlyDirt);
  // Custom hazard pools (lava, acid, icewater, quicksand, plasma)
  for (const [x, y, w, h] of (mapDef.hazards || [[6, H - 22, W - 12, 16]])) fillRect(x, y, w, h, HAZARD);
  // Indestructible steel gate decks & bridges
  for (const [x, y, w, h] of (mapDef.steel || [])) fillRect(x, y, w, h, STEEL);
}

export const TEAM_NAMES = ['Mosskins', 'Embers', 'Frosties', 'Volts'];
export const FOUR_P_SPAWNS = [
  { x: 56,  y: 64, dir: 1 },
  { x: 584, y: 64, dir: -1 },
  { x: 224, y: 64, dir: 1 },
  { x: 416, y: 64, dir: -1 }
];
export const FOUR_P_GOALS = [
  { x: 392, y: 248 },
  { x: 248, y: 248 },
  { x: 576, y: 248 },
  { x: 64,  y: 248 }
];

// Perfectly balanced 4-lane Chaos arena layout on ANY of the 22 maps:
// Every team travels ~336-352px diagonally downward through contested mid-tier decks (y=172) to wide bottom burrows (y=248)!
export function apply4PlayerPads(grid, W, H, mats) {
  const { EMPTY, STEEL, HAZARD } = mats;
  const clearCircle = (cx, cy, r) => {
    const x0 = Math.max(6, Math.floor(cx - r)), x1 = Math.min(W - 7, Math.ceil(cx + r));
    const y0 = Math.max(6, Math.floor(cy - r)), y1 = Math.min(H - 26, Math.ceil(cy + r));
    const r2 = r * r;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if ((x - cx) ** 2 + (y - cy) ** 2 <= r2) grid[y * W + x] = EMPTY;
    }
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
  // 1. Upper launch pads with clean headroom + drop-lip breathing space for cave maps
  for (const sp of FOUR_P_SPAWNS) {
    clearCircle(sp.x, sp.y + 2, 24);
    clearCircle(sp.x + sp.dir * 34, sp.y + 28, 16);
    pad(sp.x, sp.y + 22, 58, false);
  }
  // 2. Contested mid-tier stepping decks (catches ALL 4 spawn drops safely at 86px drop!)
  clearCircle(140, 152, 24); pad(140, 172, 112, true);
  clearCircle(320, 152, 26); pad(320, 172, 156, true);
  clearCircle(500, 152, 24); pad(500, 172, 112, true);
  // 3. Wide lower goal burrows + connected lower causeway + dirt-only cave chimneys so underground maps flow too!
  const clearDirt = (cx, cy, r) => {
    const x0 = Math.max(6, Math.floor(cx - r)), x1 = Math.min(W - 7, Math.ceil(cx + r));
    const y0 = Math.max(6, Math.floor(cy - r)), y1 = Math.min(H - 26, Math.ceil(cy + r));
    const r2 = r * r;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if ((x - cx) ** 2 + (y - cy) ** 2 <= r2 && grid[y * W + x] === mats.DIRT) grid[y * W + x] = EMPTY;
    }
  };
  for (const vx of [210, 430]) { clearDirt(vx, 198, 16); clearDirt(vx, 224, 16); }
  for (const gl of FOUR_P_GOALS) { clearCircle(gl.x, gl.y - 4, 28); pad(gl.x, gl.y + 12, 82, false); }
  for (const bx of [156, 320, 484]) { clearCircle(bx, 244, 24); pad(bx, 260, 112, true); }
}
