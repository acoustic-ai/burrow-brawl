// Shared 22-map loader & terrain grid builder for Burrow Brawl
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'maps.json'), 'utf8'));

export const MAP_DATA = data;
export const THEMES = data.themes;
export const MAPS = data.maps;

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
  const fillRock = (cx, cy, r, onlyDirt) => {
    const pad = r + 5;
    const x0 = Math.max(0, Math.floor(cx - pad)), x1 = Math.min(W - 1, Math.ceil(cx + pad));
    const y0 = Math.max(0, Math.floor(cy - pad)), y1 = Math.min(H - 1, Math.ceil(cy + pad));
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

  // Frame + Lava pit
  fillRect(0, 0, W, 6, STEEL);
  fillRect(0, H - 6, W, 6, STEEL);
  fillRect(0, 0, 6, H, STEEL);
  fillRect(W - 6, 0, 6, H, STEEL);
  fillRect(6, 534, W - 12, 20, HAZARD);

  for (const poly of mapDef.polys) fillPoly(poly, DIRT);
  for (const [cx, cy, r, onlyDirt] of mapDef.rocks) fillRock(cx, cy, r, onlyDirt);
  for (const [x, y, w, h] of mapDef.steel) fillRect(x, y, w, h, STEEL);
}
