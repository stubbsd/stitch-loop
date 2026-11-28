import { nextId, columnCountFor, depthTargetFor, LINKED_FROM, MYSTERY_FROM, mulberry32 } from "./config.js";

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

export function splitExact(total, maxPieces, rng, minSize = 4) {
  const pieces = [];
  let left = total;
  const hardMax = Math.max(1, Math.floor(total / minSize));
  const target = Math.max(1, Math.min(maxPieces, hardMax));
  const bands = [4, 5, 6, 8, 10, 12, 14, 16, 20, 24, 30, 40];
  for (let i = 0; i < target - 1 && left > minSize; i++) {
    const remainPieces = target - i;
    let share = Math.round(left / remainPieces);
    share = Math.max(minSize, Math.min(left - minSize * (remainPieces - 1), share));
    if (rng() < 0.7) {
      share = bands.reduce((best, b) => (Math.abs(b - share) < Math.abs(best - share) ? b : best), bands[0]);
      share = Math.max(minSize, Math.min(left - minSize, share));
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
  const { min: minDepth, max: maxDepth } = depthTargetFor(levelIndex);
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
  const firstColors = new Set(Object.keys(layers[0] || {}));

  // Split stitches into enough bobbins to fill deep, mixed columns.
  const colors = parsed.colorList.filter((c) => (parsed.counts[c] || 0) > 0);
  const targetDepth = minDepth + Math.round((maxDepth - minDepth) * (levelNo > 7 ? 0.75 : 0.4));
  const wantTotal = nCols * targetDepth;
  const maxParts = colors.map((c) => Math.max(1, Math.floor((parsed.counts[c] || 0) / 4)));
  const weight = colors.map((c) => parsed.counts[c] || 0);
  const weightSum = weight.reduce((a, b) => a + b, 0) || 1;
  const partsWant = colors.map((c, i) => {
    const fair = Math.round(wantTotal * (weight[i] / weightSum));
    return Math.max(1, Math.min(maxParts[i], fair));
  });
  let assignedParts = partsWant.reduce((a, b) => a + b, 0);
  // Stretch toward wantTotal if some colours can still split.
  let guard = 0;
  while (assignedParts < wantTotal && guard++ < 80) {
    let best = -1, room = 0;
    for (let i = 0; i < colors.length; i++) {
      const left = maxParts[i] - partsWant[i];
      if (left > room) { room = left; best = i; }
    }
    if (best < 0) break;
    partsWant[best]++;
    assignedParts++;
  }

  const items = []; // {color, count, depth}
  colors.forEach((color, ci) => {
    const total = parsed.counts[color] || 0;
    const parts = splitExact(total, partsWant[ci], rng);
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
  });
  // Shallow (early-peel) first, but shuffle same-depth so colours interleave.
  items.sort((a, b) => a.depth - b.depth || a.color.localeCompare(b.color) || b.count - a.count);
  const byDepth = [];
  for (const it of items) {
    (byDepth[it.depth] || (byDepth[it.depth] = [])).push(it);
  }
  const dealt = [];
  for (const group of byDepth) {
    if (!group) continue;
    for (let i = group.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = group[i]; group[i] = group[j]; group[j] = tmp;
    }
    dealt.push(...group);
  }

  const cols = Array.from({ length: nCols }, () => []);
  for (const it of dealt) {
    let best = 0;
    let bestScore = Infinity;
    for (let c = 0; c < nCols; c++) {
      const col = cols[c];
      if (col.length >= maxDepth) continue;
      const above = col[col.length - 1];
      const sameAsAbove = above && above.color === it.color ? 2.6 : 0;
      const sameAsTop = col[0] && col[0].color === it.color ? 0.4 : 0;
      const underMin = col.length < minDepth ? -8 : 0;
      const score = col.length * 2 + sameAsAbove + sameAsTop + underMin + c * 0.01;
      if (score < bestScore) { bestScore = score; best = c; }
    }
    // If every column is at max, fall back to the shortest.
    if (bestScore === Infinity) {
      // All columns are at max depth — merge this piece into a same-colour bobbin.
      let merged = false;
      for (const col of cols) {
        const hit = col.find((b) => b.color === it.color && !b.linkId);
        if (hit) { hit.count += it.count; merged = true; break; }
      }
      if (!merged) {
        const shortest = cols.reduce((b, col, c) => (col.length < cols[b].length ? c : b), 0);
        cols[shortest].push(makeBob(it.color, it.count));
      }
      continue;
    }
    cols[best].push(makeBob(it.color, it.count));
  }

  // Rebalance so every column sits in [minDepth, maxDepth] when we have enough bobbins.
  const totalBobs = cols.reduce((n, col) => n + col.length, 0);
  const canMin = Math.floor(totalBobs / nCols) >= minDepth;
  for (let guard = 0; guard < 40; guard++) {
    let long = 0, short = 0;
    for (let c = 0; c < nCols; c++) {
      if (cols[c].length > cols[long].length) long = c;
      if (cols[c].length < cols[short].length) short = c;
    }
    const tooLong = cols[long].length > maxDepth;
    const tooShort = canMin && cols[short].length < minDepth;
    if (!tooLong && !tooShort && cols[long].length - cols[short].length <= 1) break;
    if (cols[long].length - cols[short].length < 2) break;
    cols[short].push(cols[long].pop());
  }

  const difficulty = levelNo <= 2 ? 0 : levelNo <= 7 ? 1 : levelNo <= 14 ? 2 : levelNo <= 20 ? 3 : 4;

  // Bury some early-peel bobbins so the player must open the right column
  // to uncover the colour they need. Wrong order parks leftovers and fills the rack.
  const swaps = difficulty === 0 ? 1 : difficulty === 1 ? 3 : difficulty * 2;
  for (let s = 0; s < swaps; s++) {
    const c = Math.floor(rng() * nCols);
    if (cols[c].length >= 2) {
      const j = 1 + Math.floor(rng() * (cols[c].length - 1));
      const tmp = cols[c][0];
      cols[c][0] = cols[c][j];
      cols[c][j] = tmp;
    }
  }

  // Mix colours within a column so the order of sending matters.
  if (colors.length >= 2) {
    for (let c = 0; c < nCols; c++) {
      const hues = new Set(cols[c].map((b) => b.color));
      if (hues.size > 1 || !cols[c].length) continue;
      const only = cols[c][0].color;
      let done = false;
      for (let d = 0; d < nCols && !done; d++) {
        if (d === c) continue;
        for (let i = 1; i < cols[d].length; i++) {
          if (cols[d][i].color === only) continue;
          // Swap a buried bobbin so this column is no longer monochrome.
          const j = Math.max(1, cols[c].length - 1);
          const tmp = cols[c][j];
          cols[c][j] = cols[d][i];
          cols[d][i] = tmp;
          done = true;
          break;
        }
      }
    }
  }

  // Always leave at least one legal first send (an outermost colour on top).
  const hasLegalTop = cols.some((col) => col[0] && firstColors.has(col[0].color));
  if (!hasLegalTop) {
    outer: for (let c = 0; c < nCols; c++) {
      for (let i = 1; i < cols[c].length; i++) {
        if (firstColors.has(cols[c][i].color)) {
          const tmp = cols[c][0];
          cols[c][0] = cols[c][i];
          cols[c][i] = tmp;
          break outer;
        }
      }
    }
  }

  // Majority colour on the outermost peel — the shell the player must open first.
  let majority = null, majorityN = -1;
  for (const [c, n] of Object.entries(layers[0] || {})) {
    if (n > majorityN) { majorityN = n; majority = c; }
  }

  const legalTopCols = () => {
    const out = [];
    for (let c = 0; c < nCols; c++) if (cols[c][0] && firstColors.has(cols[c][0].color)) out.push(c);
    return out;
  };
  const buryTop = (c) => {
    for (let d = 0; d < nCols; d++) {
      for (let i = 1; i < cols[d].length; i++) {
        if (!cols[d][i] || firstColors.has(cols[d][i].color)) continue;
        const tmp = cols[c][0]; cols[c][0] = cols[d][i]; cols[d][i] = tmp;
        return true;
      }
    }
    return false;
  };
  const promoteColor = (color, colIndex) => {
    for (let d = 0; d < nCols; d++) {
      for (let i = 0; i < cols[d].length; i++) {
        if (cols[d][i].color !== color) continue;
        if (d === colIndex && i === 0) return;
        const tmp = cols[colIndex][0];
        cols[colIndex][0] = cols[d][i];
        cols[d][i] = tmp;
        return;
      }
    }
  };
  // L8–30 keep a single legal opening (naive play still fills the rack).
  // L31+ pictures have a multicolour rim, so two different rim colours must
  // be reachable on top or the shell cannot be opened; every rim colour also
  // sits in the top 3 of some column so the next peel is not buried at depth 8.
  const ensureRimAccess = () => {
    if (levelNo < 8) return;
    const want = levelNo >= 31 ? 2 : 1;
    let legal = legalTopCols();
    if (majority && !legal.some((c) => cols[c][0].color === majority)) {
      promoteColor(majority, legal[0] ?? 0);
      legal = legalTopCols();
    }
    if (want >= 2) {
      const have = new Set(legal.map((c) => cols[c][0].color));
      const second = Object.keys(layers[0] || {})
        .filter((c) => c !== majority)
        .sort((a, b) => (layers[0][b] || 0) - (layers[0][a] || 0))[0];
      if (second && !have.has(second)) {
        const dest = [...Array(nCols).keys()].find((c) => !legal.includes(c)) ?? legal[1] ?? 0;
        promoteColor(second, dest);
      }
    }
    legal = legalTopCols();
    const scored = legal.slice().sort((a, b) => {
      const ac = cols[a][0].color, bc = cols[b][0].color;
      if (ac === majority && bc !== majority) return -1;
      if (bc === majority && ac !== majority) return 1;
      return 0;
    });
    const keep = new Set();
    const seen = new Set();
    for (const c of scored) {
      if (keep.size >= want) break;
      const colr = cols[c][0].color;
      if (seen.has(colr) && keep.size + 1 < want) {
        // Prefer a different rim colour for the second opening when we can.
        const laterDiverse = scored.some((x, i) => i > scored.indexOf(c) && !seen.has(cols[x][0].color));
        if (laterDiverse) continue;
      }
      keep.add(c);
      seen.add(colr);
    }
    for (const c of legal) if (!keep.has(c)) buryTop(c);

    for (const color of firstColors) {
      if (cols.some((col) => col.slice(0, 3).some((b) => b && b.color === color))) continue;
      let found = null;
      outer: for (let d = 0; d < nCols; d++) {
        for (let i = 3; i < cols[d].length; i++) {
          if (cols[d][i].color === color) { found = [d, i]; break outer; }
        }
      }
      if (!found) continue;
      const destC = (keep.size ? [...keep][0] : found[0]);
      const destI = Math.min(2, Math.max(1, cols[destC].length - 1));
      const tmp = cols[destC][destI];
      cols[destC][destI] = cols[found[0]][found[1]];
      cols[found[0]][found[1]] = tmp;
    }
  };
  ensureRimAccess();

  // From L8, a single useful send should not peel the whole shell in one lap,
  // or a greedy player would expose buried colours before leftovers park.
  const giveExtra = (color, n, avoid) => {
    if (n <= 0) return;
    const hit = cols.flat().find((b) => b !== avoid && b.color === color && !b.linkId);
    if (hit) { hit.count += n; return; }
    const dest = cols.reduce((best, c, i) => (c.length < cols[best].length ? i : best), 0);
    cols[dest].push(makeBob(color, n));
  };

  if (levelNo >= 8) {
    const cap = levelNo < 15 ? 3 : levelNo < 22 ? 5 : 6;
    for (const col of cols) {
      const top = col[0];
      if (!top || !firstColors.has(top.color)) continue;
      if (top.count <= cap) continue;
      const extra = top.count - cap;
      top.count = cap;
      giveExtra(top.color, extra, top);
    }
  }

  // From L8, the second bobbin in a trap column should also be a hidden
  // colour, and the legal column's follow-up first-layer bobbin stays small,
  // so a greedy player fills the rack before the shell cracks.
  if (levelNo >= 8) {
    let keepCol = -1;
    for (let c = 0; c < nCols; c++) {
      if (cols[c][0] && firstColors.has(cols[c][0].color)) { keepCol = c; break; }
    }
    const cap2 = levelNo < 15 ? 3 : 5;
    if (keepCol >= 0 && cols[keepCol][1] && firstColors.has(cols[keepCol][1].color) && cols[keepCol][1].count > cap2) {
      const extra = cols[keepCol][1].count - cap2;
      cols[keepCol][1].count = cap2;
      giveExtra(cols[keepCol][1].color, extra, cols[keepCol][1]);
    }
    for (let c = 0; c < nCols; c++) {
      if (c === keepCol) continue;
      if (cols[c][1] && !firstColors.has(cols[c][1].color)) continue;
      let swapped = false;
      for (let d = 0; d < nCols && !swapped; d++) {
        for (let i = 2; i < cols[d].length; i++) {
          if (!cols[d][i] || firstColors.has(cols[d][i].color)) continue;
          if (!cols[c][1]) { cols[c].push(cols[d][i]); cols[d].splice(i, 1); }
          else { const tmp = cols[c][1]; cols[c][1] = cols[d][i]; cols[d][i] = tmp; }
          swapped = true;
          break;
        }
      }
    }
  }

  // Split oversized bobbins before linking so a linked send cannot dump 40+ leftovers.
  const MAX_COUNT = 24;
  const splitOversized = () => {
    const pieces = [];
    for (const col of cols) {
      for (const b of col) {
        while (b.count > MAX_COUNT) {
          pieces.push({ color: b.color, count: MAX_COUNT, mystery: !!b.mystery, skipLink: !!b.linkId });
          b.count -= MAX_COUNT;
        }
      }
    }
    for (const it of pieces) {
      const dest = cols.reduce((best, c, i) => (c.length < cols[best].length ? i : best), 0);
      const nb = makeBob(it.color, it.count);
      if (it.mystery && cols[dest].length > 0) { nb.mystery = true; nb.revealed = false; }
      cols[dest].push(nb);
    }
  };
  splitOversized();

  // Linked pairs from level 8: join two adjacent column tops (or same-depth neighbours).
  if (levelNo >= LINKED_FROM && nCols >= 2) {
    const pairs = levelNo >= 22 ? 2 : 1;
    const used = new Set();
    let made = 0;
    for (let attempt = 0; attempt < 16 && made < pairs; attempt++) {
      const c = Math.floor(rng() * (nCols - 1));
      if (used.has(c) || used.has(c + 1)) continue;
      const depth = made === 0 ? 0 : (difficulty >= 3 && rng() < 0.4 ? 1 : 0);
      const a = cols[c][depth];
      const b = cols[c + 1][depth];
      if (!a || !b) continue;
      if (a.linkId || b.linkId) continue;
      if (a.count > MAX_COUNT || b.count > MAX_COUNT) continue;
      // Don't chain a legal first-layer top to a large non-rim partner —
      // that parks a leftover bigger than the opening it creates.
      const aLegal = firstColors.has(a.color);
      const bLegal = firstColors.has(b.color);
      if (depth === 0 && aLegal !== bLegal && (a.count > 12 || b.count > 12)) continue;
      if (levelNo >= 31 && depth === 0 && (aLegal || bLegal)) continue;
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
    const tryMark = (c, i) => {
      const b = cols[c][i];
      if (!b || b.mystery) return false;
      if (i <= 2 && firstColors.has(b.color)) return false;
      b.mystery = true;
      b.revealed = false;
      return true;
    };
    let marked = 0;
    // Prefer slots directly under a top so the next send reveals the mystery.
    for (let c = 0; c < nCols && marked < want; c++) {
      if (tryMark(c, 1)) marked++;
    }
    for (let c = 0; c < nCols && marked < want; c++) {
      for (let i = 2; i < cols[c].length && marked < want; i++) {
        if (tryMark(c, i)) marked++;
      }
    }
    if (!cols.some((col) => col[1] && col[1].mystery)) {
      for (let c = 0; c < nCols; c++) {
        if (tryMark(c, 1)) break;
      }
    }
    if (!cols.some((col) => col[1] && col[1].mystery)) {
      outerMys: for (let c = 0; c < nCols; c++) {
        for (let i = 2; i < cols[c].length; i++) {
          if (!cols[c][i] || firstColors.has(cols[c][i].color)) continue;
          const tmp = cols[c][1];
          if (!tmp) break;
          cols[c][1] = cols[c][i];
          cols[c][i] = tmp;
          cols[c][1].mystery = true;
          cols[c][1].revealed = false;
          break outerMys;
        }
      }
    }
  }

  // Split anything that grew past the cap during later tweaks (including linked).
  splitOversized();
  // Re-assert rim access after split/link/mystery shuffled the stacks.
  ensureRimAccess();
  if (levelNo >= 8) {
    const cap = levelNo < 15 ? 3 : levelNo < 22 ? 5 : 6;
    for (const col of cols) {
      const top = col[0];
      if (!top || !firstColors.has(top.color) || top.count <= cap) continue;
      const extra = top.count - cap;
      top.count = cap;
      giveExtra(top.color, extra, top);
    }
  }
  splitOversized();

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
