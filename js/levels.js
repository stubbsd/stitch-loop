import { mulberry32, nextId } from "./config.js";
import { packColumns, verifyColumns } from "./supply.js";
import { HANDMADE, KEY } from "./pictures.js";
import { generateEndless } from "./endless.js";

export { HANDMADE, KEY };
export const LETTER = Object.fromEntries(Object.entries(KEY).map(([k, v]) => [v, k]));

export function parseRows(rows) {
  const h = rows.length;
  const w = rows[0].length;
  const pixels = [];
  const counts = {};
  const colorSet = [];
  for (let r = 0; r < h; r++) {
    const line = [];
    for (let c = 0; c < w; c++) {
      const ch = rows[r][c];
      const color = KEY[ch] || null;
      line.push(color);
      if (color) {
        counts[color] = (counts[color] || 0) + 1;
        if (!colorSet.includes(color)) colorSet.push(color);
      }
    }
    pixels.push(line);
  }
  return { w, h, pixels, counts, colorList: colorSet };
}


export function pictureMetrics(pixels) {
  const h = pixels.length, w = pixels[0].length;
  let r0 = h, c0 = w, r1 = -1, c1 = -1, n = 0, edges = 0, regions = 0;
  const colors = new Set();
  const seen = new Set();
  const key = (r, c) => r + "," + c;
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const col = pixels[r][c];
      if (!col) continue;
      colors.add(col);
      n++;
      if (r < r0) r0 = r; if (r > r1) r1 = r;
      if (c < c0) c0 = c; if (c > c1) c1 = c;
      if (c + 1 < w && pixels[r][c + 1] && pixels[r][c + 1] !== col) edges++;
      if (r + 1 < h && pixels[r + 1][c] && pixels[r + 1][c] !== col) edges++;
    }
  }
  const flood = (r0, c0, color) => {
    const st = [[r0, c0]];
    seen.add(key(r0, c0));
    while (st.length) {
      const [r, c] = st.pop();
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const rr = r + dr, cc = c + dc;
        if (rr < 0 || cc < 0 || rr >= h || cc >= w) continue;
        if (pixels[rr][cc] !== color) continue;
        const k = key(rr, cc);
        if (seen.has(k)) continue;
        seen.add(k);
        st.push([rr, cc]);
      }
    }
  };
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
    if (pixels[r][c] && !seen.has(key(r, c))) { regions++; flood(r, c, pixels[r][c]); }
  }
  const contentW = r1 < 0 ? 0 : (c1 - c0 + 1);
  const contentH = r1 < 0 ? 0 : (r1 - r0 + 1);
  return {
    w, h, contentW, contentH, area: contentW * contentH,
    pixels: n, colors: colors.size, edges, regions,
    detail: edges + regions * 2,
  };
}

/** Target picture size / colour count for a 1-based level number. */
export function pictureTarget(levelNo) {
  if (levelNo <= 5) return { w: 10 + levelNo, h: 10 + Math.min(2, levelNo), colors: 2, minPixels: 50 + levelNo * 8, minDetail: 8 + levelNo };
  if (levelNo <= 10) return { w: 13 + (levelNo - 5), h: 13 + (levelNo - 5), colors: levelNo <= 7 ? 3 : (levelNo === 10 ? 4 : 3), minPixels: 90 + (levelNo - 5) * 18, minDetail: 14 + (levelNo - 5) * 3 };
  if (levelNo <= 20) return { w: 16 + Math.floor((levelNo - 10) * 0.4), h: 16 + Math.floor((levelNo - 10) * 0.8), colors: levelNo < 17 ? 4 : 5, minPixels: 180 + (levelNo - 10) * 22, minDetail: 30 + (levelNo - 10) * 5 };
  if (levelNo <= 30) return { w: 21 + Math.floor((levelNo - 20) * 0.7), h: 22 + Math.floor((levelNo - 20) * 0.8), colors: Math.min(8, 5 + Math.floor((levelNo - 20) / 3)), minPixels: 400 + (levelNo - 20) * 30, minDetail: 80 + (levelNo - 20) * 6 };
  const after = levelNo - 30;
  // Endless pictures use a moderate palette. The ramp is size (already at the
  // 28×32 cap), detail, shape complexity and a harder pack — not more colours.
  return {
    w: 28,
    h: 32,
    colors: Math.min(6, 4 + Math.floor((after - 1) / 25)), // 4, then 5 from L56, 6 from L81
    minPixels: 600,  // icon on the dark plate; 70–90% of 28×32 is the subject
    minDetail: 180 + after * 4,
  };
}

/** Split a colour's thread supply into several bobbins (sensible size bands). */
export function splitSupply(total, rng, maxPieces) {
  const pieces = [];
  let left = total;
  const targetPieces = Math.max(1, Math.min(maxPieces, 1 + Math.floor(total / 14) + (rng() < 0.4 ? 1 : 0)));
  for (let i = 0; i < targetPieces - 1 && left > 6; i++) {
    const share = Math.max(4, Math.min(left - 4 * (targetPieces - i - 1), Math.round(left / (targetPieces - i) * (0.6 + rng() * 0.8))));
    // bias toward size bands 8 / 20 / 40
    const bands = [8, 10, 12, 16, 20, 24, 30, 40];
    let pick = share;
    if (rng() < 0.7) {
      pick = bands.reduce((best, b) => (Math.abs(b - share) < Math.abs(best - share) ? b : best), bands[0]);
      pick = Math.max(4, Math.min(left - 4, pick));
    }
    pieces.push(pick);
    left -= pick;
  }
  if (left > 0) pieces.push(left);
  return pieces;
}

/* ---------------- procedural pictures ---------------- */

export function generateProcedural(index, rng) {
  return generateEndless(index, rng, pictureTarget(index + 1));
}

export function buildLevel(index, seed) {
  const s = seed == null ? (index + 1) * 9973 + 17 : seed;
  const rng = mulberry32(s >>> 0);
  let spec;
  if (index < HANDMADE.length) {
    spec = HANDMADE[index];
  } else {
    // Picture is keyed only by level index so retries always show the same art.
    spec = generateEndless(index, rng, pictureTarget(index + 1));
  }
  const parsed = parseRows(spec.rows);
  const columns = packColumns(parsed, index, rng);
  return {
    index,
    name: spec.name,
    w: parsed.w,
    h: parsed.h,
    pixels: parsed.pixels,
    counts: parsed.counts,
    colorList: parsed.colorList,
    columns,
    seed: s,
    procedural: index >= HANDMADE.length,
  };
}

export function verifySupply(level) {
  return verifyColumns(level.columns, level.counts);
}
