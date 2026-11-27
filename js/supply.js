import { nextId, columnCountFor, LINKED_FROM, MYSTERY_FROM, mulberry32 } from "./config.js";

function walkLine(pixels, filled, axis, index, fromEnd) {
  const h = pixels.length, w = pixels[0].length;
  const n = axis === "row" ? w : h;
  const start = fromEnd ? n - 1 : 0;
  const step = fromEnd ? -1 : 1;
  for (let i = start; i >= 0 && i < n; i += step) {
    const r = axis === "row" ? index : i;
    const c = axis === "row" ? i : index;
    const ch = pixels[r][c];
    if (!ch) continue;
    if (filled[r][c]) continue;
    return { r, c, color: ch };
  }
  return null;
}

/** Peel the picture outside-in, returning an array of {color: count} layers. */
export function peelLayers(pixels) {
  const h = pixels.length, w = pixels[0].length;
  const filled = pixels.map((row) => row.map((ch) => !ch));
  const layers = [];
  for (let guard = 0; guard < w * h + 2; guard++) {
    const seen = new Set();
    const hits = [];
    const add = (hit) => {
      if (!hit) return;
      const k = hit.r + "," + hit.c;
      if (seen.has(k)) return;
      seen.add(k);
      hits.push(hit);
    };
    for (let r = 0; r < h; r++) {
      add(walkLine(pixels, filled, "row", r, false));
      add(walkLine(pixels, filled, "row", r, true));
    }
    for (let c = 0; c < w; c++) {
      add(walkLine(pixels, filled, "col", c, false));
      add(walkLine(pixels, filled, "col", c, true));
    }
    if (!hits.length) break;
    const layer = {};
    for (const hit of hits) {
      filled[hit.r][hit.c] = true;
      layer[hit.color] = (layer[hit.color] || 0) + 1;
    }
    layers.push(layer);
  }
  return layers;
}

export function splitExact(total, maxPieces, rng) {
  const pieces = [];
  let left = total;
  const target = Math.max(1, Math.min(maxPieces, 1 + Math.floor(total / 16)));
  const bands = [6, 8, 10, 12, 14, 16, 20, 24, 30, 40];
  for (let i = 0; i < target - 1 && left > 5; i++) {
    const remainPieces = target - i;
    let share = Math.round(left / remainPieces);
    share = Math.max(4, Math.min(left - 4 * (remainPieces - 1), share));
    if (rng() < 0.75) {
      share = bands.reduce((best, b) => (Math.abs(b - share) < Math.abs(best - share) ? b : best), bands[0]);
      share = Math.max(4, Math.min(left - 4, share));
    }
    pieces.push(share);
    left -= share;
  }
  if (left > 0) pieces.push(left);
  return pieces;
}

function makeBob(color, count, extra = {}) {
  const b = { id: nextId(), color, count, revealed: true };
  if (extra.linkId) b.linkId = extra.linkId;
  if (extra.mystery) {
    b.mystery = true;
    b.revealed = false;
  }
  return b;
}

/**
 * Build stacked supply columns. columns[c][0] is the tappable top.
 * Capacity per colour equals the pixel count exactly.
 */
export function packColumns(parsed, levelIndex, rng) {
  const nCols = columnCountFor(levelIndex);
  const levelNo = levelIndex + 1;
  const layers = peelLayers(parsed.pixels);
  const firstLayer = new Map();
  const layerAmount = {};
  parsed.colorList.forEach((c) => { layerAmount[c] = []; });
  layers.forEach((layer, d) => {
    for (const [color, n] of Object.entries(layer)) {
      if (!firstLayer.has(color)) firstLayer.set(color, d);
      if (!layerAmount[color]) layerAmount[color] = [];
      layerAmount[color][d] = (layerAmount[color][d] || 0) + n;
    }
  });

  const items = []; // {color, count, depth}
  for (const color of parsed.colorList) {
    const total = parsed.counts[color] || 0;
    if (total <= 0) continue;
    const maxPieces = Math.min(nCols + 1, 1 + Math.floor(total / 14));
    const parts = splitExact(total, maxPieces, rng);
    let assigned = 0;
    const byLayer = layerAmount[color] || [];
    for (const n of parts) {
      let depth = firstLayer.get(color) || 0;
      let acc = 0;
      for (let i = 0; i < byLayer.length; i++) {
        acc += byLayer[i] || 0;
        if (acc > assigned) { depth = i; break; }
      }
      items.push({ color, count: n, depth });
      assigned += n;
    }
  }
  items.sort((a, b) => a.depth - b.depth || a.color.localeCompare(b.color) || b.count - a.count);

  const cols = Array.from({ length: nCols }, () => []);
  // Deal shallow items first so tops are early-peel colours.
  for (const it of items) {
    let best = 0;
    let bestScore = Infinity;
    for (let c = 0; c < nCols; c++) {
      const len = cols[c].length;
      // Prefer shorter columns; slight bias to spread colours.
      const sameTop = cols[c][0] && cols[c][0].color === it.color && it.depth === 0 ? 0.4 : 0;
      const score = len * 2 + sameTop + (c * 0.01);
      if (score < bestScore) { bestScore = score; best = c; }
    }
    cols[best].push(makeBob(it.color, it.count));
  }

  // Mid / late: bury a few shallow bobbins so the player must reveal.
  const difficulty = levelNo <= 4 ? 0 : levelNo <= 10 ? 1 : levelNo <= 20 ? 2 : 3;
  if (difficulty >= 1) {
    const swaps = difficulty;
    for (let s = 0; s < swaps; s++) {
      const c = Math.floor(rng() * nCols);
      if (cols[c].length >= 2) {
        const j = 1 + Math.floor(rng() * (cols[c].length - 1));
        // Don't bury the only remaining copy of an outermost colour too often
        // on early mid-game — still swap for texture.
        const tmp = cols[c][0];
        cols[c][0] = cols[c][j];
        cols[c][j] = tmp;
      }
    }
  }

  // Linked pairs from level 8: join two adjacent column tops (or same-depth neighbours).
  if (levelNo >= LINKED_FROM && nCols >= 2) {
    const pairs = levelNo >= 22 ? 2 : 1;
    const used = new Set();
    let made = 0;
    for (let attempt = 0; attempt < 12 && made < pairs; attempt++) {
      const c = Math.floor(rng() * (nCols - 1));
      if (used.has(c) || used.has(c + 1)) continue;
      const depth = difficulty >= 2 && rng() < 0.45 ? 1 : 0;
      const a = cols[c][depth];
      const b = cols[c + 1][depth];
      if (!a || !b) continue;
      if (a.linkId || b.linkId) continue;
      const id = "L" + nextId();
      a.linkId = id;
      b.linkId = id;
      used.add(c);
      used.add(c + 1);
      made++;
    }
  }

  // Mystery bobbins from level 15: hide some buried (not currently top) bobbins.
  if (levelNo >= MYSTERY_FROM) {
    const want = levelNo >= 24 ? 3 : levelNo >= 18 ? 2 : 1;
    let marked = 0;
    for (let c = 0; c < nCols && marked < want; c++) {
      for (let i = 1; i < cols[c].length && marked < want; i++) {
        const b = cols[c][i];
        if (b.mystery) continue;
        if (rng() < 0.55 || marked === 0) {
          b.mystery = true;
          b.revealed = false;
          marked++;
        }
      }
    }
  }

  // Reveal any current tops (mystery only applies while buried).
  for (const col of cols) {
    if (col[0]) {
      col[0].revealed = true;
    }
  }

  return cols;
}

export function verifyColumns(columns, counts) {
  const supplied = {};
  for (const col of columns) {
    for (const b of col) {
      supplied[b.color] = (supplied[b.color] || 0) + b.count;
    }
  }
  const ok = {};
  for (const [c, n] of Object.entries(counts)) {
    ok[c] = (supplied[c] || 0) >= n;
  }
  return { supplied, ok, all: Object.values(ok).every(Boolean), exact: Object.keys(counts).every((c) => (supplied[c] || 0) === counts[c]) };
}

export function cloneColumns(columns) {
  return columns.map((col) => col.map((b) => ({ ...b })));
}
