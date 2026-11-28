/** Original handmade pixel pictures for Stitch Loop. Tight content grids. */
export const KEY = { R: "coral", C: "cream", M: "mint", P: "peach", G: "gold", V: "violet", S: "sky", U: "rust", K: "ink", W: "white", A: "ash", N: "navy", T: "teal", O: "orange", E: "crimson", H: "pink", F: "forest", Y: "lemon" };

function blank(w, h, fill = ".") {
  return Array.from({ length: h }, () => Array(w).fill(fill));
}
function setp(g, x, y, ch) {
  if (y >= 0 && y < g.length && x >= 0 && x < g[0].length && ch) g[y][x] = ch;
}
function fillRect(g, x, y, w, h, ch) {
  for (let r = y; r < y + h; r++) for (let c = x; c < x + w; c++) setp(g, c, r, ch);
}
function fillDisk(g, cx, cy, rad, ch) {
  const r2 = rad * rad;
  for (let r = 0; r < g.length; r++) for (let c = 0; c < g[0].length; c++) {
    const dx = c - cx, dy = r - cy;
    if (dx * dx + dy * dy <= r2) setp(g, c, r, ch);
  }
}
function ring(g, cx, cy, rOut, rIn, ch) {
  const o2 = rOut * rOut, i2 = rIn * rIn;
  for (let r = 0; r < g.length; r++) for (let c = 0; c < g[0].length; c++) {
    const d = (c - cx) ** 2 + (r - cy) ** 2;
    if (d <= o2 && d >= i2) setp(g, c, r, ch);
  }
}
function shade(g, x, y, w, h, from, to, pred) {
  for (let r = y; r < y + h; r++) for (let c = x; c < x + w; c++) {
    if (g[r] && g[r][c] === from && pred(c, r)) setp(g, c, r, to);
  }
}
function rowsOf(g) { return g.map((r) => r.join("")); }

function colorCounts(g) {
  const n = {};
  for (const row of g) for (const ch of row) if (ch && ch !== ".") n[ch] = (n[ch] || 0) + 1;
  return n;
}
function filledCount(g) {
  let n = 0;
  for (const row of g) for (const ch of row) if (ch && ch !== ".") n++;
  return n;
}
/** Keep at most maxColors (most used first), pad if needed, fill to minPixels, raise detail. */
function localDetail(g) {
  const h = g.length, w = g[0].length;
  let edges = 0, regions = 0;
  const seen = new Set();
  const key = (r, c) => r + "," + c;
  const flood = (r0, c0, col) => {
    const st = [[r0, c0]];
    seen.add(key(r0, c0));
    while (st.length) {
      const [r, c] = st.pop();
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const rr = r + dr, cc = c + dc;
        if (rr < 0 || cc < 0 || rr >= h || cc >= w) continue;
        if (g[rr][cc] !== col) continue;
        const k = key(rr, cc);
        if (seen.has(k)) continue;
        seen.add(k);
        st.push([rr, cc]);
      }
    }
  };
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
    const col = g[r][c];
    if (!col || col === ".") continue;
    if (c + 1 < w && g[r][c + 1] && g[r][c + 1] !== "." && g[r][c + 1] !== col) edges++;
    if (r + 1 < h && g[r + 1][c] && g[r + 1][c] !== "." && g[r + 1][c] !== col) edges++;
    if (!seen.has(key(r, c))) { regions++; flood(r, c, col); }
  }
  return edges + regions * 2;
}

function padGrid(g, minCells, maxW = 28, maxH = 32) {
  let h = g.length, w = g[0].length;
  if (w * h >= minCells) return g;
  let need = minCells - w * h;
  let addH = Math.min(maxH - h, Math.ceil(need / w));
  if (addH > 0) {
    for (let i = 0; i < addH; i++) g.push(Array(w).fill("."));
    h += addH;
    need = minCells - w * h;
  }
  if (need > 0 && w < maxW) {
    const addW = Math.min(maxW - w, Math.ceil(need / h));
    for (const row of g) for (let i = 0; i < addW; i++) row.push(".");
  }
  return g;
}

function finalize(g, { minPixels, maxColors, bg, minDetail = 0 }) {
  const counts = colorCounts(g);
  let pal = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
  if (pal.length > maxColors) {
    const keep = new Set(pal.slice(0, maxColors));
    const fallback = pal[0];
    for (let r = 0; r < g.length; r++) for (let c = 0; c < g[0].length; c++) {
      if (g[r][c] !== "." && !keep.has(g[r][c])) g[r][c] = fallback;
    }
    pal = pal.slice(0, maxColors);
  }
  // If we have room for more colours, plant small accent patches so colour count ramps.
  const ACCENT = ["R", "G", "M", "S", "V", "U", "C", "P"];
  for (const ch of ACCENT) {
    if (pal.length >= maxColors) break;
    if (pal.includes(ch)) continue;
    pal.push(ch);
    const h = g.length, w = g[0].length;
    fillDisk(g, 2 + (pal.length * 3) % Math.max(3, w - 3), 2 + (pal.length * 2) % Math.max(3, h - 3), 1.2, ch);
  }
  g = padGrid(g, minPixels);
  const ground = pal.includes(bg) ? bg : (pal.includes("S") ? "S" : pal[0]);
  const alt = pal.find((c) => c !== ground) || pal[0];
  const h = g.length, w = g[0].length;
  const painted = new Set();
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) if (g[r][c] && g[r][c] !== ".") painted.add(r + "," + c);
  let n = painted.size;
  const coords = [];
  for (let r = h - 1; r >= 0; r--) for (let c = 0; c < w; c++) if (g[r][c] === ".") coords.push([c, r]);
  const filledBg = [];
  for (const [c, r] of coords) {
    if (n >= minPixels) break;
    g[r][c] = ground;
    n++;
    filledBg.push([c, r]);
  }
  // Pattern only the added background so the original sprite stays intact.
  if (minDetail && alt && alt !== ground) {
    for (let i = 0; i < filledBg.length && localDetail(g) < minDetail; i++) {
      if (i % 2 === 0) {
        const [c, r] = filledBg[i];
        g[r][c] = alt;
      }
    }
  }
  // From ~L8 (3+ colours, larger canvases) hide a colour strictly inside
  // the shape so sending bobbins in the wrong order parks leftovers.
  if (pal.length >= 3 && minPixels >= 160) buryInterior(g, pal);
  return g;
}

function isFilled(g, r, c) {
  return r >= 0 && r < g.length && c >= 0 && c < g[0].length && g[r][c] && g[r][c] !== ".";
}

function buryInterior(g, pal) {
  const h = g.length, w = g[0].length;
  const interior = [];
  const borderCount = {};
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
    if (!isFilled(g, r, c)) continue;
    const ch = g[r][c];
    let d = 99;
    for (let rr = r - 4; rr <= r + 4; rr++) for (let cc = c - 4; cc <= c + 4; cc++) {
      if (!isFilled(g, rr, cc)) {
        const md = Math.max(Math.abs(rr - r), Math.abs(cc - c));
        if (md < d) d = md;
      }
    }
    if (d <= 1) borderCount[ch] = (borderCount[ch] || 0) + 1;
    else interior.push([c, r, d, ch]);
  }
  if (interior.length < 6) return;
  const borderColours = Object.keys(borderCount).sort((a, b) => borderCount[b] - borderCount[a]);
  const shell = borderColours[0] || pal[0];
  const tallies = {};
  for (const it of interior) tallies[it[3]] = (tallies[it[3]] || 0) + 1;
  const majority = Object.keys(tallies).sort((a, b) => tallies[b] - tallies[a])[0] || shell;
  let hide = pal.find((c) => c !== shell && c !== majority);
  if (!hide) hide = pal.find((c) => c !== shell) || pal[0];
  // Grow a 2-pixel shell so a short first send cannot expose the hidden colour.
  // Stay within the 28x32 board cap so later pictures still fit on an iPhone SE.
  const padW = Math.min(2, Math.max(0, Math.floor((28 - w) / 2)));
  const padH = Math.min(2, Math.max(0, Math.floor((32 - h) / 2)));
  const pad = Math.min(padW, padH);
  const ng = [];
  for (let r = 0; r < h + pad * 2; r++) {
    ng.push(Array(w + pad * 2).fill("."));
  }
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
    const destR = r + (pad ? pad : 0);
    const destC = c + (pad ? pad : 0);
    if (destR < ng.length && destC < ng[0].length) ng[destR][destC] = g[r][c];
  }
  for (let r = 0; r < ng.length; r++) for (let c = 0; c < ng[0].length; c++) {
    if (isFilled(ng, r, c)) continue;
    let near = false;
    for (let rr = r - pad; rr <= r + pad && !near; rr++) {
      for (let cc = c - pad; cc <= c + pad; cc++) {
        if (isFilled(ng, rr, cc) && ng[rr][cc] !== ".") { near = true; break; }
      }
    }
    if (near) ng[r][c] = shell;
  }
  g.length = 0;
  for (const row of ng) g.push(row);
  // Recompute deep interior on the thickened grid.
  interior.length = 0;
  const hh = g.length, ww = g[0].length;
  for (let r = 0; r < hh; r++) for (let c = 0; c < ww; c++) {
    if (!isFilled(g, r, c)) continue;
    let d = 99;
    for (let rr = r - 5; rr <= r + 5; rr++) for (let cc = c - 5; cc <= c + 5; cc++) {
      if (!isFilled(g, rr, cc)) {
        const md = Math.max(Math.abs(rr - r), Math.abs(cc - c));
        if (md < d) d = md;
      }
    }
    if (d >= 3) interior.push([c, r, d, g[r][c]]);
  }
  if (interior.length < 6) return;
  const core = interior.filter((it) => it[3] === majority || it[3] === shell);
  const cx = core.reduce((s, p) => s + p[0], 0) / core.length;
  const cy = core.reduce((s, p) => s + p[1], 0) / core.length;
  core.sort((a, b) => (b[2] - a[2]) * 20 + ((a[0] - cx) ** 2 + (a[1] - cy) ** 2) - ((b[0] - cx) ** 2 + (b[1] - cy) ** 2));
  const n = Math.max(6, Math.min(core.length, Math.round(core.length * 0.45)));
  for (let i = 0; i < n; i++) {
    const [c, r] = core[i];
    g[r][c] = hide;
  }
  // Force the hidden colour off the silhouette so it is not a legal first send.
  for (let r = 0; r < g.length; r++) for (let c = 0; c < g[0].length; c++) {
    if (g[r][c] !== hide) continue;
    let d = 99;
    for (let rr = r - 2; rr <= r + 2; rr++) for (let cc = c - 2; cc <= c + 2; cc++) {
      if (!isFilled(g, rr, cc)) {
        const md = Math.max(Math.abs(rr - r), Math.abs(cc - c));
        if (md < d) d = md;
      }
    }
    if (d <= 2) g[r][c] = shell;
  }
}


function pic(name, draw, opts) {
  const g = finalize(draw(), opts);
  return { name, rows: rowsOf(g) };
}

/* -------- L1–L5: simple 2-colour shapes, ~10–12 wide -------- */

function heart() {
  const g = blank(12, 10);
  // Two lobes + taper. Coral body, mint highlight on the right lobe.
  const R = [
    "  RR  MM  ",
    " RRRRMMMM ",
    "RRRRRRMMMM",
    "RRRRRRRMMM",
    "RRRRRRRRMM",
    " RRRRRRRR ",
    "  RRRRRR  ",
    "   RRRR   ",
    "    RR    ",
    "    RR    ",
  ];
  for (let r = 0; r < R.length; r++) for (let c = 0; c < 10; c++) if (R[r][c] && R[r][c] !== " ") setp(g, c + 1, r, R[r][c]);
  return g;
}

function star() {
  const g = blank(12, 12);
  const S = [
    "     G      ",
    "    GGG     ",
    "    GGGG    ",
    "GGGGGGGGGGGG",
    " GGGGGGGGGG ",
    "  GGGGGGGG  ",
    "  GGGPGGGG  ",
    "  GPPPPGGG  ",
    " GPP  PPGG  ",
    "GG      GG  ",
    "            ",
    "            ",
  ];
  // tighter 12x12 star
  const T = [
    "     GG     ",
    "     GG     ",
    "    GGGG    ",
    "GGGGGGGGGGGG",
    " GGGGGGGGGG ",
    "  GGGGGGGG  ",
    "  GGGPPGGG  ",
    "  GGPPPGGG  ",
    "  GPP  PPG  ",
    " GG      GG ",
    " G        G ",
    "            ",
  ];
  for (let r = 0; r < 12; r++) for (let c = 0; c < 12; c++) if (T[r][c] !== " ") setp(g, c, r, T[r][c]);
  return g;
}

function apple() {
  const g = blank(12, 13);
  const T = [
    "     MM     ",
    "    MM      ",
    "   RRRRR    ",
    "  RRRRRRR   ",
    " RRRRRRRRR  ",
    " RRRRRRRRR  ",
    "RRRRRRRRRRR ",
    "RRRRRRRRRRR ",
    " RRRRRRRRR  ",
    " RRRRRRRRR  ",
    "  RRRRRRR   ",
    "   RRRRR    ",
    "    RRR     ",
  ];
  for (let r = 0; r < 13; r++) for (let c = 0; c < 12; c++) if (T[r][c] !== " ") setp(g, c, r, T[r][c]);
  return g;
}

function fish() {
  const g = blank(14, 11);
  const T = [
    "     SSSSS    ",
    "   SSSSSSSS   ",
    "  SSSSSSSSSS  ",
    " SSSCSSSSSSSSC",
    "SSSSCSSSSSSSSC",
    " SSSSSSSSSSS  ",
    "  SSSSSSSSSS  ",
    "   SSSSSSSS   ",
    "  SS      SS  ",
    " SS        SS ",
    "S            S",
  ];
  for (let r = 0; r < 11; r++) for (let c = 0; c < 14; c++) if (T[r][c] !== " ") setp(g, c, r, T[r][c]);
  return g;
}

function flower() {
  const g = blank(12, 12);
  // denser bloom than the old 70-pixel flower
  fillDisk(g, 6, 5, 2.3, "P");
  fillDisk(g, 3, 3, 2.1, "P");
  fillDisk(g, 9, 3, 2.1, "P");
  fillDisk(g, 2.5, 6.5, 2.1, "P");
  fillDisk(g, 9.5, 6.5, 2.1, "P");
  fillDisk(g, 6, 8.2, 2.0, "P");
  fillDisk(g, 6, 5, 1.6, "G");
  setp(g, 6, 5, "G");
  return g;
}

function balloon() {
  const g = blank(13, 15);
  fillDisk(g, 6, 5, 5.2, "V");
  shade(g, 0, 0, 13, 11, "V", "S", (c, r) => c >= 8 && r <= 5);
  fillRect(g, 6, 10, 1, 1, "V");
  // string + bow
  for (let r = 11; r <= 14; r++) setp(g, 6 + ((r % 2) ? 0 : 1), r, "G");
  setp(g, 5, 11, "G"); setp(g, 7, 11, "G");
  return g;
}

function duck() {
  const g = blank(14, 13);
  fillDisk(g, 5, 8, 4.4, "G"); // body
  fillDisk(g, 9, 4, 3.2, "G"); // head
  fillDisk(g, 11.5, 4.5, 1.6, "P"); // beak
  setp(g, 8, 3, "U"); // eye
  fillRect(g, 3, 11, 2, 2, "P"); // foot
  fillRect(g, 7, 11, 2, 2, "P");
  shade(g, 0, 0, 14, 13, "G", "C", (c, r) => c <= 4 && r >= 6 && r <= 9);
  return g;
}

function cupcake() {
  const g = blank(14, 14);
  // liner
  fillRect(g, 3, 8, 8, 5, "P");
  shade(g, 3, 8, 8, 5, "P", "U", (c, r) => (c + r) % 3 === 0);
  fillRect(g, 3, 7, 8, 1, "P");
  // icing
  fillDisk(g, 7, 6, 4.5, "S");
  fillRect(g, 3, 6, 8, 2, "S");
  // cherries / sprinkles
  fillDisk(g, 7, 2.2, 1.4, "V");
  setp(g, 5, 5, "V"); setp(g, 9, 5, "V"); setp(g, 6, 4, "P"); setp(g, 8, 4, "P");
  return g;
}

function tree() {
  const g = blank(15, 15);
  fillDisk(g, 7, 4, 4.2, "M");
  fillDisk(g, 4, 7, 3.6, "M");
  fillDisk(g, 10, 7, 3.6, "M");
  fillDisk(g, 7, 8, 3.8, "M");
  fillRect(g, 6, 10, 3, 5, "U");
  shade(g, 0, 0, 15, 12, "M", "G", (c, r) => c >= 9 && r <= 6);
  // fruit
  setp(g, 4, 5, "R"); setp(g, 10, 4, "R"); setp(g, 7, 7, "R"); setp(g, 5, 8, "R");
  return g;
}

function iceCream() {
  const g = blank(16, 16);
  // scoops
  fillDisk(g, 8, 4, 3.6, "R");
  fillDisk(g, 6, 6.5, 3.3, "V");
  fillDisk(g, 10, 6.5, 3.3, "S");
  fillDisk(g, 8, 7.2, 2.4, "V");
  // cone
  for (let r = 10; r < 16; r++) {
    const shrink = r - 10;
    fillRect(g, 5 + Math.floor(shrink / 2), r, 6 - shrink, 1, "P");
  }
  shade(g, 5, 10, 6, 6, "P", "U", (c, r) => (c + r) % 2 === 0);
  setp(g, 8, 1, "C"); // cherry highlight
  return g;
}

function house() {
  const g = blank(16, 17);
  fillRect(g, 2, 7, 12, 10, "P");
  // roof
  for (let r = 0; r < 7; r++) fillRect(g, 7 - r, r + 1, 2 + r * 2, 1, "U");
  fillRect(g, 10, 3, 3, 5, "U"); // chimney
  fillRect(g, 11, 2, 1, 1, "S"); // smoke
  fillRect(g, 6, 11, 4, 6, "S"); // door
  setp(g, 8, 14, "G");
  fillRect(g, 3, 9, 3, 3, "S"); // windows
  fillRect(g, 10, 9, 3, 3, "S");
  fillRect(g, 4, 10, 1, 1, "C");
  fillRect(g, 11, 10, 1, 1, "C");
  return g;
}

function cat() {
  const g = blank(17, 16);
  fillDisk(g, 8, 9, 6.2, "U"); // body
  fillDisk(g, 8, 5, 4.4, "U"); // head
  // ears
  fillRect(g, 4, 1, 3, 4, "U"); fillRect(g, 11, 1, 3, 4, "U");
  setp(g, 5, 2, "P"); setp(g, 12, 2, "P");
  // face
  setp(g, 6, 5, "C"); setp(g, 10, 5, "C");
  setp(g, 8, 6, "P");
  fillRect(g, 7, 7, 3, 1, "P");
  // chest
  fillDisk(g, 8, 10, 2.4, "C");
  fillRect(g, 14, 10, 3, 2, "U"); // tail
  fillRect(g, 15, 8, 2, 3, "U");
  return g;
}

function mushroom() {
  const g = blank(17, 18);
  fillDisk(g, 8, 6, 7.2, "R");
  fillRect(g, 1, 6, 15, 3, "R");
  // spots
  [[4,4],[8,3],[12,4],[5,6],[11,6],[8,6]].forEach(([x,y]) => fillDisk(g, x, y, 1.3, "C"));
  fillRect(g, 6, 9, 5, 8, "P");
  shade(g, 6, 9, 5, 8, "P", "C", (c, r) => c <= 7);
  fillRect(g, 5, 16, 7, 2, "P");
  return g;
}

function owl() {
  const g = blank(18, 18);
  fillDisk(g, 9, 10, 7.4, "U");
  fillDisk(g, 9, 7, 6.2, "U");
  // belly
  fillDisk(g, 9, 12, 4.2, "P");
  // eyes
  fillDisk(g, 6, 7, 2.4, "C");
  fillDisk(g, 12, 7, 2.4, "C");
  fillDisk(g, 6, 7, 1.1, "S");
  fillDisk(g, 12, 7, 1.1, "S");
  // beak and feet
  fillRect(g, 8, 9, 3, 2, "G");
  fillRect(g, 6, 16, 3, 2, "G");
  fillRect(g, 10, 16, 3, 2, "G");
  // ears
  fillRect(g, 3, 2, 3, 3, "U");
  fillRect(g, 13, 2, 3, 3, "U");
  return g;
}

function boat() {
  const g = blank(18, 19);
  // hull
  for (let r = 12; r < 17; r++) fillRect(g, 2 + (r - 12), r, 14 - (r - 12) * 2, 1, "U");
  fillRect(g, 1, 12, 16, 1, "U");
  // mast + sail
  fillRect(g, 8, 2, 1, 10, "C");
  for (let r = 2; r < 11; r++) fillRect(g, 9, r, Math.max(1, 7 - Math.floor((r - 2) / 2)), 1, "S");
  fillRect(g, 6, 3, 2, 7, "C"); // small jib
  // flag + water
  fillRect(g, 8, 1, 3, 1, "R");
  for (let c = 0; c < 18; c++) if (c % 2 === 0) setp(g, c, 17, "S");
  for (let c = 1; c < 18; c += 2) setp(g, c, 18, "S");
  return g;
}

function penguin() {
  const g = blank(19, 19);
  fillDisk(g, 9, 11, 7.2, "U");
  fillDisk(g, 9, 6, 5.2, "U");
  fillDisk(g, 9, 11, 5.0, "C"); // belly
  fillDisk(g, 9, 6, 3.6, "C");
  setp(g, 7, 5, "U"); setp(g, 11, 5, "U"); // eyes
  fillRect(g, 8, 6, 3, 2, "G"); // beak
  fillRect(g, 2, 10, 3, 3, "U"); // flippers
  fillRect(g, 14, 10, 3, 3, "U");
  fillRect(g, 6, 17, 3, 2, "G");
  fillRect(g, 10, 17, 3, 2, "G");
  setp(g, 7, 5, "S"); setp(g, 11, 5, "S");
  return g;
}

function butterfly() {
  const g = blank(19, 20);
  fillRect(g, 9, 3, 1, 14, "U"); // body
  fillDisk(g, 9, 3, 1.6, "U");
  // wings
  fillDisk(g, 4, 7, 4.8, "V");
  fillDisk(g, 14, 7, 4.8, "V");
  fillDisk(g, 5, 13, 4.0, "P");
  fillDisk(g, 13, 13, 4.0, "P");
  fillDisk(g, 4, 7, 2.0, "S");
  fillDisk(g, 14, 7, 2.0, "S");
  fillDisk(g, 5, 13, 1.6, "G");
  fillDisk(g, 13, 13, 1.6, "G");
  setp(g, 8, 2, "U"); setp(g, 10, 2, "U");
  return g;
}

function rainbow() {
  const g = blank(20, 18);
  const bands = ["R", "P", "G", "M", "S"];
  for (let i = 0; i < bands.length; i++) {
    ring(g, 10, 16, 14 - i * 1.6, 12.2 - i * 1.6, bands[i]);
  }
  // clip lower half of rings already starts at cy=16 so mostly an arch
  for (let r = 15; r < 18; r++) for (let c = 0; c < 20; c++) if (g[r][c] !== ".") setp(g, c, r, ".");
  fillDisk(g, 3, 14, 1.8, "C");
  fillDisk(g, 17, 14, 1.8, "C");
  return g;
}

function toadstool() {
  const g = blank(20, 22);
  fillDisk(g, 10, 8, 9.2, "R");
  fillRect(g, 1, 8, 18, 4, "R");
  [[5,5],[10,3],[15,5],[7,8],[13,8],[10,7],[4,8],[16,7]].forEach(([x,y]) => fillDisk(g, x, y, 1.5, "C"));
  fillRect(g, 7, 12, 6, 8, "P");
  shade(g, 7, 12, 6, 8, "P", "C", (c) => c <= 8);
  fillRect(g, 6, 19, 8, 3, "P");
  // grass
  for (let c = 0; c < 20; c++) if (c % 2 === 0) setp(g, c, 21, "M");
  return g;
}

function fox() {
  const g = blank(20, 24);
  fillDisk(g, 10, 14, 7.5, "U"); // body
  fillDisk(g, 10, 7, 5.6, "U"); // head
  fillRect(g, 5, 2, 3, 5, "U"); // ears
  fillRect(g, 13, 2, 3, 5, "U");
  setp(g, 6, 3, "C"); setp(g, 14, 3, "C");
  fillDisk(g, 10, 16, 3.6, "C"); // chest
  fillDisk(g, 10, 9, 2.2, "C"); // muzzle
  setp(g, 10, 10, "P");
  setp(g, 8, 7, "S"); setp(g, 12, 7, "S");
  fillRect(g, 16, 14, 4, 2, "U"); // tail
  fillRect(g, 18, 12, 2, 4, "U");
  fillRect(g, 18, 11, 2, 2, "C"); // tail tip
  fillRect(g, 6, 21, 3, 3, "U");
  fillRect(g, 11, 21, 3, 3, "U");
  shade(g, 3, 10, 8, 8, "U", "P", (c, r) => c <= 7 && r >= 14);
  return g;
}

function cake() {
  const g = blank(21, 22);
  fillRect(g, 2, 12, 17, 5, "P");
  fillRect(g, 2, 8, 17, 4, "C");
  fillRect(g, 2, 16, 17, 4, "P");
  shade(g, 2, 12, 17, 8, "P", "U", (c, r) => r === 15 || r === 19);
  // icing drips
  for (const x of [3, 6, 9, 12, 15, 18]) fillRect(g, x, 8, 1, 3, "C");
  fillRect(g, 2, 8, 17, 1, "C");
  // candles
  for (const x of [5, 8, 11, 14]) {
    fillRect(g, x, 4, 1, 4, "S");
    setp(g, x, 3, "G");
    setp(g, x, 2, "R");
  }
  fillDisk(g, 6, 14, 1.2, "R");
  fillDisk(g, 14, 18, 1.2, "V");
  fillDisk(g, 10, 13, 1.1, "M");
  return g;
}

function robot() {
  const g = blank(22, 22);
  fillRect(g, 6, 3, 10, 8, "S"); // head
  fillRect(g, 5, 11, 12, 8, "S"); // body
  fillRect(g, 7, 4, 3, 3, "C"); // eyes
  fillRect(g, 12, 4, 3, 3, "C");
  setp(g, 8, 5, "V"); setp(g, 13, 5, "V");
  fillRect(g, 8, 8, 6, 1, "V");
  fillRect(g, 8, 13, 6, 4, "G"); // panel
  fillRect(g, 2, 12, 3, 3, "S"); // arms
  fillRect(g, 17, 12, 3, 3, "S");
  fillRect(g, 1, 14, 4, 2, "U");
  fillRect(g, 17, 14, 4, 2, "U");
  fillRect(g, 6, 19, 4, 3, "U");
  fillRect(g, 12, 19, 4, 3, "U");
  fillRect(g, 10, 1, 2, 2, "R"); // antenna
  setp(g, 10, 0, "R");
  return g;
}

function unicorn() {
  const g = blank(22, 24);
  fillDisk(g, 10, 14, 7.0, "C");
  fillDisk(g, 10, 8, 5.4, "C");
  // mane
  fillDisk(g, 6, 6, 2.6, "V");
  fillDisk(g, 5, 9, 2.2, "S");
  fillDisk(g, 6, 12, 2.0, "P");
  fillRect(g, 4, 14, 2, 5, "V");
  // horn
  for (let r = 0; r < 5; r++) fillRect(g, 10 - Math.floor((4 - r) / 2), r, 1 + (r < 2 ? 0 : 1), 1, "G");
  setp(g, 8, 8, "U"); setp(g, 12, 8, "U");
  fillRect(g, 9, 9, 3, 2, "P");
  fillRect(g, 6, 21, 3, 3, "C");
  fillRect(g, 12, 21, 3, 3, "C");
  fillRect(g, 16, 16, 5, 2, "C");
  fillRect(g, 19, 14, 3, 3, "V");
  return g;
}

function snail() {
  const g = blank(23, 22);
  // shell
  fillDisk(g, 12, 10, 8.2, "P");
  ring(g, 12, 10, 6.2, 4.6, "U");
  ring(g, 12, 10, 4.0, 2.6, "G");
  fillDisk(g, 12, 10, 1.6, "C");
  // body
  fillRect(g, 1, 15, 16, 4, "M");
  fillDisk(g, 3, 15, 3.2, "M");
  setp(g, 2, 14, "U"); setp(g, 4, 14, "U");
  fillRect(g, 2, 11, 1, 4, "M");
  fillRect(g, 4, 11, 1, 4, "M");
  setp(g, 2, 10, "P"); setp(g, 4, 10, "P");
  for (let c = 0; c < 23; c++) if (c % 3 !== 1) setp(g, c, 20, "G");
  return g;
}

function castle() {
  const g = blank(24, 24);
  fillRect(g, 3, 10, 18, 12, "S");
  fillRect(g, 2, 8, 6, 14, "S");
  fillRect(g, 16, 8, 6, 14, "S");
  fillRect(g, 9, 6, 6, 16, "S");
  // merlons
  for (const x of [2, 5, 8, 11, 14, 17, 20]) fillRect(g, x, 6, 2, 2, "S");
  for (const x of [2, 5]) fillRect(g, x, 6, 2, 2, "S");
  fillRect(g, 16, 6, 2, 2, "S"); fillRect(g, 20, 6, 2, 2, "S");
  // roofs
  for (let r = 0; r < 6; r++) fillRect(g, 10 - 0, 0 + r, 4, 1, "R");
  for (let r = 0; r < 4; r++) {
    fillRect(g, 3 + (3 - r), 4 + r, 2 + r * 0, 1, "R");
    fillRect(g, 4 - Math.min(r, 2), 4 + r, 2 + r, 1, "R");
    fillRect(g, 17 - r, 4 + r, 2 + r * 2, 1, "R");
  }
  fillRect(g, 10, 16, 4, 6, "U"); // gate
  fillRect(g, 4, 12, 2, 3, "G");
  fillRect(g, 18, 12, 2, 3, "G");
  fillRect(g, 11, 8, 2, 3, "G");
  fillRect(g, 0, 22, 24, 2, "M");
  return g;
}

function dragon() {
  const g = blank(24, 26);
  fillDisk(g, 10, 14, 7.4, "M"); // body
  fillDisk(g, 16, 8, 5.0, "M"); // head
  fillRect(g, 18, 7, 4, 2, "C"); // mouth
  setp(g, 20, 6, "R"); setp(g, 21, 5, "R"); // fire
  setp(g, 22, 6, "G"); setp(g, 21, 7, "G");
  setp(g, 15, 7, "U");
  // wings
  fillDisk(g, 7, 8, 5.2, "V");
  fillDisk(g, 5, 11, 4.0, "V");
  shade(g, 0, 0, 24, 16, "V", "S", (c, r) => c <= 6 && r <= 9);
  fillRect(g, 4, 20, 3, 5, "M");
  fillRect(g, 9, 20, 3, 5, "M");
  fillRect(g, 13, 20, 3, 5, "M");
  fillRect(g, 6, 24, 2, 2, "U");
  fillRect(g, 11, 24, 2, 2, "U");
  fillRect(g, 15, 24, 2, 2, "U");
  fillRect(g, 1, 16, 6, 2, "M"); // tail
  fillRect(g, 0, 13, 3, 4, "V");
  return g;
}

function aquarium() {
  const g = blank(25, 26);
  fillRect(g, 1, 1, 23, 23, "S");
  shade(g, 1, 1, 23, 23, "S", "C", (c, r) => r <= 3 || c <= 2);
  // seaweed
  for (const x of [3, 8, 16, 21]) {
    for (let r = 14; r < 24; r++) setp(g, x + ((r % 2) ? 0 : 1), r, "M");
  }
  fillDisk(g, 8, 10, 2.6, "G"); // fish
  fillRect(g, 5, 9, 2, 2, "G");
  setp(g, 8, 10, "U");
  fillDisk(g, 17, 14, 2.8, "P");
  fillRect(g, 20, 13, 2, 2, "P");
  setp(g, 17, 14, "U");
  fillDisk(g, 12, 18, 2.0, "V");
  fillRect(g, 1, 23, 23, 3, "U"); // gravel
  for (const x of [4, 10, 15, 20]) fillDisk(g, x, 22, 1.3, "R");
  fillRect(g, 0, 0, 25, 1, "C");
  fillRect(g, 0, 0, 1, 26, "C");
  fillRect(g, 24, 0, 1, 26, "C");
  return g;
}

function garden() {
  const g = blank(26, 26);
  fillRect(g, 0, 20, 26, 6, "M");
  shade(g, 0, 20, 26, 6, "M", "G", (c, r) => r >= 23);
  // sky
  fillRect(g, 0, 0, 26, 20, "S");
  shade(g, 0, 0, 26, 20, "S", "C", (c, r) => r <= 4);
  fillDisk(g, 21, 4, 2.6, "G"); // sun
  // flower 1
  fillDisk(g, 6, 14, 3.2, "R"); fillDisk(g, 6, 14, 1.3, "G"); fillRect(g, 6, 17, 1, 5, "U");
  fillDisk(g, 13, 12, 3.4, "V"); fillDisk(g, 13, 12, 1.3, "G"); fillRect(g, 13, 15, 1, 7, "U");
  fillDisk(g, 20, 15, 3.0, "P"); fillDisk(g, 20, 15, 1.2, "G"); fillRect(g, 20, 18, 1, 4, "U");
  fillRect(g, 2, 18, 2, 5, "U"); fillDisk(g, 3, 17, 1.6, "M"); // bush
  return g;
}

function party() {
  const g = blank(26, 28);
  fillRect(g, 0, 0, 26, 28, "S");
  shade(g, 0, 0, 26, 28, "S", "C", (c, r) => r <= 6);
  // bunting
  for (let c = 0; c < 26; c++) setp(g, c, 4, "U");
  for (let c = 1; c < 26; c += 4) {
    fillRect(g, c, 5, 3, 3, (["R", "G", "V", "P"])[(c >> 2) % 4]);
  }
  // cake
  fillRect(g, 7, 16, 12, 6, "P");
  fillRect(g, 7, 13, 12, 3, "C");
  for (const x of [9, 12, 15]) { fillRect(g, x, 10, 1, 3, "G"); setp(g, x, 9, "R"); }
  // balloons
  fillDisk(g, 4, 12, 2.4, "R"); fillRect(g, 4, 15, 1, 6, "U");
  fillDisk(g, 22, 11, 2.6, "V"); fillRect(g, 22, 14, 1, 7, "U");
  fillRect(g, 0, 24, 26, 4, "M");
  return g;
}

function rocket() {
  const g = blank(28, 30);
  // sky backdrop sparse stars
  fillRect(g, 0, 0, 28, 30, ".");
  // body
  for (let r = 4; r < 20; r++) {
    const w = r < 8 ? 4 + (r - 4) : 8;
    const x = 14 - Math.floor(w / 2);
    fillRect(g, x, r, w, 1, "S");
  }
  fillRect(g, 10, 8, 8, 12, "S");
  // nose
  for (let r = 0; r < 5; r++) fillRect(g, 14 - r, r, 1 + r * 2, 1, "R");
  // window
  fillDisk(g, 14, 11, 2.2, "C");
  fillDisk(g, 14, 11, 1.3, "V");
  // fins
  fillRect(g, 7, 16, 3, 5, "U");
  fillRect(g, 18, 16, 3, 5, "U");
  fillRect(g, 6, 19, 3, 2, "U");
  fillRect(g, 19, 19, 3, 2, "U");
  // flame
  fillDisk(g, 14, 22, 3.2, "G");
  fillDisk(g, 14, 24, 2.4, "P");
  fillDisk(g, 14, 26, 1.6, "R");
  // stars / planets
  setp(g, 3, 3, "C"); setp(g, 24, 5, "C"); setp(g, 5, 14, "C");
  setp(g, 22, 12, "C"); setp(g, 2, 22, "C"); setp(g, 25, 20, "C");
  fillDisk(g, 5, 8, 1.6, "M");
  fillDisk(g, 23, 17, 1.8, "V");
  return g;
}

export const HANDMADE = [
  pic("Heart", heart, { minPixels: 64, maxColors: 2, bg: "S", minDetail: 12 }),
  pic("Star", star, { minPixels: 72, maxColors: 2, bg: "G", minDetail: 16 }),
  pic("Apple", apple, { minPixels: 90, maxColors: 2, bg: "M", minDetail: 16 }),
  pic("Fish", fish, { minPixels: 100, maxColors: 2, bg: "S", minDetail: 18 }),
  pic("Flower", flower, { minPixels: 112, maxColors: 2, bg: "P", minDetail: 20 }),
  pic("Balloon", balloon, { minPixels: 125, maxColors: 3, bg: "S", minDetail: 24 }),
  pic("Duck", duck, { minPixels: 140, maxColors: 3, bg: "G", minDetail: 30 }),
  pic("Cupcake", cupcake, { minPixels: 160, maxColors: 3, bg: "P", minDetail: 40 }),
  pic("Tree", tree, { minPixels: 185, maxColors: 3, bg: "M", minDetail: 44 }),
  pic("Ice Cream", iceCream, { minPixels: 215, maxColors: 4, bg: "P", minDetail: 50 }),
  pic("House", house, { minPixels: 235, maxColors: 4, bg: "P", minDetail: 58 }),
  pic("Cat", cat, { minPixels: 255, maxColors: 4, bg: "U", minDetail: 64 }),
  pic("Mushroom", mushroom, { minPixels: 275, maxColors: 4, bg: "R", minDetail: 72 }),
  pic("Owl", owl, { minPixels: 300, maxColors: 4, bg: "U", minDetail: 80 }),
  pic("Boat", boat, { minPixels: 325, maxColors: 4, bg: "S", minDetail: 88 }),
  pic("Penguin", penguin, { minPixels: 350, maxColors: 4, bg: "C", minDetail: 96 }),
  pic("Butterfly", butterfly, { minPixels: 375, maxColors: 5, bg: "V", minDetail: 108 }),
  pic("Rainbow", rainbow, { minPixels: 405, maxColors: 5, bg: "S", minDetail: 116 }),
  pic("Toadstool", toadstool, { minPixels: 440, maxColors: 5, bg: "R", minDetail: 124 }),
  pic("Fox", fox, { minPixels: 470, maxColors: 5, bg: "U", minDetail: 132 }),
  pic("Cake", cake, { minPixels: 510, maxColors: 5, bg: "P", minDetail: 140 }),
  pic("Robot", robot, { minPixels: 550, maxColors: 5, bg: "S", minDetail: 150 }),
  pic("Unicorn", unicorn, { minPixels: 590, maxColors: 6, bg: "C", minDetail: 160 }),
  pic("Snail", snail, { minPixels: 630, maxColors: 6, bg: "M", minDetail: 170 }),
  pic("Castle", castle, { minPixels: 670, maxColors: 6, bg: "S", minDetail: 180 }),
  pic("Dragon", dragon, { minPixels: 870, maxColors: 7, bg: "M", minDetail: 190 }),
  pic("Aquarium", aquarium, { minPixels: 880, maxColors: 7, bg: "S", minDetail: 200 }),
  pic("Garden", garden, { minPixels: 888, maxColors: 7, bg: "S", minDetail: 214 }),
  pic("Party", party, { minPixels: 896, maxColors: 8, bg: "S", minDetail: 230 }),
  pic("Rocket", rocket, { minPixels: 896, maxColors: 8, bg: "S", minDetail: 250 }),
];
