/**
 * Original endless-level pictures for Stitch Loop (L31+).
 * Campaign-style pixel scenes: recognisable subjects with outlines,
 * shading and highlights, composed on a full 28×32 backdrop.
 * Deterministic for a given level index (packing seed is ignored).
 */
// Local metrics (avoid importing levels.js and creating a cycle).

function blank(w, h, fill = ".") {
  return Array.from({ length: h }, () => Array(w).fill(fill));
}
function setp(g, x, y, ch) {
  if (y >= 0 && y < g.length && x >= 0 && x < g[0].length && ch && ch !== ".") g[y][x] = ch;
}
function fillRect(g, x, y, w, h, ch) {
  for (let r = y; r < y + h; r++) for (let c = x; c < x + w; c++) setp(g, c, r, ch);
}
function fillDisk(g, cx, cy, rad, ch) {
  const r2 = rad * rad;
  for (let r = Math.floor(cy - rad); r <= cy + rad; r++) {
    for (let c = Math.floor(cx - rad); c <= cx + rad; c++) {
      const dx = c - cx, dy = r - cy;
      if (dx * dx + dy * dy <= r2) setp(g, c, r, ch);
    }
  }
}
function shade(g, x, y, w, h, from, to, pred) {
  for (let r = y; r < y + h; r++) for (let c = x; c < x + w; c++) {
    if (g[r] && g[r][c] === from && pred(c, r)) setp(g, c, r, to);
  }
}
function stamp(g, x, y, rows, pal) {
  for (let r = 0; r < rows.length; r++) {
    const line = rows[r];
    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      if (!ch || ch === "." || ch === " ") continue;
      setp(g, x + c, y + r, (pal && pal[ch]) || ch);
    }
  }
}
const LETTERS = ["R", "C", "M", "P", "G", "V", "S", "U"];

function localDetail(g) {
  return pictureMetricsFromGrid(g).detail;
}
function pictureMetricsFromGrid(g) {
  const rows = g.map((r) => r.join(""));
  const h = g.length, w = g[0].length;
  const pixels = [];
  for (let r = 0; r < h; r++) {
    const line = [];
    for (let c = 0; c < w; c++) line.push(g[r][c] && g[r][c] !== "." ? g[r][c] : null);
    pixels.push(line);
  }
  let n = 0, edges = 0, regions = 0;
  const colors = new Set();
  const seen = new Set();
  const key = (r, c) => r + "," + c;
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
    const col = pixels[r][c];
    if (!col) continue;
    colors.add(col);
    n++;
    if (c + 1 < w && pixels[r][c + 1] && pixels[r][c + 1] !== col) edges++;
    if (r + 1 < h && pixels[r + 1][c] && pixels[r + 1][c] !== col) edges++;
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
  return { pixels: n, colors: colors.size, detail: edges + regions * 2 };
}

/* ---------------- themes & palettes ---------------- */

const THEMES = [
  { id: "day",    sky: "S", skyHi: "C", ground: "M", soil: "U", sun: "G", cloud: "C", water: "S", foam: "C" },
  { id: "meadow", sky: "S", skyHi: "C", ground: "M", soil: "U", sun: "G", cloud: "C", water: "S", foam: "C" },
  { id: "coast",  sky: "S", skyHi: "C", ground: "G", soil: "U", sun: "G", cloud: "C", water: "S", foam: "C" },
  { id: "sea",    sky: "S", skyHi: "C", ground: "U", soil: "P", sun: "G", cloud: "C", water: "S", foam: "C" },
  { id: "dusk",   sky: "V", skyHi: "P", ground: "U", soil: "R", sun: "P", cloud: "P", water: "V", foam: "C" },
  { id: "night",  sky: "V", skyHi: "S", ground: "U", soil: "P", sun: "C", cloud: "P", water: "V", foam: "C" },
  { id: "desert", sky: "S", skyHi: "P", ground: "G", soil: "P", sun: "G", cloud: "C", water: "S", foam: "C" },
  { id: "table",  sky: "S", skyHi: "C", ground: "P", soil: "U", sun: "G", cloud: "C", water: "S", foam: "C" },
];

const BODY_SETS = [
  { R: "R", P: "P", C: "C", G: "G", V: "V", M: "M", S: "S", U: "U" },
  { R: "P", P: "R", C: "C", G: "G", V: "V", M: "M", S: "S", U: "U" },
  { R: "V", P: "P", C: "C", G: "G", V: "R", M: "M", S: "S", U: "U" },
  { R: "G", P: "P", C: "C", G: "R", V: "V", M: "M", S: "S", U: "U" },
  { R: "C", P: "P", C: "R", G: "G", V: "V", M: "M", S: "S", U: "U" },
  { R: "R", P: "G", C: "C", G: "P", V: "V", M: "M", S: "S", U: "U" },
];

/* ---------------- backgrounds ---------------- */

function paintBackground(g, theme, rng, richness) {
  const h = g.length, w = g[0].length;
  const groundH = 9 + Math.floor(rng() * 2);
  const horizon = h - groundH;
  fillRect(g, 0, 0, w, horizon, theme.sky);
  shade(g, 0, 0, w, horizon, theme.sky, theme.skyHi, (c, r) => r < 4 + (c % 5 === 0 ? 1 : 0));
  fillRect(g, 0, horizon, w, groundH, theme.ground);
  shade(g, 0, horizon, w, groundH, theme.ground, theme.soil, (c, r) => r >= horizon + groundH - 3 || ((c + r) % 5 === 0 && r > horizon + 1));
  // Rolling hill behind the subject, so one colour does not dominate the canvas
  // (a huge sky leaves the solver chasing oversized leftovers).
  const hillCol = theme.id === "desert" ? theme.soil : (theme.id === "sea" || theme.id === "coast" ? theme.ground : "U");
  for (let c = 0; c < w; c++) {
    const rise = 3 + Math.round(2 * Math.sin(c / 3.5) + ((c * 3) % 5 === 0 ? 1 : 0));
    for (let k = 0; k < rise; k++) {
      const rr = horizon - 1 - k;
      if (rr > 3) setp(g, c, rr, hillCol);
    }
  }
  // Sun or moon, kept off the outer 2-pixel frame so it stays interior.
  const sx = 5 + Math.floor(rng() * (w - 12));
  const sy = 4 + Math.floor(rng() * 3);
  fillDisk(g, sx, sy, theme.id === "night" ? 2.4 : 2.8, theme.sun);
  if (theme.id === "night") fillDisk(g, sx + 1, sy, 1.4, theme.sky);
  // Clouds / stars
  const extras = 2 + Math.min(6, richness);
  if (theme.id === "night" || theme.id === "dusk") {
    for (let i = 0; i < 4 + Math.min(5, extras); i++) {
      const sx2 = 2 + Math.floor(rng() * (w - 4));
      const sy2 = 2 + Math.floor(rng() * Math.max(2, horizon - 6));
      const ch = i % 3 === 0 ? "G" : "C";
      setp(g, sx2, sy2, ch);
      setp(g, sx2 + 1, sy2, ch);
      setp(g, sx2, sy2 + 1, ch);
      setp(g, sx2 - 1, sy2, ch);
    }
  } else {
    for (let i = 0; i < extras; i++) {
      const cx = 3 + Math.floor(rng() * (w - 6));
      const cy = 3 + Math.floor(rng() * 6);
      fillDisk(g, cx, cy, 1.4, theme.cloud);
      fillDisk(g, cx + 2, cy, 1.6, theme.cloud);
    }
  }
  if (theme.id === "sea" || theme.id === "coast") {
    const waterTop = horizon - 5;
    fillRect(g, 0, waterTop, w, 5, theme.water);
    shade(g, 0, waterTop, w, 5, theme.water, theme.foam, (c, r) => (c + r) % 4 === 0);
    fillRect(g, 0, horizon, w, groundH, theme.ground);
  }
  return { horizon, groundH, sx, sy };
}

/* ---------------- original subject sprites (canonical letters) ---------------- */

const SPRITES = [];

function add(name, kind, themeHint, rows) {
  SPRITES.push({ name, kind, themeHint, rows, w: rows[0].length, h: rows.length });
}

// Food
add("Watermelon", "food", "meadow", [
  ".....MMMM.....",
  "...MMRRRRMM...",
  "..MRRCRRRRRM..",
  ".MRRRRRURRRRM.",
  ".MRRCURRRRRRM.",
  ".MRRRRRRCRRRM.",
  ".MRRRURRRRRRM.",
  "..MRRRRRRRRM..",
  "...MMRRRRMM...",
  ".....MMMM.....",
  "....MM.MM.....",
]);
add("Strawberry", "food", "meadow", [
  "......M.......",
  ".....MMM......",
  "....MRRRM.....",
  "...MRCRRRM....",
  "..MRRRURRRM...",
  "..MRCRRRRRM...",
  "..MRRRRCRRM...",
  "...MRRRRRM....",
  "....MRRRM.....",
  ".....MMM......",
]);
add("Pineapple", "food", "meadow", [
  ".....M.M......",
  "....MMMMM.....",
  ".....MMM......",
  "....GGGGGG....",
  "...GUGGUGGG...",
  "...GGGUGGUG...",
  "...GUGGUGGG...",
  "...GGGUGGUG...",
  "....GGUGGG....",
  ".....GGGG.....",
]);
add("Burger", "food", "table", [
  "...PPPPPPP....",
  "..PCCCPCCCP...",
  "..UUUUUUUUU...",
  "..RRMRRMRRR...",
  "..GGGGGGGGG...",
  "..UUUUUUUUU...",
  "...PPPPPPP....",
]);
add("Donut", "food", "table", [
  "....PPPPP.....",
  "...PRRRRRP....",
  "..PRCRRRRRP...",
  "..PRRR..RRP...",
  "..PRRR..CRP...",
  "..PRRRRRRRP...",
  "...PRRRRRP....",
  "....PPPPP.....",
]);
add("Orange", "food", "table", [
  "......M.......",
  "....PPPPP.....",
  "...PCPPPPP....",
  "..PPPPUPPPP...",
  "..PPPPPPPPP...",
  "..PPPPPPCPP...",
  "...PPPPPPP....",
  "....PPPPP.....",
]);
add("Grapes", "food", "meadow", [
  "......M.......",
  ".....MMM......",
  "....VV.VV.....",
  "...VCVVVCV....",
  "...VVVUVVV....",
  "..VVCVVVCVV...",
  "..VVVVUVVVV...",
  "...VVVVVVV....",
  "....VVVVV.....",
]);
add("Teapot", "object", "table", [
  ".......C......",
  "......CC......",
  "....PPPPPP....",
  "...PCCPPPPP...",
  "UU.PPPPPPPP.P.",
  "UU.PPPPUPPPPP.",
  "...PPPPPPPP...",
  "....PPPPPP....",
  ".....UUUU.....",
]);

// Animals
add("Chick", "bird", "meadow", [
  "......G.......",
  "....GGGGG.....",
  "...GCGGGGG....",
  "...GGGU.GG....",
  "....GGGGG.R...",
  "...YYYYYYY....".replace(/Y/g, "G"),
  "..GGGGGGGGG...",
  "..GGGGUGGGG...",
  "...GG...GG....",
]);
add("Pig", "animal", "meadow", [
  "...............",
  "..PP.......PP..",
  "...PPPPPPPPP...",
  "...PCPPPPPPP...",
  "...PPPPU.PPP...",
  "..PPPPPPPPPRR..",
  "...PPPPPPPPP...",
  "....PP...PP....",
]);
add("Frog", "animal", "meadow", [
  "..C.C..........",
  ".MMMMM.........",
  "MMCMCM.........",
  "MMMMUMM.MMM....",
  ".MMMMMMMMMM....",
  "..MMUUUUMMM....",
  "..MM.....MM....",
]);
add("Dog", "animal", "meadow", [
  "U..............",
  "UU....PPPP.....",
  ".U...PCPPPP....",
  ".....PPPU.PP...",
  ".....PPPPPPP...",
  "....PPPPPPPPP..",
  ".....PP...PP...",
]);
add("Bear", "animal", "meadow", [
  ".UU.....UU.....",
  ".UUUUUUUUU.....",
  ".UCUUUUCUU.....",
  ".UUUUU.UUU.....",
  ".UUUPPPPUUU....",
  ".UUUUUUUUUU....",
  "..UUU...UUU....",
  "...UU...UU.....",
]);
add("Bee", "insect", "meadow", [
  "...CC...CC.....",
  "..CCCC.CCCC....",
  "....GGGGG......",
  "...GUGUGUG.....",
  "...GGGGGGG.....",
  "...GUGUGUG.....",
  "....GGGGG......",
]);
add("Ladybird", "insect", "meadow", [
  "......U.......",
  ".....UUU......",
  "....URRRRU....",
  "...URCURCRU...",
  "...URRRRRRU...",
  "...URCURCRU...",
  "....URRRRU....",
  ".....UUU......",
]);
add("Sheep", "animal", "meadow", [
  "....CCCCCCC....",
  "...CCCCCCCCC...",
  "..CCCCCCCCCCC..",
  "..CCCCU.UCCCC..",
  "..CCCCCCCCCCC..",
  "...CCCUUUCCCC..",
  "....CC...CC.U..",
  "....UU...UU....",
]);
add("Turtle", "sea", "coast", [
  "...............",
  "....MMGGGMM....",
  "...MGUGGUGGM...",
  "..MMGGUGGUGMU..",
  "..MGUGGUGGGMU..",
  "...MMGGGGGMM...",
  "...M.......M...",
]);
add("Crab", "sea", "coast", [
  "R.....R........",
  ".R...R.........",
  "RRRRRRRRR......",
  "RRCRRCRRR......",
  "RRRRRRRRR......",
  "R.R...R.R......",
]);
add("Whale", "sea", "sea", [
  "..........CC...",
  ".........CCCC..",
  "....SSSSSSS....",
  "...SSCSSUSSS...",
  "..SSSSSSSSSSU..",
  "..SSSSSSSSSS...",
  "...SSSUUUSSS...",
  "....SSSSSSS....",
]);
add("Octopus", "sea", "sea", [
  "....VVVVV......",
  "...VCVVVVV.....",
  "...VVV.VVV.....",
  "....VVVVV......",
  "..V.V.V.V.V....",
  "..V.V.V.V.V....",
  ".V...V.V..V....",
]);
add("Seahorse", "sea", "sea", [
  ".....PP........",
  "....PCPP.......",
  "....PP.P.......",
  ".....PPP.......",
  "......PP.......",
  ".....PPP.......",
  "....PP.........",
  ".....PP........",
  "....P..........",
]);
add("Parrot", "bird", "meadow", [
  "......G........",
  ".....GGG.......",
  "....GCGGG.RR...",
  "....GGU.GG.....",
  "...VVVVVVV.....",
  "...VVUVVVV.....",
  "....VVVVV......",
  ".....G.G.......",
]);

// Buildings
add("Lighthouse", "landmark", "coast", [
  "......RR.......",
  ".....RRRR......",
  "......CC.......",
  ".....CCCC......",
  ".....CWWC......".replace(/W/g, "G"),
  ".....CCCC......",
  "....RRRRRR.....",
  "....RCCCCR.....",
  "....RRRRRR.....",
  "....RCCCCR.....",
  "....RRRRRR.....",
  "...UUUUUUUU....",
]);
add("Windmill", "landmark", "meadow", [
  "C.....C........",
  ".C.C.C.........",
  "..CCC..C.......",
  "...C.CC........",
  "....PPP........",
  "...PPPPP.......",
  "...PCPCP.......",
  "...PPPPP.......",
  "...PPPPP.......",
  "..UU...UU......",
]);
add("Barn", "building", "meadow", [
  ".....RRRR......",
  "....RRRRRR.....",
  "...RRRRRRRR....",
  "..RRRRRRRRRR...",
  "..CCCCCCCCCC...",
  "..CRRRRRRRRC...",
  "..CRRUUUURRC...",
  "..CRRUCCURRC...",
  "..CRRRRRRRRC...",
  "..UUUUUUUUUU...",
]);
add("Tent", "building", "night", [
  "......R........",
  ".....RRR.......",
  "....RRRRR......",
  "...RRRCRRR.....",
  "..RRRRRRRRR....",
  "..RRRUUURRR....",
  "..RRRRRRRRR....",
  "...UU...UU.....",
]);
add("Igloo", "building", "night", [
  ".....CCCCC......",
  "....CCVCCVCC....",
  "...CC......CC...",
  "...CC..UU..CC...",
  "...CC.U..U.CC...",
  "...CCVCCVCCCC...",
  "....CCVCCVCC....",
  ".....CCCCCC.....",
]);
add("Well", "building", "meadow", [
  "....U.....U....",
  "....UUUUUUU....",
  ".....U.P.U.....",
  ".....UUUUU.....",
  "....SSSSSSS....",
  "....SCCCCCS....",
  "....SSSSSSS....",
  "....UUUUUUU....",
]);

// Vehicles
add("Train", "vehicle", "day", [
  "U..............",
  "UU....CCCCCC...",
  "U.U...C.C.C.C..",
  "RRRRRRCCCCCCRR.",
  "RGGGRRRRRRRRGR.",
  "RRRRRRRRRRRRRR.",
  "U.UU.......UU.U",
]);
add("Bus", "vehicle", "day", [
  "..GGGGGGGGGG...",
  "..GCCCCCCCCG...",
  "..GCGCGCGCCG...",
  "..GGGGGGGGGG...",
  "..GGUUUGGUUU...",
  "..U.......U....",
]);
add("Car", "vehicle", "day", [
  "....RRRRR......",
  "...RRCCCCR.....",
  "..RRRRRRRRRR...",
  "..RRRRRRRRRR...",
  "...U......U....",
]);
add("Plane", "vehicle", "day", [
  ".........C.....",
  "........CC.....",
  "CC....CCCCCCC..",
  "CCCCCCCCCCCCCC.",
  "......CC.G.....",
  ".....CCCC......",
  ".......CC......",
]);
add("Helicopter", "vehicle", "day", [
  "UUUUUUUUU......",
  "....U..........",
  "...PPPPP.U.....",
  "...PCCCPP......",
  "...PPPPPP......",
  "....U..U.......",
]);
add("Submarine", "vehicle", "sea", [
  "......U........",
  "......U........",
  ".....GGG.......",
  "..GGGGCGGGGGG..",
  ".GGGGGGGGGGGGU.",
  ".GGGGGGGGGGGG..",
  "..GGG....GGG...",
]);
add("Tractor", "vehicle", "meadow", [
  ".....GG........",
  "....GGGG.PPP...",
  "....GCGGPPPP...",
  "..UUUUUUUUU....",
  "..U.U...U.U....",
]);
add("Bicycle", "vehicle", "day", [
  "......RR.......",
  ".....R.........",
  "....RRRRR......",
  "...U.....U.....",
  "..U.U...U.U....",
  "...U.....U.....",
]);

// Plants & objects
add("Cactus", "plant", "desert", [
  ".....M.........",
  "....MMM..M.....",
  "....MMM.MMM....",
  "..M.MMMMMM.....",
  ".MMMMMMMMM.....",
  "....MMMMM......",
  "....MMMMM......",
  "....UUUUU......",
]);
add("Sunflower", "plant", "meadow", [
  ".....GGGGG.....",
  "....GGRRRGG....",
  "....GRRRRRG....",
  "....GGRRRGG....",
  ".....GGGGG.....",
  "......MMM......",
  "......MMM......",
  "......MMM......",
]);
add("Palm", "plant", "coast", [
  "..M.M.M.M......",
  "...MMMMM.......",
  "....M.M........",
  ".....U.........",
  ".....U.........",
  ".....U.........",
  ".....U.........",
  "....UUU........",
]);
add("Potted Plant", "plant", "table", [
  ".....MMM.......",
  "....MMMMM......",
  "...MM.M.MM.....",
  ".....MMM.......",
  ".....PPP.......",
  "....PPPPP......",
  "....PPPPP......",
  ".....PPP.......",
]);
add("Umbrella", "object", "coast", [
  ".....RRRRR.....",
  "....RRRCRRR....",
  "...RRRRRRRRR...",
  "........U......",
  "........U......",
  "........U......",
  ".......UU......",
]);
add("Kite", "toy", "day", [
  ".....R.........",
  "....RVR........",
  "...RVRVR.......",
  "....RVR........",
  ".....R.G.......",
  "........G......",
  ".........G.....",
]);
add("Lantern", "object", "night", [
  "......UU.......",
  ".....UGGU......",
  "....UGCCGU.....",
  "....UGGGGU.....",
  "...UUGCCGUU....",
  "....UGGGGU.....",
  "....UGCCGU.....",
  ".....UGGU......",
  "....RUUUUR.....",
  "......MM.......",
]);
add("Gift", "object", "table", [
  "....R...R......",
  ".....RRR.......",
  "...GGGRGGG.....",
  "...GGRRRGG.....",
  "...GGGRGGG.....",
  "...GGGGGGG.....",
]);
add("Clock", "object", "table", [
  "....CCCCC......",
  "...CCUUUCC.....",
  "..CCU.C.UCC....",
  "..CCU.C..CC....",
  "..CCU...UCC....",
  "...CCUUUCC.....",
  "....CCCCC......",
]);
add("Trophy", "object", "table", [
  "....C.C.C......",
  "....GGGGG......",
  "...GGCCCGG.....",
  "....GGGGG......",
  ".....UUU.......",
  "......U........",
  ".....UUU.......",
]);
add("Camera", "object", "day", [
  ".....CCC.......",
  "...UUUUUUU.....",
  "...UCCGCUUU....",
  "...UCCGCCUU....",
  "...UUUUUUU.....",
]);
add("Backpack", "object", "day", [
  "....U...U......",
  "....VVVVV......",
  "...VCCVVVV.....",
  "...VVVUVVV.....",
  "...VVVVVVV.....",
  "...VV...VV.....",
]);

// Food
add("Cake", "food", "table", [
  "....CCCCCC.....",
  "...CRRRRRRC....",
  "...CCCCCCCC....",
  "...CPPPPPPC....",
  "...CCCCCCCC....",
  "....UUUUUU.....",
]);
add("Pizza", "food", "table", [
  "......G........",
  "....GGGGG......",
  "...GGRRRGG.....",
  "..GGRPRPRGG....",
  "..GRRRRRRRG....",
  "...GGGGGGG.....",
]);
add("Ice Cream", "food", "table", [
  ".....CCC.......",
  "....CCCCC......",
  "...CCVCCVC.....",
  "....CCCCC......",
  ".....PPP.......",
  ".....PUP.......",
  "......P........",
]);
add("Sushi", "food", "table", [
  "...............",
  "...MMMMMMMM....",
  "...MCRRCRRM....",
  "...MCCRCRCM....",
  "...MMMMMMMM....",
  "....PP..PP.....",
]);
add("Pear", "food", "meadow", [
  "......U........",
  ".....MMM.......",
  "....MCMMM......",
  "....MMMMMM.....",
  "....MMUMMM.....",
  ".....MMMM......",
]);
add("Cheese", "food", "table", [
  "....GGGGG......",
  "...GGCGCGG.....",
  "...GGGGCGGG....",
  "...GCGGGGGG....",
  "....GGUGGG.....",
  ".....GGGG......",
]);

// Drink
add("Mug", "drink", "table", [
  "....CCCCC.CC...",
  "....C...C.C....",
  "....CUUUC.C....",
  "....CUUUC.C....",
  "....CCCCCCC....",
  ".....UUUUU.....",
]);
add("Juice", "drink", "table", [
  "......C........",
  ".....CCC.......",
  ".....GGG.......",
  "....GCGCG......",
  "....GGGGG......",
  "....GGUGG......",
  ".....CCC.......",
]);
add("Soda", "drink", "table", [
  ".....CCC.......",
  ".....RRR.......",
  "....RCCCR......",
  "....RRRRR......",
  "....RUUUR......",
  "....RRRRR......",
  ".....CCC.......",
]);
add("Wine", "drink", "table", [
  ".....CCC.......",
  ".....V.V.......",
  ".....VVV.......",
  ".....VUV.......",
  "......V........",
  "......U........",
  ".....UUU.......",
]);
add("Cocktail", "drink", "table", [
  "....R...G......",
  ".....PPP.......",
  ".....PCP.......",
  "......P........",
  "......U........",
  ".....UUU.......",
]);
add("Milkshake", "drink", "table", [
  "......R........",
  ".....CCC.......",
  "....CCPCC......",
  "....CCCCC......",
  "....PPPPP......",
  "....PUPUP......",
  ".....PPP.......",
]);

// Land animals
add("Cat", "animal", "table", [
  "....U...U......",
  "....UUUUU......",
  "....UCUCU......",
  "....UURUU......",
  "....UUUUU......",
  ".....U.U.......",
]);
add("Fox", "animal", "meadow", [
  "....P...P......",
  "....PPPPP......",
  "....PCPCP......",
  "....PPUPP......",
  "...PPPPPPP.....",
  "....P...P......",
]);
add("Rabbit", "animal", "meadow", [
  "....C.C........",
  "....CPC........",
  "....CCCC.......",
  "....C.C.C......",
  "....CCCCC......",
  ".....C.C.......",
]);
add("Elephant", "animal", "meadow", [
  "......VVV......",
  "....VVVCVV.....",
  "....VVVVVVU....",
  "....UVVVVV.....",
  "....U.U.U......",
]);
add("Mouse", "animal", "table", [
  ".........C.....",
  "....CCCC.C.....",
  "....CUCCC......",
  "....CCCCC......",
  ".....C.C.......",
]);

// Birds
add("Owl", "bird", "night", [
  ".....UUU.......",
  "....UCGCU......",
  "....UCCCU......",
  "....UUGUU......",
  ".....UUU.......",
  ".....U.U.......",
]);
add("Duck", "bird", "meadow", [
  "......G........",
  ".....GGG.......",
  "....GGCGG......",
  "...GGGGGGG.....",
  "...G.....G.....",
  "....GGGGG......",
]);
add("Swan", "bird", "coast", [
  "......C........",
  ".....CC........",
  ".....C.C.......",
  "....CCCCC......",
  "...CCCCCCC.....",
  "....CC.CC......",
]);
add("Flamingo", "bird", "coast", [
  "......P........",
  ".....PP........",
  ".....PCP.......",
  "....PPP........",
  ".....P.........",
  ".....PP........",
  "....P..........",
]);

// Insects
add("Butterfly", "insect", "meadow", [
  "...............",
  "...VV.G.RR.....",
  "..VVVCGCRRR....",
  "...VV.G.RR.....",
  "...............",
]);
add("Dragonfly", "insect", "meadow", [
  "...............",
  "..CC.SS.CC.....",
  "...C.UU.C......",
  "..CC.SS.CC.....",
  "...............",
]);
add("Snail", "insect", "meadow", [
  ".....PPP.......",
  "....PUPUP......",
  "....PPPPP......",
  "...MMMMMMM.....",
  "..........M....",
]);

// Sea
add("Fish", "sea", "sea", [
  "...............",
  "....GG.........",
  "...GCGGGG......",
  "...GGUGGGG.....",
  "....GG..G......",
]);
add("Dolphin", "sea", "sea", [
  "......S........",
  ".....SSS.......",
  "....SSCSSS.....",
  "...SSSSSSS.....",
  "....SS..S......",
]);
add("Starfish", "sea", "coast", [
  "......P........",
  ".....PPP.......",
  "..PPPPCPPP.....",
  "...PP.P.PP.....",
  "...P.....P.....",
]);
add("Jellyfish", "sea", "sea", [
  "....PPPPP......",
  "...PPCPCPP.....",
  "....PPPPP......",
  "....P.P.P......",
  "....P.P.P......",
]);

// Vehicles
add("Boat", "vehicle", "coast", [
  "......C........",
  "......C........",
  ".....CCC.......",
  "...UUUUUUU.....",
  "....UUUUU......",
]);
add("Sailboat", "vehicle", "coast", [
  "......U........",
  ".....CUC.......",
  "....CCUC.......",
  "....CCCUC......",
  "...RRRRRRR.....",
  "....RRRRR......",
]);
add("Rocket", "vehicle", "night", [
  "......C........",
  ".....CCC.......",
  ".....CSC.......",
  ".....CCC.......",
  "....UCCCCU.....",
  "....U....U.....",
  ".....R.R.......",
]);
add("Truck", "vehicle", "day", [
  "..GGGG..CCC....",
  "..G..G..CCC....",
  "..GGGGGGGGG....",
  "..GGUUGGUUG....",
  "...U..U..U.....",
]);
add("Balloon", "vehicle", "day", [
  ".....RRR.......",
  "....RRCRR......",
  "....RRRRR......",
  ".....RRR.......",
  "......U........",
  ".....UUU.......",
]);

// Landmarks
add("Tower", "landmark", "day", [
  ".....CCC.......",
  "....CCCCC......",
  ".....CSC.......",
  ".....CCC.......",
  "....CSSSC......",
  "....CCCCC......",
  "....CCCCC......",
  "....UUUUU......",
]);
add("Pyramid", "landmark", "desert", [
  "......G........",
  ".....GCG.......",
  "....GCGCG......",
  "...GCGCGCG.....",
  "..GGGGGGGGG....",
  "..UUUUUUUUU....",
]);
add("Castle", "landmark", "dusk", [
  "..C.C.....C.C..",
  "..CCC.....CCC..",
  "..CCCCCCCCCCC..",
  "..CCSCCCSCCSC..",
  "..CCCCCCCCCCC..",
  "..UUUUUUUUUUU..",
]);
add("Bridge", "landmark", "coast", [
  "...............",
  "..U.........U..",
  "..UU..CCC..UU..",
  "..UUUUCCCCCUU..",
  "....UUUUUUU....",
]);

// Buildings
add("Cottage", "building", "meadow", [
  "......R........",
  ".....RRR.......",
  "....RRRRR......",
  "...RRRRRRR.....",
  "...CCCGCCCC....",
  "...CCCGCCCC....",
  "....UUUUUU.....",
]);
add("House", "building", "day", [
  ".....RRRR......",
  "....RRRRRR.....",
  "...RRRRRRRR....",
  "...CCCCCCCC....",
  "...CCSCCGCC....",
  "...CCCCCCCC....",
  "....UUUUUU.....",
]);

// Music
add("Guitar", "music", "table", [
  "..........U....",
  ".........U.....",
  "....PPP.U......",
  "...PUPPP.......",
  "...PPPPP.......",
  "....PPP........",
]);
add("Piano", "music", "table", [
  "...............",
  "...UUUUUUU.....",
  "...UCUCACU.....".replace("A","C"),
  "...UUUUUUU.....",
  "...U.....U.....",
  "...UUUUUUU.....",
]);
add("Drum", "music", "table", [
  "....CCCCC......",
  "...CCUUUCC.....",
  "...CCCCCCC.....",
  "...UU...UU.....",
  "....U...U......",
]);
add("Trumpet", "music", "table", [
  "...............",
  "..GGGGGGG......",
  "..G.G.G.GGGG...",
  "..GGGGGGG......",
  "...............",
]);
add("Violin", "music", "table", [
  "..........C....",
  ".........C.....",
  ".....PP.C......",
  "....PUPP.......",
  "....PPPP.......",
  ".....PP........",
]);

// Sport
add("Football", "sport", "meadow", [
  ".....CCC.......",
  "....CUCUC......",
  "...CCUUUCC.....",
  "....CUCUC......",
  ".....CCC.......",
]);
add("Tennis", "sport", "meadow", [
  ".....MMM.......",
  "....MCMCM......",
  "....MMMMM......",
  "......U........",
  "......U........",
  ".....UUU.......",
]);
add("Basketball", "sport", "day", [
  ".....PPP.......",
  "....PUPUP......",
  "...PPUUUPP.....",
  "....PUPUP......",
  ".....PPP.......",
]);
add("Skateboard", "sport", "day", [
  "...............",
  "...RRRRRRRR....",
  "...RCCCCCCR....",
  "....U....U.....",
  "...U.U..U.U....",
]);
add("Goal", "sport", "meadow", [
  "..CCCCCCCCC....",
  "..C.......C....",
  "..C..CCC..C....",
  "..C.......C....",
  "..UUUUUUUUU....",
]);

// Plants
add("Rose", "plant", "meadow", [
  ".....RRR.......",
  "....RRCRR......",
  ".....RRR.......",
  "......M........",
  "....M.M.M......",
  "......M........",
]);
add("Tree", "plant", "meadow", [
  ".....MMM.......",
  "....MMMMM......",
  "...MMCMMMM.....",
  "....MMMMM......",
  "......U........",
  "......U........",
  ".....UUU.......",
]);
add("Daisy", "plant", "meadow", [
  "....C.C.C......",
  ".....CGC.......",
  "....C.C.C......",
  "......M........",
  "......M........",
]);
add("Pine", "plant", "night", [
  "......M........",
  ".....MMM.......",
  "....MMMMM......",
  "...MMMMMMM.....",
  "......U........",
  "......U........",
]);

// Weather
add("Rainbow", "weather", "day", [
  "..RRRRRRRRR....",
  "..RGGGGGGGR....",
  "..RGVVVVVGR....",
  "..RGV...VGR....",
  "...........  ..".replace("  ",".."),
]);
add("Sun", "weather", "day", [
  "......G........",
  "..G.GGGGG.G....",
  "....GGCGG......",
  "....GGGGG......",
  "..G.GGGGG.G....",
  "......G........",
]);
add("Snowflake", "weather", "night", [
  "......C........",
  "....C.C.C......",
  ".....CCC.......",
  "...CCCCCCC.....",
  ".....CCC.......",
  "....C.C.C......",
  "......C........",
]);
add("Lightning", "weather", "night", [
  "......GG.......",
  ".....GG........",
  "....GGGGG......",
  "......GG.......",
  ".....GG........",
  "....GG.........",
]);
add("Raincloud", "weather", "day", [
  ".....CCC.......",
  "....CCCCC......",
  "...CCCCCCC.....",
  "....S.S.S......",
  "....S.S.S......",
]);

// Space
add("Planet", "space", "night", [
  ".....SSS.......",
  "....SCCSS......",
  "...SSSSUSS.....",
  "....SSSSS......",
  ".....SSS.......",
]);
add("Moon", "space", "night", [
  ".....CCC.......",
  "....C..CC......",
  "...C...UCC.....",
  "....C..CC......",
  ".....CCC.......",
]);
add("Satellite", "space", "night", [
  "..CCC...CCC....",
  "...C.....C.....",
  "....UUUUU......",
  "...C.UGU.C.....",
  "..CCC...CCC....",
]);
add("UFO", "space", "night", [
  ".....CCC.......",
  "....CGCGC......",
  "...UUUUUUU.....",
  "....U.U.U......",
  ".....M.M.......",
]);
add("Comet", "space", "night", [
  "C..............",
  ".CC...C........",
  "..CCCCC........",
  "...CCGCC.......",
  "....CCC........",
]);

// Tools
add("Hammer", "tool", "table", [
  "...UUUUU.......",
  "...U...U.......",
  ".....P.........",
  ".....P.........",
  ".....P.........",
  ".....P.........",
]);
add("Key", "tool", "table", [
  "...............",
  "..GGG..........",
  "..G.GGGGGG.....",
  "..GGG..G.G.....",
  "...............",
]);
add("Scissors", "tool", "table", [
  "..SS.....SS....",
  "...S.....S.....",
  "....SSSSS......",
  "...S.....S.....",
  "..UU.....UU....",
]);
add("Wrench", "tool", "table", [
  "..CC...........",
  "..C.C..........",
  "...CCCCCCCC....",
  "..........C.C..",
  "...........CC..",
]);
add("Paintbrush", "tool", "table", [
  "......RRR......",
  "......RUR......",
  ".......U.......",
  ".......C.......",
  ".......C.......",
  "......CCC......",
]);

// Toys
add("Teddy", "toy", "table", [
  "...P.PPP.P.....",
  "....PPPPP......",
  "....PCPCP......",
  "....PPUPP......",
  "...PPPPPPP.....",
  "....P...P......",
]);
add("Robot", "toy", "table", [
  "....C...C......",
  "....CCCCC......",
  "....CGCGC......",
  "...CCCCCCCC....",
  "....CCUCC......",
  "....C...C......",
]);
add("Dice", "toy", "table", [
  "....CCCCC......",
  "...CCUCUCC.....",
  "...C.CCC.C.....",
  "...CCUCUCC.....",
  "....CCCCC......",
]);
add("Yoyo", "toy", "table", [
  "......U........",
  "......U........",
  "....RRRRR......",
  "...RRUCURR.....",
  "....RRRRR......",
]);

// Clothes
add("Hat", "clothes", "day", [
  ".....RRR.......",
  "....RRRRR......",
  "....RUUUR......",
  "...RRRRRRR.....",
  "..RRRRRRRRR....",
]);
add("Boot", "clothes", "table", [
  "....UU.........",
  "....UU.........",
  "....UU.........",
  "....UUUUU......",
  "....UUUCU......",
  ".....UUU.......",
]);
add("Dress", "clothes", "table", [
  ".....VV........",
  ".....VV........",
  "....VVVV.......",
  "...VVCCVV......",
  "..VVVVVVVV.....",
  "..VVVVVVVV.....",
]);
add("Crown", "clothes", "dusk", [
  "...............",
  "..G.G.G.G......",
  "..GGGGGGG......",
  "..GGCGCGG......",
  "..GGGGGGG......",
]);
add("Scarf", "clothes", "night", [
  "...............",
  "..RRRRRRR......",
  "..RCR.RCR......",
  "..RRR..RRR.....",
  "........RR.....",
  "........RR.....",
]);

// Fantasy
add("Dragon", "fantasy", "dusk", [
  ".........R.....",
  "...MM...RR.....",
  "..MRRMRRRR.....",
  "..MRCRRRRRR....",
  "...MRRR..R.....",
  "....M.M........",
]);
add("Unicorn", "fantasy", "meadow", [
  "......G........",
  ".....GCC.......",
  "....CCCCC......",
  "....C.C.C......",
  "...CCCCCCC.....",
  "....C...C......",
]);
add("Ghost", "fantasy", "night", [
  ".....CCC.......",
  "....CCCCC......",
  "....CUCUC......",
  "....CCCCC......",
  "....CC.CC......",
  "....C.C.C......",
]);
add("Mermaid", "fantasy", "sea", [
  ".....PP........",
  "....PPPP.......",
  "....PCCP.......",
  "....PPPP.......",
  ".....MMM.......",
  "....MMUMM......",
]);
add("Wizard", "fantasy", "night", [
  "......V........",
  ".....VVV.......",
  "....VVVVV......",
  ".....PCP.......",
  "....PPPPP......",
  "....P.P.P......",
]);

if (SPRITES.length < 60) {
  throw new Error("endless library too small: " + SPRITES.length);
}

const PROPS = {
  flower: ["..R..", ".RGR.", "..M..", "..M.."],
  tulip:  [".V.V.", ".VVV.", "..V..", "..M.."],
  bush:   [".MMM.", "MMMMM", ".MMM."],
  rock:   [".UU.", "UUUU"],
  fish:   [".GG.", "GCGC", ".GG."],
  star:   [".C.", "CCC", ".C."],
  shell:  [".PP.", "PCPP", ".PP."],
  mushroom: [".RRR.", "RRRRR", "..C..", "..C.."],
  fence:  ["U.U.U", "UUUUU"],
  buoy:   [".R.", "RRR", ".C."],
};

/* ---------------- composition ---------------- */

function pickTheme(subject, index) {
  const hint = subject.themeHint;
  const named = THEMES.find((t) => t.id === hint);
  if (named) return named;
  return THEMES[Math.abs(index * 5 + subject.name.length) % THEMES.length];
}

function bodyPal(index, rng) {
  return BODY_SETS[Math.abs(index * 3 + Math.floor(rng() * 0.001) + subjectHash(index)) % BODY_SETS.length];
}

function subjectHash(index) {
  return ((index + 1) * 7 + (index * index * 3)) >>> 0;
}

// Consecutive endless levels always change category. 19 kinds; 19 is prime
// so a coprime step also works if the order is ever shuffled.
const KIND_ORDER = [
  "food", "vehicle", "animal", "landmark", "music", "sea",
  "plant", "sport", "bird", "tool", "drink", "fantasy",
  "weather", "insect", "clothes", "space", "toy", "building", "object",
];

function spritesOf(kind) {
  return SPRITES.filter((s) => s.kind === kind);
}

function pickSubject(index) {
  const n = index - 30; // 0 on L31
  const kind = KIND_ORDER[((n % KIND_ORDER.length) + KIND_ORDER.length) % KIND_ORDER.length];
  const pool = spritesOf(kind);
  if (!pool.length) return SPRITES[((n % SPRITES.length) + SPRITES.length) % SPRITES.length];
  const turn = Math.floor(n / KIND_ORDER.length);
  return pool[((turn % pool.length) + pool.length) % pool.length];
}

function pickSecond(index, first) {
  const n = index - 30;
  if (n < 20) return null; // from L51, a second subject enriches the scene
  const ki = Math.max(0, KIND_ORDER.indexOf(first.kind));
  // Jump far around the wheel so the companion is a different category.
  const kind = KIND_ORDER[(ki + 7) % KIND_ORDER.length];
  const pool = spritesOf(kind);
  if (!pool.length) return null;
  let s = pool[Math.floor(n / 3) % pool.length];
  if (s.name === first.name) s = pool[(Math.floor(n / 3) + 1) % pool.length];
  return s;
}

const NEAR_LETTER = {
  R: ["P", "U", "V", "G"],
  C: ["P", "G", "S", "M"],
  M: ["G", "S", "C", "U"],
  P: ["R", "G", "C", "U"],
  G: ["P", "M", "C", "R"],
  V: ["U", "R", "S", "P"],
  S: ["C", "M", "V", "G"],
  U: ["R", "V", "P", "M"],
};
function nearestLetter(ch, pal) {
  if (!ch || ch === "." || ch === " ") return ch;
  if (pal.includes(ch)) return ch;
  for (const n of (NEAR_LETTER[ch] || [])) if (pal.includes(n)) return n;
  return pal[0];
}
function lettersIn(rows) {
  const s = new Set();
  for (const line of rows) for (const ch of line) if (ch && ch !== "." && ch !== " ") s.add(ch);
  return [...s];
}
function bindTheme(theme, pal) {
  const pick = (...prefs) => {
    for (const c of prefs) if (c && pal.includes(c)) return c;
    return pal[0];
  };
  return {
    ...theme,
    sky: pick(theme.sky, "S", "V", "C"),
    skyHi: pick(theme.skyHi, theme.sky, "C", "P"),
    ground: pick(theme.ground, "M", "U", "G", "P"),
    soil: pick(theme.soil, "U", "R", "P"),
    sun: pick(theme.sun, "G", "P", "C"),
    cloud: pick(theme.cloud, "C", "P", "S"),
    water: pick(theme.water, "S", "V"),
    foam: pick(theme.foam, "C", "P"),
  };
}
function buildPalette(subjectRows, secondRows, theme, budget) {
  const cap = Math.max(4, Math.min(6, budget || 5));
  const sub = lettersIn(subjectRows);
  const reserve = cap <= 4 ? 1 : 2;
  const pal = sub.slice(0, Math.max(2, cap - reserve));
  const extras = [
    theme.sky, theme.ground, theme.soil, theme.sun, theme.cloud, theme.skyHi,
    ...lettersIn(secondRows || []),
    "C", "U", "M", "S", "G", "P", "R", "V",
  ];
  for (const ch of extras) {
    if (pal.length >= cap) break;
    if (ch && !pal.includes(ch)) pal.push(ch);
  }
  return pal.slice(0, cap);
}
function remapRows(rows, pal) {
  return rows.map((line) => [...line].map((ch) => (ch === "." || ch === " " ? ch : nearestLetter(ch, pal))).join(""));
}

function clampColors(g, budget, boxes) {
  const cap = Math.max(4, Math.min(6, budget || 5));
  const inSub = (x, y) => anyBox(x, y, boxes);
  for (let guard = 0; guard < 16; guard++) {
    const counts = letterCounts(g);
    const used = Object.keys(counts).sort((a, b) => counts[a] - counts[b]);
    if (used.length <= cap) return;
    // Prefer merging a scarce accent that lives mostly outside the subject.
    let from = used[0];
    for (const ch of used) {
      let inside = 0, total = 0;
      for (let y = 0; y < g.length; y++) for (let x = 0; x < g[0].length; x++) {
        if (g[y][x] !== ch) continue;
        total++;
        if (inSub(x, y)) inside++;
      }
      if (inside * 2 <= total) { from = ch; break; }
    }
    const allowed = used.filter((c) => c !== from);
    const fallback = allowed.sort((a, b) => counts[b] - counts[a])[0];
    for (let y = 0; y < g.length; y++) {
      for (let x = 0; x < g[0].length; x++) {
        if (g[y][x] !== from) continue;
        const neigh = {};
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const ch = g[y + dy] && g[y + dy][x + dx];
          if (ch && allowed.includes(ch)) neigh[ch] = (neigh[ch] || 0) + 1;
        }
        const best = Object.keys(neigh).sort((a, b) => neigh[b] - neigh[a])[0];
        g[y][x] = best || fallback;
      }
    }
  }
}

function overlapsAvoid(x, y, w, h, avoid) {
  const list = !avoid ? [] : (Array.isArray(avoid) ? avoid : [avoid]);
  return list.some((box) =>
    box && x < box.x + box.w + 2 && x + w > box.x - 2 && y < box.y + box.h + 2 && y + h > box.y - 2
  );
}

function plantMissing(g, need, rng, avoid) {
  const present = new Set();
  for (const row of g) for (const ch of row) if (ch && ch !== ".") present.add(ch);
  const accents = { R: "flower", V: "tulip", G: "fish", P: "shell", C: "star", M: "bush", U: "rock" };
  if (present.size >= need) return;
  for (const ch of LETTERS) {
    if (present.size >= need) return;
    if (present.has(ch)) continue;
    let placed = false;
    for (let tries = 0; tries < 40 && !placed; tries++) {
      const cx = 2 + Math.floor(rng() * (g[0].length - 6));
      const cy = 2 + Math.floor(rng() * (g.length - 6));
      if (overlapsAvoid(cx, cy, 5, 4, avoid)) continue;
      const prop = PROPS[accents[ch]] || PROPS.star;
      stamp(g, cx, cy, prop, null);
      let found = false;
      for (const row of g) if (row.includes(ch)) { found = true; break; }
      if (!found) fillDisk(g, cx + 1, cy + 1, 1.2, ch);
      placed = true;
    }
    if (!placed) {
      // Last resort: a 2×2 patch in a corner of the sky, away from the subject.
      const cx = avoid && !Array.isArray(avoid) && avoid.x > 8 ? 2 : 2;
      const cy = 2;
      fillDisk(g, cx + 1, cy + 1, 1.3, ch);
    }
    present.add(ch);
  }
}

function addRichness(g, theme, horizon, richness, rng) {
  const propList = theme.id === "sea" || theme.id === "coast"
    ? ["fish", "shell", "buoy", "star"]
    : theme.id === "night"
      ? ["star", "mushroom", "bush"]
      : ["flower", "tulip", "bush", "rock", "mushroom", "fence"];
  const n = Math.min(8, 1 + richness);
  for (let i = 0; i < n; i++) {
    const key = propList[Math.floor(rng() * propList.length)];
    const rows = PROPS[key];
    const x = 1 + Math.floor(rng() * (g[0].length - rows[0].length - 2));
    const y = key === "star"
      ? (2 + Math.floor(rng() * Math.max(2, horizon - 6)))
      : (horizon - (rows.length - 1) + Math.floor(rng() * 2));
    stamp(g, x, y, rows, null);
  }
  // Fine brick / grass / ripple ticks for later levels.
  if (richness >= 4) {
    for (let i = 0; i < richness * 3; i++) {
      const x = 2 + Math.floor(rng() * (g[0].length - 4));
      const y = 2 + Math.floor(rng() * (g.length - 4));
      const here = g[y][x];
      if (!here || here === ".") continue;
      const tick = (here === theme.ground) ? theme.soil
        : (here === theme.sky) ? theme.skyHi
        : (here === theme.water) ? theme.foam
        : here;
      if ((x + y + i) % 2 === 0) setp(g, x, y, tick);
    }
  }
}

function trimRows(rows) {
  let top = 0, bot = rows.length - 1, left = rows[0].length, right = 0;
  while (top < rows.length && /^[ .]*$/.test(rows[top])) top++;
  while (bot > top && /^[ .]*$/.test(rows[bot])) bot--;
  for (let r = top; r <= bot; r++) {
    const l = rows[r].search(/[^ .]/);
    const rr = rows[r].replace(/[ .]+$/, "").length;
    if (l >= 0 && l < left) left = l;
    if (rr > right) right = rr;
  }
  if (top > bot) return rows;
  return rows.slice(top, bot + 1).map((line) => line.slice(left, right));
}

function scale2(rows) {
  const out = [];
  for (const line of rows) {
    let wide = "";
    for (const ch of line) wide += ch + ch;
    out.push(wide, wide);
  }
  return out;
}

function cropRows(rows, maxW, maxH) {
  let out = rows;
  if (out[0].length > maxW) {
    const extra = out[0].length - maxW;
    const left = Math.floor(extra / 2);
    out = out.map((line) => line.slice(left, left + maxW));
  }
  if (out.length > maxH) {
    const extra = out.length - maxH;
    const top = Math.floor(extra / 2);
    out = out.slice(top, top + maxH);
  }
  return out;
}

function preparedSprite(subject, pal, maxW, maxH) {
  let rows = trimRows(subject.rows);
  // A 15-wide sprite is 30 pixels at 2×, just over the 28-wide canvas.
  // Scale anyway and crop a sliver so the subject fills the scene instead
  // of sitting as a tiny island.
  if (rows[0].length * 2 <= maxW + 4 && rows.length * 2 <= maxH + 4) rows = scale2(rows);
  rows = cropRows(rows, maxW, maxH);
  const mapped = pal ? rows.map((line) => [...line].map((ch) => (ch === "." || ch === " " ? ch : (pal[ch] || ch))).join("")) : rows;
  return { rows: mapped, w: mapped[0].length, h: mapped.length };
}

function placeSprite(g, subject, pal, x, y) {
  stamp(g, x, y, subject.rows, pal);
}

function signaturePal(subject) {
  // Keep identity colours for food, buildings and plants so a watermelon
  // never becomes peach, a sunflower never loses its gold, etc.
  if (subject.kind === "food" || subject.kind === "building" || subject.kind === "plant") return null;
  return true; // caller may still pass a body pal
}


function inBox(x, y, box) {
  return box && x >= box.x && x < box.x + box.w && y >= box.y && y < box.y + box.h;
}

function anyBox(x, y, boxes) {
  if (!boxes) return false;
  const list = Array.isArray(boxes) ? boxes : [boxes];
  return list.some((b) => inBox(x, y, b));
}

function raiseDetail(g, theme, horizon, minDetail, boxes) {
  const h = g.length, w = g[0].length;
  const score = () => pictureMetricsFromGrid(g).detail;
  // Connected decorations only — never isolated speckles, which leave the
  // solver chasing 1-stitch leftovers late in a level.
  const props = theme.id === "sea" || theme.id === "coast"
    ? [PROPS.fish, PROPS.shell, PROPS.buoy, PROPS.star]
    : theme.id === "night"
      ? [PROPS.star, PROPS.bush, PROPS.mushroom, PROPS.fence]
      : [PROPS.flower, PROPS.tulip, PROPS.bush, PROPS.mushroom, PROPS.rock, PROPS.fence];
  // Brick / grass rows along the ground add a lot of edges and stay connected.
  for (let x = 1; x < w - 1; x++) {
    for (let k = 0; k < 3; k++) {
      const y = h - 2 - k;
      if (anyBox(x, y, boxes)) continue;
      if ((x + k) % 3 === 0) setp(g, x, y, theme.soil);
      else if ((x + k) % 3 === 1 && k === 0) setp(g, x, y, theme.ground);
    }
  }
  let i = 0;
  while (score() < minDetail && i < 80) {
    const rows = props[i % props.length];
    const x = 2 + ((i * 11) % Math.max(1, w - rows[0].length - 4));
    const y = (i % 3 === 0)
      ? 3 + ((i * 5) % Math.max(1, Math.min(6, horizon - rows.length - 4)))
      : horizon - (rows.length - 1);
    const overlaps = [...Array(rows.length).keys()].some((rr) =>
      [...Array(rows[0].length).keys()].some((cc) => anyBox(x + cc, y + rr, boxes))
    );
    if (!overlaps && y >= 2 && y + rows.length < h - 1) stamp(g, x, y, rows, null);
    // A wide, connected cloud or hill if we still need edges. Prefer a cloud
    // colour that will not smear into a large existing subject-coloured field.
    if (score() < minDetail && i % 2 === 1) {
      const cx = 4 + ((i * 7) % (w - 8));
      const cy = 4 + (i % 3);
      const cloudCol = theme.cloud;
      if (!anyBox(cx, cy, boxes) && !anyBox(cx + 2, cy, boxes)) {
        fillDisk(g, cx, cy, 1.8, cloudCol);
        fillDisk(g, cx + 2, cy, 2.0, cloudCol);
      }
    }
    i++;
  }
}

function letterCounts(g) {
  const counts = {};
  for (const row of g) for (const ch of row) if (ch && ch !== ".") counts[ch] = (counts[ch] || 0) + 1;
  return counts;
}

/** Keep colour shares in a solvable band and bump scarce letters, without
 *  overwriting the subject silhouette or leaving 1-pixel speckles. */
function balanceCounts(g, theme, boxes, minN, maxN) {
  const h = g.length, w = g[0].length;
  const blocked = (x, y) => anyBox(x, y, boxes);
  const recount = () => letterCounts(g);
  for (let pass = 0; pass < 16; pass++) {
    const counts = recount();
    const big = Object.entries(counts).sort((a, b) => b[1] - a[1]).find(([, n]) => n > maxN);
    if (!big) break;
    const from = big[0];
    const scarce = LETTERS.slice().sort((a, b) => (counts[a] || 0) - (counts[b] || 0))[0];
    const candidates = [];
    if (from === theme.sky) candidates.push(theme.soil, theme.ground, theme.cloud, scarce);
    else if (from === theme.cloud || from === theme.skyHi) candidates.push(theme.sky, theme.soil, scarce);
    else if (from === theme.ground) candidates.push(theme.soil, scarce);
    else candidates.push(scarce, theme.soil, theme.ground);
    const dest = candidates.find((c) => c && c !== from && (counts[c] || 0) < maxN * 0.9) || scarce;
    // Connected 2-row band, skipping the subject boxes.
    const y0 = 2 + (pass * 5) % (h - 6);
    let painted = 0;
    for (let y = y0; y < y0 + 2 && y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        if (g[y][x] === from && !blocked(x, y)) { g[y][x] = dest; painted++; }
      }
    }
    if (painted < 8) {
      const x0 = pass % 2 === 0 ? 1 : w - 8;
      for (let y = 4; y < h - 2; y++) {
        for (let x = x0; x < x0 + 6 && x < w - 1; x++) {
          if (g[y][x] === from && !blocked(x, y)) { g[y][x] = dest; painted++; }
        }
      }
    }
  }
  // Grow scarce letters already in the picture — never introduce a new colour.
  const counts = recount();
  for (const ch of Object.keys(counts)) {
    if ((counts[ch] || 0) >= minN) continue;
    const need = minN - (counts[ch] || 0);
    let added = 0;
    for (let tries = 0; tries < 16 && added < need; tries++) {
      const x = 1 + (tries * 5 + LETTERS.indexOf(ch) * 3) % Math.max(1, w - 5);
      const y = (tries % 2 === 0)
        ? (h - 6 - (tries % 3))
        : (3 + (tries % 4) * 2);
      let free = 0;
      for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) {
        if (!blocked(x + dx, y + dy)) free++;
      }
      if (free < 6) continue;
      for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) {
        if (blocked(x + dx, y + dy)) continue;
        setp(g, x + dx, y + dy, ch);
        added++;
      }
    }
  }
}

function enrichInPalette(g, theme, horizon, minDetail, boxes) {
  const h = g.length, w = g[0].length;
  const pal = Object.keys(letterCounts(g));
  if (pal.length < 2) return;
  const pick = (...prefs) => {
    for (const c of prefs) if (c && pal.includes(c)) return c;
    return pal[pal.length - 1];
  };
  const contrast = (ch) => pal.find((c) => c !== ch) || pal[0];
  const score = () => pictureMetricsFromGrid(g).detail;
  // A second rolling hill in a contrast colour — one connected edge, no speckles.
  const hill = pick(theme.soil, theme.ground, theme.cloud, pal[0]);
  for (let x = 0; x < w; x++) {
    const rise = 2 + Math.round(1.4 * Math.sin(x / 3.2));
    for (let k = 0; k < rise; k++) {
      const y = Math.max(4, horizon - 2 - k);
      if (!anyBox(x, y, boxes)) setp(g, x, y, hill);
    }
  }
  // Short connected dashes inside large monochrome fields (sky, ground) add
  // edges without introducing a new colour or 1-pixel leftovers.
  let n = 0;
  for (let y = 2; y < h - 2 && score() < minDetail; y++) {
    for (let x = 2; x < w - 3 && score() < minDetail; x++) {
      if (anyBox(x, y, boxes) || anyBox(x + 1, y, boxes)) continue;
      const ch = g[y][x];
      if (!ch) continue;
      if (g[y][x + 1] !== ch || g[y][x - 1] !== ch) continue;
      if (g[y - 1][x] !== ch || g[y + 1][x] !== ch) continue;
      if ((x + y * 3 + n) % 6 !== 0) continue;
      const acc = contrast(ch);
      setp(g, x, y, acc);
      setp(g, x + 1, y, acc);
      n++;
    }
  }
}

export function generateEndless(index, _packRng, target) {

  const t = target || { w: 28, h: 32, colors: 5, minPixels: 896, minDetail: 180 + (index - 29) * 4 };
  const w = t.w || 28;
  const h = t.h || 32;
  const colorBudget = Math.max(4, Math.min(6, t.colors || 5));
  // Picture depends only on the level index so retries and saves stay stable,
  // even when the packer retries with a different seed.
  const picSeed = ((index + 1) * 92821 + 17) >>> 0;
  let a = picSeed || 1;
  const rng = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };

  const richness = Math.max(0, Math.floor((index - 29) / 5));
  const subject0 = pickSubject(index);
  const second0 = pickSecond(index, subject0);
  const rawTheme = pickTheme(subject0, index);
  const pal = buildPalette(subject0.rows, second0 && second0.rows, rawTheme, colorBudget);
  const theme = bindTheme(rawTheme, pal);
  const g = blank(w, h, ".");
  const { horizon } = paintBackground(g, theme, rng, richness);

  const subject = { ...subject0, ...preparedSprite(subject0, null, w, Math.max(12, horizon + 2) ) };
  subject.rows = remapRows(subject.rows, pal);
  const x = Math.max(1, Math.min(w - subject.w - 1, Math.floor((w - subject.w) / 2)));
  const y = Math.max(2, horizon - subject.h + 2);

  // Props go down first so the main subject stays on top and readable.
  addRichness(g, theme, horizon, richness, rng);

  let secondBox = null;
  if (second0) {
    const second = { ...second0, ...preparedSprite(second0, null, Math.min(14, Math.floor((w - 6) / 2)), horizon - 2) };
    second.rows = remapRows(second.rows, pal);
    const sx = x + subject.w / 2 < w / 2
      ? Math.min(w - second.w - 2, w - second.w - 2)
      : Math.max(2, 2);
    const sy = Math.max(2, horizon - second.h + 2);
    if (sx + second.w <= x - 1 || sx >= x + subject.w + 1) {
      placeSprite(g, second, null, sx, sy);
      secondBox = { x: sx, y: sy, w: second.w, h: second.h };
    }
  }
  placeSprite(g, subject, null, x, y);
  const boxes = [{ x, y, w: subject.w, h: subject.h }];
  if (secondBox) boxes.push(secondBox);

  // Fill any leftover holes so the pixel count never shrinks.
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      if (!g[r][c] || g[r][c] === ".") {
        g[r][c] = r >= horizon ? theme.ground : theme.sky;
      }
    }
  }

  // Raise the detail score with grass, ripples and sky ticks that do not
  // overwrite the already-stamped subject silhouette.
  raiseDetail(g, theme, horizon, t.minDetail || 0, boxes);
  // Only plant up to the colour budget, then rebalance shares.
  plantMissing(g, colorBudget, rng, boxes);
  balanceCounts(g, theme, boxes, 16, 200);
  clampColors(g, colorBudget, boxes);

  // If decorations or the clamp left us short of the detail floor, enrich
  // using only colours already in the picture so the cap is preserved.
  let guard = 0;
  while (pictureMetricsFromGrid(g).detail < (t.minDetail || 0) && guard++ < 8) {
    enrichInPalette(g, theme, horizon, t.minDetail || 0, boxes);
    clampColors(g, colorBudget, boxes);
  }

  const name = second0 && secondBox ? (subject0.name + " & " + second0.name) : subject0.name;
  return { name, rows: g.map((row) => row.join("")) };
}

export { SPRITES };
