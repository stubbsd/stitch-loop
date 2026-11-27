import { mulberry32, nextId } from "./config.js";
import { packColumns, verifyColumns } from "./supply.js";
import { HANDMADE, KEY } from "./pictures.js";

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
  return {
    w: 28,
    h: 32,
    colors: 8,
    minPixels: 896,
    minDetail: 180 + after * 4,
  };
}

function shuffle(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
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

function blank(w, h) {
  return Array.from({ length: h }, () => Array(w).fill("."));
}

function setp(g, c, r, ch) {
  if (r >= 0 && r < g.length && c >= 0 && c < g[0].length) g[r][c] = ch;
}

function fillDisk(g, cx, cy, rad, ch) {
  const r2 = rad * rad;
  for (let r = 0; r < g.length; r++) {
    for (let c = 0; c < g[0].length; c++) {
      const dx = c - cx, dy = r - cy;
      if (dx * dx + dy * dy <= r2) g[r][c] = ch;
    }
  }
}

function fillRect(g, x, y, w, h, ch) {
  for (let r = y; r < y + h; r++) for (let c = x; c < x + w; c++) setp(g, c, r, ch);
}

function ring(g, cx, cy, rOut, rIn, ch) {
  const o2 = rOut * rOut, i2 = rIn * rIn;
  for (let r = 0; r < g.length; r++) {
    for (let c = 0; c < g[0].length; c++) {
      const d = (c - cx) ** 2 + (r - cy) ** 2;
      if (d <= o2 && d >= i2) g[r][c] = ch;
    }
  }
}

const PROC_PAL = ["R", "C", "M", "P", "G", "V", "S", "U"];

export function generateProcedural(index, rng) {
  const target = pictureTarget(index + 1);
  const nCol = target.colors;
  const order = ["R", "G", "M", "S", "V", "U", "C", "P"];
  const colors = [];
  const start = Math.floor(rng() * order.length);
  for (let i = 0; i < order.length && colors.length < nCol; i++) {
    colors.push(order[(start + i * 3) % order.length]);
  }
  for (const ch of PROC_PAL) if (colors.length < nCol && !colors.includes(ch)) colors.push(ch);

  const w = target.w, h = target.h;
  const paint = (kind) => {
    const g = blank(w, h);
    const cx = (w - 1) / 2, cy = (h - 1) / 2;
    if (kind === 0) {
      const maxR = Math.min(w, h) / 2 - 0.5;
      for (let i = 0; i < nCol; i++) {
        const rOut = maxR * (1 - i / (nCol + 0.2));
        const rIn = maxR * (1 - (i + 1) / (nCol + 0.2));
        ring(g, cx, cy, rOut, Math.max(0, rIn), colors[i]);
      }
    } else if (kind === 1) {
      fillRect(g, 1, 1, w - 2, h - 2, colors[0]);
      const blobs = 6 + nCol * 2;
      for (let i = 0; i < blobs; i++) {
        fillDisk(g, 2 + rng() * (w - 4), 2 + rng() * (h - 4), 1.6 + rng() * (Math.min(w, h) / 7), colors[i % nCol]);
      }
    } else if (kind === 2) {
      fillDisk(g, cx, cy, Math.min(w, h) / 6, colors[0]);
      const petals = 6 + (nCol % 3);
      for (let i = 0; i < petals; i++) {
        const a = (Math.PI * 2 * i) / petals;
        fillDisk(g, cx + Math.cos(a) * (Math.min(w, h) / 3.1), cy + Math.sin(a) * (Math.min(w, h) / 3.1), Math.min(w, h) / 6.2, colors[1 + (i % (nCol - 1))]);
      }
      if (nCol > 2) fillDisk(g, cx, cy, Math.min(w, h) / 10, colors[2]);
    } else if (kind === 3) {
      fillRect(g, 1, 1, w - 2, h - 2, colors[0]);
      fillRect(g, 3, 3, w - 6, h - 6, colors[1 % nCol]);
      if (nCol > 2) fillRect(g, 5, 5, w - 10, h - 10, colors[2]);
      const tw = Math.max(2, Math.floor(w / 7));
      for (let i = 0; i < 6; i++) fillRect(g, 2 + i * Math.floor((w - 4) / 6), 1, tw, Math.floor(h / 4), colors[i % nCol]);
      if (nCol > 3) fillDisk(g, w / 2, h * 0.65, Math.min(w, h) / 8, colors[3]);
      if (nCol > 4) fillDisk(g, w * 0.3, h * 0.7, Math.min(w, h) / 10, colors[4]);
    } else if (kind === 4) {
      for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
        const wave = Math.sin((c / w) * Math.PI * 3 + r * 0.18) * 2;
        const band = Math.floor(((r + wave + h) * nCol) / h) % nCol;
        g[r][c] = colors[Math.abs(band) % nCol];
      }
    } else {
      fillRect(g, 0, Math.floor(h * 0.7), w, h, colors[nCol - 1]);
      fillDisk(g, cx, cy, Math.min(w, h) / 3.0, colors[0]);
      fillDisk(g, cx, cy - Math.min(w, h) / 4, Math.min(w, h) / 5.4, colors[0]);
      if (nCol > 1) {
        fillDisk(g, cx - Math.min(w, h) / 10, cy - Math.min(w, h) / 4, 1.6, colors[1]);
        fillDisk(g, cx + Math.min(w, h) / 10, cy - Math.min(w, h) / 4, 1.6, colors[1]);
      }
      for (let i = 0; i < 8 + nCol; i++) {
        fillDisk(g, 2 + rng() * (w - 4), 2 + rng() * (h - 4), 1.2 + rng() * 2, colors[i % nCol]);
      }
    }
    // Guarantee every chosen colour appears, and add shading speckles for detail.
    const present = new Set();
    for (const row of g) for (const ch of row) if (ch && ch !== ".") present.add(ch);
    for (let i = 0; i < nCol; i++) {
      if (present.has(colors[i])) continue;
      const x = 2 + Math.floor(rng() * (w - 4));
      const y = 2 + Math.floor(rng() * (h - 4));
      fillDisk(g, x, y, 1.8, colors[i]);
    }
    const extra = 8 + Math.floor((index - 30) / 2);
    for (let i = 0; i < extra; i++) {
      setp(g, 1 + Math.floor(rng() * (w - 2)), 1 + Math.floor(rng() * (h - 2)), colors[i % nCol]);
    }
    return g;
  };

  let best = null, bestScore = -1;
  for (let k = 0; k < 8; k++) {
    const g = paint(k % 6);
    const parsed = parseRows(g.map((r) => r.join("")));
    const m = pictureMetrics(parsed.pixels);
    const score = m.pixels + m.detail * 2 + m.colors * 40;
    const ok = m.colors >= target.colors && m.pixels >= target.minPixels && m.detail >= target.minDetail;
    if (ok && score > bestScore) { best = g; bestScore = score; break; }
    if (score > bestScore) { best = g; bestScore = score; }
  }
  // Fill any leftover holes so later procedural levels never shrink in pixel count.
  const bg = colors[0];
  for (const row of best) {
    for (let c = 0; c < row.length; c++) if (!row[c] || row[c] === ".") row[c] = bg;
  }
  // Recolor the outer two rings to the background colour so most other
  // colours start buried, the same way handmade levels get a hidden core.
  const hh = best.length, ww = best[0].length;
  for (let r = 0; r < hh; r++) {
    for (let c = 0; c < ww; c++) {
      const d = Math.min(r, c, hh - 1 - r, ww - 1 - c);
      if (d <= 1) best[r][c] = bg;
    }
  }
  return { name: "Pattern " + (index - 29), rows: best.map((r) => r.join("")) };
}

export function buildLevel(index, seed) {
  const s = seed == null ? (index + 1) * 9973 + 17 : seed;
  const rng = mulberry32(s >>> 0);
  let spec;
  if (index < HANDMADE.length) {
    spec = HANDMADE[index];
  } else {
    spec = generateProcedural(index, rng);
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
