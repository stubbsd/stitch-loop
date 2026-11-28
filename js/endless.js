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
const LETTERS = ["R","C","M","P","G","V","S","U","K","W","A","N","T","O","E","H","F","Y"];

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
  SPRITES.push({ name, kind, themeHint, rows });
}

add("Watermelon", "food", "icon", [
  "......FFFFFF......",
  "....FFFEEEFFF.....",
  "...FFEEEEEEEFF....",
  "..FFEEEEEEEEEEF...",
  ".FFEEEEKEEEEEEEF..",
  ".FEEEEEEEEKEEEEF..",
  "FFEEEEKEEEEEEEEFF.",
  "FEEEWEEEEEEKEEEEF.",
  "FFEEEEEEKEEEEEEEF.",
  ".FEEEKEEEEEEEEEF..",
  ".FFEEEEEEKEEEEF...",
  "..FFFEEEEEEEFF....",
  "....FFFFFFFF......",
]);

add("Strawberry", "food", "icon", [
  "......FFF.........",
  ".....FFFFF........",
  "....FFYFYFF.......",
  "...FRRRRRRRF......",
  "..FRYRYRYRYRF.....",
  "..FRRYRYRYRRF.....",
  ".FRYRYRYRYRYRF....",
  ".FRRYRYRYRYRRF....",
  ".FRYRYRYRYRYRF....",
  "..FRRYRYRYRRF.....",
  "..FRYRYRYRYRF.....",
  "...FRRRRRRRF......",
  "....FRRRRRF.......",
  ".....FRRRF........",
  "......FFF.........",
]);

add("Pineapple", "food", "icon", [
  "......FMF.........",
  ".....FMMMF........",
  "....FMFMFMF.......",
  ".....FMMMF........",
  "....YYYYYYYY......",
  "...YYUYUYUYYY.....",
  "...YUYYYYYUYY.....",
  "...YYYYUYYYYY.....",
  "...YYUYYYYUYY.....",
  "...YYYYUYYYYY.....",
  "...YYUYYYYUYY.....",
  "....YYYYYYYY......",
  ".....YYYYYY.......",
]);

add("Banana", "food", "icon", [
  "..........YYYYY...",
  "........YYYWYYY...",
  ".......YYYUUYYY...",
  "......YYYYYYYY....",
  ".....YYYYYYYY.....",
  "....YYYYYYY.......",
  "...YYYYYYY........",
  "..YYYYYYY.........",
  ".YYYYYYY..........",
  ".YYYUYYY..........",
  ".YYYYYY...........",
  "..YYYYY...........",
  "...YYY............",
]);

add("Burger", "food", "icon", [
  "....PPPPPPPP......",
  "...PPWWWWWWPP.....",
  "..PPWWWWWWWWPP....",
  "..UUUUUUUUUUUU....",
  "..FRRMMMMMMRRF....",
  "..FRRRRRRRRRRF....",
  "..YYYYYYYYYYYY....",
  "..PPWWWWWWWWPP....",
  "...PPWWWWWWPP.....",
  "....PPPPPPPP......",
]);

add("Donut", "food", "icon", [
  "....HHHHHHHH......",
  "...HHCCHHCCHH.....",
  "..HHCCWWWWCCHH....",
  ".HHCCW....WCCCH...",
  ".HHCW......WCCH...",
  ".HHCW......WCCH...",
  ".HHCCW....WCCCH...",
  "..HHCCWWWWCCHH....",
  "...HHCCHHCCHH.....",
  "....HHHHHHHH......",
]);

add("Orange", "food", "icon", [
  "......FFF.........",
  "....OOOOOOOO......",
  "...OOWOOOOOOO.....",
  "..OOWOOOOOOOOO....",
  "..OWOOOOUOOOOO....",
  ".OOWOOOOUOOOOOO...",
  ".OOOOOOOUOOOOOO...",
  ".OOOOOOOUOOOOO....",
  "..OOOOOOUUOOO.....",
  "...OOOOOOOOO......",
  "....OOOOOOO.......",
]);

add("Grapes", "food", "icon", [
  ".......FF.........",
  "......FFF.........",
  ".....FF...........",
  "....VVVVV.........",
  "...VVWVVVVV.......",
  "..VVVVVVHVVV......",
  "..VWVVVVVVVV......",
  ".VVVVVHVVWVVV.....",
  ".VVWVVVVVVVVV.....",
  "..VVVVVVHVVV......",
  "...VVWVVVVV.......",
  "....VVVVVV........",
]);

add("Cake", "food", "icon", [
  ".....WWWWW........",
  "....WWYWYWW.......",
  "...WWHHHHHWW......",
  "...WHHHHHHHW......",
  "..PPPPPPPPPPP.....",
  "..PWWWWWWWWWP.....",
  "..PPPPPPPPPPP.....",
  "..PWWWWWWWWWP.....",
  "..PPPPPPPPPPP.....",
  "...UUUUUUUUU......",
]);

add("Pizza", "food", "icon", [
  "......YYYYY.......",
  "....YYYRRRYYY.....",
  "...YYRRFRRRYYY....",
  "..YYRFRRRRFRYY....",
  ".YYRRRRFRRRRRYY...",
  ".YRRFRRRRRFRRRY...",
  "YYRRRRRFRRRRRYY...",
  "YRRFRRRRRRFRRYY...",
  "YYRRRRFRRRRRYY....",
  ".YYYYYYYYYYY......",
]);

add("Ice Cream", "food", "icon", [
  ".....WWWWW........",
  "....WWHHHHWW......",
  "...WWHHHHHHWW.....",
  "...WHHHHHHHHW.....",
  "..WWHHHHHHHWW.....",
  "..HHMMMMMMMH......",
  "...HMMMMMMH.......",
  "....PPPPPP........",
  "....PWWWWP........",
  ".....PPPP.........",
  ".....PWWP.........",
  "......PP..........",
  "......PP..........",
]);

add("Pear", "food", "icon", [
  "......UU..........",
  "......FU..........",
  ".....MMMM.........",
  "....MMWMMM........",
  "...MMWMMMMM.......",
  "...MMMMMMMM.......",
  "..MMWMMMMMMM......",
  "..MMMMMMMMMM......",
  "..MMMMFMMMMM......",
  "...MMMMMMMM.......",
  "....MMMMMM........",
  ".....MMMM.........",
]);

add("Cheese", "food", "icon", [
  ".....YYYYYYY......",
  "....YYYYYYYYY.....",
  "...YYWWYYYYYYY....",
  "...YYYYYY..YYY....",
  "..YYYY..YYYYYYY...",
  "..YYYYYYYYYY..Y...",
  ".YYYYYYY..YYYYY...",
  ".YYY..YYYYYYYYY...",
  ".YYYYYYYYYYGYYY...",
  "..YYYYYYYYYYYY....",
  "...GGGGGGGGG......",
]);

add("Fire Engine", "vehicle", "icon", [
  "....YYYYYYY.......",
  "....Y.....Y.......",
  "....YYYYYYY.......",
  "...EEEEEEEEEE.....",
  "..EWWEEEEEWWEE....",
  "..EWKEEEEWKEEE....",
  "..EEEEEEEEEEEE....",
  ".EEEEYYYYYYEEEE...",
  "EEEEEEEEEEEEEEEE..",
  "EEEWWEEWWEEWWEEE..",
  "EEEEEEEEEEEEEEEE..",
  ".EEAAAAAAAAAAEE...",
  "..AA........AA....",
  "..AA........AA....",
]);

add("Train", "vehicle", "icon", [
  "......KK..........",
  "......KK..........",
  "....NNNNNN........",
  "...NNWWWNNN.......",
  "...NWWKWNNN.......",
  ".NNNNNNNNNNNNNN...",
  "NNNNNYYYYNNNNNNN..",
  "NWWWNNWWWNWWWNNN..",
  "NNNNNNNNNNNNNNNN..",
  ".NNKKKKNNKKKKNN...",
  "..KK..KKKK..KK....",
]);

add("Bus", "vehicle", "icon", [
  "..YYYYYYYYYYYYY...",
  ".YYYWWYWWYWWYYY...",
  ".YYYWKYWKYWKYYY...",
  ".YYYYYYYYYYYYYY...",
  "YYYYYYYYYYYYYYYY..",
  "YWWYYWWYYWWYYWWY..",
  "YYYYYYYYYYYYYYYY..",
  ".YYKKKKYYKKKKYY...",
  "..KK..KKKK..KK....",
]);

add("Car", "vehicle", "icon", [
  ".....EEEEEE.......",
  "....EWWWWEEE......",
  "...EWWKWEEEEE.....",
  "..EEEEEEEEEEEE....",
  ".EEEEEEEEEEEEEE...",
  "EEEEWWEEEEEWWEEE..",
  "EEEEEEEEEEEEEEEE..",
  ".EEKKKKKEKKKKKE...",
  "..KK...KKK...KK...",
]);

add("Plane", "vehicle", "icon", [
  "........WW........",
  ".......WWW........",
  "........W.........",
  "WWWWWWWWWWWWWWWW..",
  ".WWWWWWWWWWWWW....",
  "....SSSWWSSS......",
  "......SWWS........",
  "......SWWS........",
  ".....SSWWSS.......",
  "....SS..WW.SS.....",
  "..........WW......",
]);

add("Helicopter", "vehicle", "icon", [
  "WWWWWWWWWWWWWW....",
  "......WW..........",
  "......WW..........",
  "....OOOOOOO.......",
  "...OOWWWWOOO......",
  "...OWWKWWOOO......",
  "...OOOOOOOOO.WW...",
  "....OOOOOOO..WW...",
  ".....AAAAA........",
  "....AA...AA.......",
]);

add("Submarine", "vehicle", "icon", [
  ".........TT.......",
  "........TTTT......",
  "........TWW.......",
  "....TTTTTTTTTT....",
  "...TTWWTTWWTTTT...",
  "..TTWWKTWKWTTTTT..",
  "..TTTTTTTTTTTTTT..",
  "...TTTTTTTTTTTT...",
  "....AAA....AAA....",
  ".....A......A.....",
]);

add("Tractor", "vehicle", "icon", [
  "......GGGG........",
  ".....GWWGG........",
  ".....GWKGGGGG.....",
  "....GGGGGGGGG.....",
  "...GGGGGGGGGGG....",
  "..GGYYYYYYGGGG....",
  ".GGGGGGGGGGKKKK...",
  "KKKKKKGGGGKKKKK...",
  "K....KGGGGK...K...",
  "KKKKKK....KKKKK...",
]);

add("Bicycle", "vehicle", "icon", [
  ".........RR.......",
  "........RRR.......",
  ".......R..........",
  "......RRRRRR......",
  ".....R....R.......",
  "....RR...RR.......",
  "...R.R..R.R.......",
  "AAA.....AAA.......",
  "A.A.....A.A.......",
  "A.A.....A.A.......",
  "AAA.....AAA.......",
]);

add("Rocket", "vehicle", "icon", [
  ".......WW.........",
  "......WWWW........",
  ".....WWWWWW.......",
  ".....WWRRWW.......",
  "....WWWRRWWW......",
  "....WWWWWWWW......",
  "....WWAAAAWW......",
  "....WAAAAAAW......",
  "...EEWWWWWWEE.....",
  "...EE......EE.....",
  "....OO....OO......",
  "....OO....OO......",
  ".....Y....Y.......",
]);

add("Sailboat", "vehicle", "icon", [
  ".......WW.........",
  "......WWW.........",
  ".....WWWWW........",
  "....WWWCWWW.......",
  "...WWWCCCWWW......",
  "..WWWCCCCCWWW.....",
  ".WWWWCCCCCWWWW....",
  "......KKK.........",
  "...UUUUUUUUUUU....",
  "..UUUUUUUUUUUUU...",
  "...SSSSSSSSSSS....",
]);

add("Balloon", "vehicle", "icon", [
  ".....EEEEEE.......",
  "....EEWWEEEE......",
  "...EEWWEEEEEE.....",
  "...EEEEEEEEEE.....",
  "...EEEEEEEEEE.....",
  "....EEEEEEEE......",
  ".....EEEEEE.......",
  "......EKK.........",
  ".......KK.........",
  ".......KK.........",
  "......PPPP........",
  "......PWWP........",
  ".......PP.........",
]);

add("Pig", "animal", "icon", [
  "....HH....HH......",
  "...HHHHHHHHHH.....",
  "..HHWWHHHHWWHH....",
  "..HHKWHHHHKWHH....",
  ".HHHHHHHHHHHHH....",
  ".HHHHHPPPPHHHH....",
  ".HHHHHHHHHHHHH....",
  "..HHHHHHHHHHH.....",
  "..HH.HHHHHH.HH....",
  "...H........H.....",
]);

add("Frog", "animal", "icon", [
  "..WWFFF..FFFWW....",
  ".WWFKFF..FFKFWW...",
  "..FFFFFFFMF.......",
  ".FFFMFFFFFFMF.....",
  ".FFFFFFFFFFFFF....",
  ".FFMMMMMMMMMFF....",
  "..FFFFFFFFFFF.....",
  "..FFF.....FFF.....",
  ".FFMF.....FMFF....",
  ".FFF.......FFF....",
]);

add("Dog", "animal", "icon", [
  "UU...UU...........",
  "UUU.UUU...........",
  ".UUWUWU...........",
  ".UUKUKUUUUUU......",
  ".UUUUUUUUUUUU.....",
  ".UUUUUUUUUUPU.....",
  ".UUUUUUUUUUU......",
  "..UU......UU......",
  "..UU......UU......",
  "..UU......UU......",
]);

add("Bear", "animal", "icon", [
  "..UU....UU........",
  ".UUUU..UUUU.......",
  ".UWWUUUUWWUU......",
  ".UWKUUUUWKUU......",
  ".UUUUUUUUUUU......",
  ".UUUUPPPUUUU......",
  ".UUUUUUUUUUU......",
  "..UUUUUUUUU.......",
  "..UU.UUUU.UU......",
  "...U......U.......",
]);

add("Sheep", "animal", "icon", [
  "....WWWWWWW.......",
  "...WWWWWWWWW......",
  "..WWWOWWWWWWW.....",
  "..WWOKOWWWWWW.....",
  ".WWWWWWWWWWWWW....",
  ".WWWWWWWWWWWWW....",
  "..WWWWWWWWWWW.....",
  "..KK.WWWWW.KK.....",
  "..KK.......KK.....",
]);

add("Cat", "animal", "icon", [
  "AA....AA..........",
  "AAA..AAA..........",
  "AWWAAWWA..........",
  "AWKAAWKA.AA.......",
  "AAAAAAAAAAA.......",
  "AAAAAPAAAAA.......",
  "AAAAAAAAAAA.......",
  ".AAA...AAAAA......",
  ".AA.....A..A......",
  ".AA.....A.........",
]);

add("Fox", "animal", "icon", [
  "OO....OO..........",
  "OOOOOOOO..........",
  "OWWOOWWO..........",
  "OWKOOWKO.OO.......",
  "OOOOOOOOOOO.......",
  "OOOOWWWOOOO.......",
  "OOOOOOOOOOO.......",
  ".OOO...OOOOO......",
  ".OO.....O..O......",
  ".OO.....O.........",
]);

add("Rabbit", "animal", "icon", [
  ".WW.WW............",
  ".WW.WW............",
  ".WHWHW............",
  ".WWWWW.WW.........",
  ".WKWKWWWWW........",
  ".WWWWWWWWW........",
  ".WWWHHWWWW........",
  ".WWWWWWWWW........",
  "..WW...WWW........",
  "..WW...WW.........",
  "..WW..............",
]);

add("Elephant", "animal", "icon", [
  "......AAAA........",
  ".....AWWWAAA......",
  "....AWKWAAAAA.....",
  "....AAAAAAAAAA....",
  "...AAAAAAAAAAAA...",
  "...AAAAAAAA.AAA...",
  "....AAAAAAA..AA...",
  "...AA.AAA.AA.AA...",
  "...AA.AAA.AA.AA...",
  "...AA.....AA......",
]);

add("Mouse", "animal", "icon", [
  "A.................",
  "AA...AA...........",
  "AAA.AAAA..........",
  "AWWAWWAAA.AA......",
  "AWKAWKAAAAA.......",
  "AAAAAAAAAAAA......",
  "AAAAAHAAAAAA......",
  ".AAAAAAAAAA.......",
  "..AA....AA........",
]);

add("Lighthouse", "landmark", "icon", [
  "......YYY.........",
  ".....YYYYY........",
  "....YYYWYYY.......",
  ".....WWWWW........",
  ".....WEWEW........",
  ".....WWWWW........",
  ".....WEEEW........",
  ".....WWWWW........",
  ".....WEEEW........",
  ".....WWWWW........",
  ".....WEEEW........",
  "....WWWWWWW.......",
  "...AAAAAAAAA......",
  "...AAAAAAAAA......",
]);

add("Windmill", "landmark", "icon", [
  "WW........WW......",
  ".WW......WW.......",
  "..WW....WW........",
  "...WW..WW.........",
  "....WWWW..........",
  "...WWWWWW.........",
  "..WW.UU.WW........",
  ".WW.UWWU.WW.......",
  "WW..UWWU..WW......",
  "....UWWU..........",
  "....UUUU..........",
  "....UWWU..........",
  "....UUUUU.........",
  "...FFFFFF.........",
]);

add("Tower", "landmark", "icon", [
  "....AAAAAAA.......",
  "....AWWAWWA.......",
  "....AAAAAAA.......",
  ".....AAAAA........",
  ".....AWWAA........",
  ".....AAAAA........",
  ".....AWWAA........",
  ".....AAAAA........",
  "....AAAAAAA.......",
  "....AWWAWWA.......",
  "....AAAAAAA.......",
  "...AAAAAAAAA......",
  "...FFFFFFFFF......",
]);

add("Pyramid", "landmark", "icon", [
  ".......YY.........",
  "......YYYY........",
  ".....YYYWWW.......",
  "....YYYYYWYY......",
  "...YYYYYYYYYY.....",
  "..YYYYYWYYYYYY....",
  ".YYYYYYYYYYYYYY...",
  "YYYYYWYYYYYYYYYY..",
  "YYYYYYYYYYYYYYYY..",
  "GGGGGGGGGGGGGGGG..",
]);

add("Castle", "landmark", "icon", [
  "AA..AA..AA..AA....",
  "AA..AA..AA..AA....",
  "AAAAAAAAAAAAAA....",
  "AAWWAAWWAAWWAA....",
  "AAAAAAAAAAAAAA....",
  "AAWWAAAAAAAAAA....",
  "AAAAAAAAAAAAAA....",
  "AAAAAAWWWWAAAA....",
  "AAAAAAWUUWAAAA....",
  "AAAAAAWUUWAAAA....",
  "AAAAAAAAAAAAAAAA..",
  "FFFFFFFFFFFFFFFF..",
]);

add("Bridge", "landmark", "icon", [
  "AA............AA..",
  "AAA..........AAA..",
  "AWA..........AWA..",
  "AAA..AAAAAA..AAA..",
  "AAA.AA....AA.AAA..",
  "AAAAA......AAAAA..",
  "AAA..........AAA..",
  "AAAAAAAAAAAAAAAA..",
  "AAUUUUUUUUUUUUAA..",
  "SSSSSSSSSSSSSSSS..",
  "SSSSSSSSSSSSSSSS..",
]);

add("Guitar", "music", "icon", [
  "...........UU.....",
  "..........UUU.....",
  ".........UU.......",
  "........UU........",
  ".......UU.........",
  "......UU..........",
  "....OOOOOO........",
  "...OOWWWWOO.......",
  "...OWWKKWWO.......",
  "...OOWWWWOO.......",
  "....OOOOOO........",
  "...OOOOOOOO.......",
  "..OOOOOOOOOO......",
  "..OOOOOOOOOO......",
]);

add("Piano", "music", "icon", [
  "KKKKKKKKKKKKKK....",
  "KWWWWWWWWWWWWK....",
  "KWKWKWKWKWKWWK....",
  "KWWWWWWWWWWWWK....",
  "KWKWKWKWKWKWWK....",
  "KWWWWWWWWWWWWK....",
  "KKKKKKKKKKKKKK....",
  "KKKKKKKKKKKKKK....",
  ".KAAAAAAAAAAK.....",
  ".KKKKKKKKKKKK.....",
  "..KK......KK......",
  "..KK......KK......",
]);

add("Drum", "music", "icon", [
  "....WWWWWWWW......",
  "...WWOOOOOOWW.....",
  "..WWOOOOOOOOWW....",
  "..WOOOOOOOOOOW....",
  "..WWWWWWWWWWWW....",
  "..OOOOOOOOOOOO....",
  "..OWWWWWWWWWWO....",
  "..OOOOOOOOOOOO....",
  "..OWWWWWWWWWWO....",
  "..OOOOOOOOOOOO....",
  "...UUUUUUUUUU.....",
]);

add("Trumpet", "music", "icon", [
  "YY............YY..",
  "YY...........YYY..",
  "YYYYYYYYYYYYYYY...",
  "YYYWWYYYYYYYYY....",
  "YYYYYYYYYYYYYYY...",
  "YYY..YYY.....YY...",
  "YY....YY..........",
  "......YY..........",
  "......YY..........",
]);

add("Turtle", "sea", "icon", [
  "......FFFF........",
  ".......FF.........",
  "....FFFFFFF.......",
  "...FFUYUYUFFF.....",
  "..FFUYUYUYUFFF....",
  ".FFFYUYUYUYUFF....",
  ".FFUYUYUYUYUFF....",
  "..FFFFFFFFFFF.....",
  ".FFMF.....FMFF....",
  ".FFF.......FFF....",
]);

add("Crab", "sea", "icon", [
  "EE...EE...EE......",
  ".EE.EEEE.EE.......",
  "..EEEEEEEE........",
  ".EEWWEEWWEE.......",
  ".EEWKEEKWEE.......",
  ".EEEEEEEEEE.......",
  "EEEEEEEEEEEE......",
  "EE..EEEE..EE......",
  "EE...EE...EE......",
  "E.....E....E......",
]);

add("Whale", "sea", "icon", [
  "...............NN.",
  "..............NNN.",
  "....NNNNNNNNNNNN..",
  "...NNWWWNNNNNNN...",
  "..NNWKWNNNNNNNN...",
  ".NNNNNNNNNNNNNNN..",
  ".NNNNNNWWWWNNNNN..",
  "..NNNNNNNNNNNNN...",
  "...NNNNN...NN.....",
  "....NNNN..........",
]);

add("Octopus", "sea", "icon", [
  ".....VVVVVV.......",
  "....VVWWVVVV......",
  "...VVWKWVVVVV.....",
  "...VVVVVVVVVV.....",
  "....VVVVVVVV......",
  "...V..V..V..V.....",
  "..VV..VV.VV..V....",
  ".VV...V...V..VV...",
  "VV....V...V...V...",
  "V.....VV..V.......",
]);

add("Seahorse", "sea", "icon", [
  "....OO............",
  "...OOOO...........",
  "...OWKO...........",
  "....OOO..OO.......",
  ".....OOOOO........",
  "....OOOO..........",
  "...OOOO...........",
  "...OOOO...........",
  "....OOOO..........",
  ".....OOOO.........",
  "....OO..OO........",
  "...OO.............",
]);

add("Fish", "sea", "icon", [
  "...........SS.....",
  "..........SSS.....",
  "....SSSSSSSS......",
  "...SSWWSSSSS.SS...",
  "..SSWKWSSSSSSS....",
  "..SSSSSSSSSSSS....",
  "...SSYYSSSSS.SS...",
  "....SSSSSSSS......",
  "..........SSS.....",
]);

add("Dolphin", "sea", "icon", [
  ".........TT.......",
  "........TTT.......",
  "....TTTTTTTT......",
  "...TTWWWTTTTT.....",
  "..TTWKWTTTTTTT....",
  ".TTTTTTTTTTTTTT...",
  ".TTTTTTWWTTTTTT...",
  "..TTTTTTTTTTTT....",
  "...TTTT...TT......",
  "..........TT......",
]);

add("Starfish", "sea", "icon", [
  ".......PP.........",
  "......PPP.........",
  "......PPP.........",
  "PPPPPPPPPPPPPP....",
  ".PPPPPPPPPPPP.....",
  "..PPPPWWPPPP......",
  "...PPPWWPPP.......",
  "...PPPPPPPP.......",
  "..PPP....PPP......",
  ".PPP......PPP.....",
  "PP..........PP....",
]);

add("Jellyfish", "sea", "icon", [
  ".....HHHHHH.......",
  "....HHWWHHHH......",
  "...HHHWWHHHHH.....",
  "...HHHHHHHHHH.....",
  "....HHHHHHHH......",
  "....H.H.H.H.H.....",
  "....H.H.H.H.H.....",
  "...H..H.H.H..H....",
  "...H..H..H...H....",
  "..H...H..H...H....",
  "..H......H........",
]);

add("Cactus", "plant", "icon", [
  "....FF....FF......",
  "...FMMF..FMMF.....",
  "...FMMF..FMMF.....",
  "...FMMFFFFMMF.....",
  "....FFFFFFFF......",
  "....FFMMFFFF......",
  "....FMMMMMFF......",
  "....FFMMFFFF......",
  "....FFFFFFFF......",
  ".....FFFFFF.......",
  "......FUUU........",
  ".....FUUUUU.......",
  ".....UUUUUU.......",
]);

add("Sunflower", "plant", "icon", [
  "....YYYYYYYY......",
  "...YYYYYYYYYY.....",
  "..YYYUUUUUUYYY....",
  ".YYYUUWWWWUUYYY...",
  ".YYUUWWWWWWUUYY...",
  ".YYUUWWWWWWUUYY...",
  ".YYYUUWWWWUUYYY...",
  "..YYYUUUUUUYYY....",
  "...YYYYYYYYYY.....",
  "....YYYYYYYY......",
  ".......FF.........",
  ".......FF.........",
  "......FFFF........",
]);

add("Palm", "plant", "icon", [
  "...FF..FF..FF.....",
  "..FFFFFFFFFFFF....",
  ".FFFFFFFFFFFFFF...",
  "...FFF.FF.FFF.....",
  "......UUU.........",
  "......UUU.........",
  "......UUU.........",
  "......UUU.........",
  "......UUU.........",
  ".....GGGGG........",
  "....GGGGGGG.......",
]);

add("Potted Plant", "plant", "icon", [
  "....F..F..F.......",
  "...FFFFFFFF.......",
  "...FFMFFMFF.......",
  "....FFFFFF........",
  ".....FFFF.........",
  ".....FUUU.........",
  "....FUUUUU........",
  "....UUUUUU........",
  "....UWWWWU........",
  "....UUUUUU........",
  ".....UUUU.........",
]);

add("Rose", "plant", "icon", [
  ".....EEEE.........",
  "....EEWEEE........",
  "...EEEWEEEE.......",
  "...EEEEEEEE.......",
  "....EEEEEE........",
  ".....EEEE.........",
  "......FF..........",
  ".....FFFF.........",
  "....FF.FF.........",
  "....F...F.........",
  "....F...FF........",
]);

add("Tree", "plant", "icon", [
  ".....FFFFFF.......",
  "....FFFFFFFF......",
  "...FFFFMFFFFF.....",
  "...FFFMFFFFFF.....",
  "..FFFFFFFFFFFF....",
  "..FFFFFFMFFFFF....",
  "...FFFFFFFFFF.....",
  "....FFFFFFFF......",
  "......UUUU........",
  "......UUUU........",
  "......UUUU........",
  ".....GGGGGG.......",
]);

add("Daisy", "plant", "icon", [
  "......WW..........",
  "....WWWWWW........",
  "...WWYYYYWW.......",
  "..WWYYWWYYWW......",
  "..WWYWWWWWYWW.....",
  "...WWYYYYWW.......",
  "....WWWWWW........",
  "......WW..........",
  "......FF..........",
  "......FF..........",
  ".....FFFF.........",
]);

add("Pine", "plant", "icon", [
  ".......FF.........",
  "......FFFF........",
  ".....FFFFFF.......",
  "....FFFFMFFF......",
  "...FFFFFFFFFF.....",
  "..FFFFFMFFFFFF....",
  ".FFFFFFFFFFFFFF...",
  "FFFFFFFFFFFFFFFF..",
  "......UUUU........",
  "......UUUU........",
  ".....GGGGGG.......",
]);

add("Football", "sport", "icon", [
  ".....WWWWWW.......",
  "....WWWWWWWW......",
  "...WWWKKKKWWW.....",
  "..WWWKKWWKKWWW....",
  "..WWKKWWWWKKWW....",
  ".WWWKKWWWWKKWWW...",
  ".WWWWKKWWKKWWWW...",
  "..WWWWKKKKWWWW....",
  "...WWWWWWWWWW.....",
  "....WWWWWWWW......",
  ".....WWWWWW.......",
]);

add("Tennis", "sport", "icon", [
  ".....FFFFF........",
  "....FFWWWFF.......",
  "...FFWWWWWFF......",
  "...FWWWWWWWF......",
  "...FFWWWWWFF......",
  "....FFWWWFF.......",
  ".....FF.FF........",
  "......F.F.........",
  "......UUU.........",
  "......UUU.........",
  ".....UUUUU........",
  "............YYY...",
  "...........YYYY...",
  "............YYY...",
]);

add("Basketball", "sport", "icon", [
  ".....OOOOOO.......",
  "....OOOOOOOO......",
  "...OOKKKKKKOO.....",
  "..OOKOOOOOOKOO....",
  "..OKOOOOOOOOKO....",
  ".OOKOOOOOOOOOKO...",
  ".OOOKOOOOOOKOOO...",
  "..OOOKKKKKKOOO....",
  "...OOOOOOOOOO.....",
  "....OOOOOOOO......",
  ".....OOOOOO.......",
]);

add("Skateboard", "sport", "icon", [
  "..................",
  "..HHHHHHHHHHHH....",
  ".HHWWWWWWWWWWHH...",
  ".HHHHHHHHHHHHHH...",
  "..HH........HH....",
  "...KK......KK.....",
  "..KWWK....KWWK....",
  "...KK......KK.....",
]);

add("Chick", "bird", "icon", [
  ".....YYYYY........",
  "....YYYYYYY.......",
  "...YYYWYYYYY......",
  "...YYYKYYYYY......",
  "...YYYYYYOO.......",
  "....YYYYYYY.......",
  "...YYYYYYYYY......",
  "...YYYYYYYYY......",
  "....YY...YY.......",
  "....YY...YY.......",
]);

add("Parrot", "bird", "icon", [
  "......EEEE........",
  ".....EEWEEE.......",
  "....EEWKEEEE......",
  "....EEEEYEE.......",
  "...EEEEEEEE.......",
  "..FFEEEEEEEE......",
  "..FFFEEEEEEE......",
  "...FF.EEEEE.......",
  "......EE.EE.......",
  "......EE.EE.......",
  "......EE..........",
]);

add("Owl", "bird", "icon", [
  "...UU....UU.......",
  "..UUUUUUUUUU......",
  ".UUWWUUUUWWUU.....",
  ".UWYKWUUWYKWU.....",
  ".UUWWUUUUWWUU.....",
  ".UUUUUPPUUUUU.....",
  ".UUUUUUUUUUUU.....",
  "..UUUUUUUUUU......",
  "...UUUUUUUU.......",
  "....UU..UU........",
]);

add("Duck", "bird", "icon", [
  ".........YYY......",
  "........YYYY......",
  ".......YYYKYY.....",
  "......YYYYOO......",
  "....YYYYYYYY......",
  "...YYYYYYYYYY.....",
  "...YYYYYYYYYY.....",
  "....YYYYYYYY......",
  ".....YY..YY.......",
  ".....YY..YY.......",
]);

add("Swan", "bird", "icon", [
  "......WW..........",
  ".....WWWW.........",
  ".....WKWW.OO......",
  "......WWW.........",
  "......WWW.........",
  ".....WWWWW........",
  "....WWWWWWW.......",
  "...WWWWWWWWW......",
  "...WWWWWWWWW......",
  "....WWWWWWW.......",
  ".....WW.WW........",
]);

add("Flamingo", "bird", "icon", [
  ".......HH.........",
  "......HHHH........",
  "......HKHH.OO.....",
  ".......HHH........",
  "......HHHHH.......",
  ".....HHHHHHH......",
  "....HHHHHHHH......",
  "....HH...HH.......",
  "....HH...HH.......",
  "....HH............",
  "....HH............",
  "...HHH............",
]);

add("Hammer", "tool", "icon", [
  ".AAAAAAAAAAAAA....",
  ".AWWAAAAAAAAAA....",
  ".AAAAAAAAAAAAA....",
  "....AAAAAAA.......",
  "......UUU.........",
  "......UOU.........",
  "......UUU.........",
  "......UOU.........",
  "......UUU.........",
  "......UOU.........",
  "......UUU.........",
  "......UUU.........",
]);

add("Key", "tool", "icon", [
  "....YYYYYY........",
  "...YYWWYYYY.......",
  "...YYWWYYYY.......",
  "....YYYYYY........",
  "......YY..........",
  "......YY..........",
  "......YYYY........",
  "......YY..........",
  "......YYYYY.......",
  "......YY..........",
]);

add("Scissors", "tool", "icon", [
  "AA..........AA....",
  "AAA........AAA....",
  "AWA........AWA....",
  "AAA........AAA....",
  ".AA........AA.....",
  "..AA......AA......",
  "...AAAAAAAA.......",
  "......AA..........",
  ".....AAAA.........",
  "....AA..AA........",
  "...AA....AA.......",
]);

add("Wrench", "tool", "icon", [
  "...AA.............",
  "..AAAA............",
  "..A..AA...........",
  "...AAAA...........",
  "....AAA...........",
  ".....AAA..........",
  "......AAA.........",
  ".......AAA........",
  "........AAAA......",
  ".........A..A.....",
  "..........AAAA....",
  "...........AA.....",
]);

add("Paintbrush", "tool", "icon", [
  "..........YYYY....",
  ".........YYYYY....",
  "........YYYUYY....",
  ".......YYYYYY.....",
  "......UUUUU.......",
  "......UWWU........",
  ".....UUUU.........",
  ".....UWWU.........",
  "....UUUU..........",
  "....UUU...........",
  "...KKK............",
  "..KKKK............",
]);

add("Mug", "drink", "icon", [
  "WWWW........WWWW..",
  "W..W........W.....",
  "W..WWWWWWWWWW.....",
  "W..WHHHHHHHHW.....",
  "WWWWWHHHHHHHW.....",
  "W..WHHHHHHHHW.....",
  "W..WHHHHHHHHW.....",
  "W..WWWWWWWWWW.....",
  "WWWWWWWWWWWWW.....",
  "....WWWWWWWW......",
]);

add("Juice", "drink", "icon", [
  "...WWWWWW...",
  "..W......W..",
  "..WOOOOOOW..",
  "..WOOOOOOW..",
  "..WYYYYYOW..",
  "..WYYYYYOW..",
  "...WYYYYW...",
  "...WYYYYW...",
  "....WWWW....",
  ".....WW.....",
  ".....WW.....",
  "....WWWW....",
]);

add("Soda", "drink", "icon", [
  ".....EEEEEE.......",
  "....EWWWWWE.......",
  "....EWWWWWE.......",
  "....EEEEEEEE......",
  "....EWWWWWE.......",
  "....EEEEEEEE......",
  "....EWWWWWE.......",
  "....EEEEEEEE......",
  "....EWWWWWE.......",
  "....EEEEEEEE......",
  ".....EEEEEE.......",
]);

add("Wine", "drink", "icon", [
  ".....WWWWWW.......",
  ".....WVVVVW.......",
  ".....WVVVVW.......",
  "......WVVW........",
  ".......WW.........",
  ".......WW.........",
  ".......WW.........",
  "......WWWW........",
  ".....WWWWWW.......",
  "......WWWW........",
]);

add("Cocktail", "drink", "icon", [
  "....YY............",
  ".....Y...WW.......",
  "....HHHHHHHW......",
  "...HHHHHHHHW......",
  "....WHHHHWW.......",
  ".....WHHHW........",
  "......WWW.........",
  ".......W..........",
  ".......W..........",
  "......WWW.........",
  ".....WWWWW........",
]);

add("Milkshake", "drink", "icon", [
  ".....WWWWW........",
  "....WWHHHWW.......",
  "...WWHHHHHWW......",
  "...WHHHHHHHW......",
  "...WWHHHHHWW......",
  "....WWWWWWW.......",
  "....WPPPPPW.......",
  "....WPPPPPW.......",
  "....WPPPPPW.......",
  "....WWWWWWW.......",
  ".....WWWWW........",
  "......WWW.........",
]);

add("Dragon", "fantasy", "icon", [
  "..........FF......",
  "....EE...FFF......",
  "...EWE....F.......",
  "...EKE.EEEE.......",
  "....EEEEEEEE......",
  ".....EEEEEEEF.....",
  "....EEEEEEEEFF....",
  "...EE.EEEE.EE.....",
  "...EE......EE.....",
  "..EE........E.....",
]);

add("Unicorn", "fantasy", "icon", [
  "YY................",
  ".YY...WW..........",
  "..Y..WWWW.........",
  "....WWKWWW........",
  "....WWWWWWH.......",
  "...WWWWWWWW.......",
  "...WWWWWWWWWW.....",
  "...WWWWWWWWWW.....",
  "...WW.WWW.WW......",
  "...WW.WWW.WW......",
]);

add("Ghost", "fantasy", "icon", [
  ".....WWWWW........",
  "....WWWWWWW.......",
  "...WWKWWWKWW......",
  "...WWWWWWWWW......",
  "...WWWWWWWWW......",
  "...WWWWWWWWW......",
  "...WWW.WWW.W......",
  "...WW...WW..W.....",
  "...W.....W........",
]);

add("Mermaid", "fantasy", "icon", [
  "......PPPP........",
  ".....PPWWPP.......",
  ".....PWKWPP.......",
  ".....PPPPPP.......",
  "....HHHHHHHH......",
  "....HHHHHHHH......",
  ".....MMMMMM.......",
  "....MMMWMMM.......",
  "...MMM...MMM......",
  "..MMM.....MMM.....",
  ".MMM.......MM.....",
]);

add("Wizard", "fantasy", "icon", [
  ".......VV.........",
  "......VVVV........",
  ".....VVVVVV.......",
  "....VVVVVVVV......",
  ".....PPPPPP.......",
  "....PWWWWPP.......",
  "....PWKWKPP.......",
  "....PPPPPPP.......",
  "....VVVVVVV.......",
  "....VVVVVVV.......",
  "....VV...VV.......",
  "....VV...VV.......",
]);

add("Rainbow", "weather", "icon", [
  "....EEEEEEEE......",
  "...EEOOOOOOEE.....",
  "..EEOYYYYYYOEE....",
  ".EEOYYMMMMYYOEE...",
  ".EOYYMMNNMMYYOE...",
  ".EOYMMNNNNMMYOE...",
  "EEOYMMN..NMMYOEE..",
  "EOYYMM....MMYYOE..",
  "EOYMM......MMYOE..",
  "EOYM........MYOE..",
]);

add("Sun", "weather", "icon", [
  "Y.....YYY.....Y...",
  ".Y...YYYYY...Y....",
  "..Y.YYYYYYY.Y.....",
  "...YYYYYYYYY......",
  "...YYYWWYYYY......",
  ".YYYYYWWYYYYY.....",
  ".YYYYYYYYYYYY.....",
  "...YYYYYYYYY......",
  "...YYYYYYYYY......",
  "..Y.YYYYYYY.Y.....",
  ".Y...YYYYY...Y....",
  "Y.....YYY.....Y...",
]);

add("Snowflake", "weather", "icon", [
  ".......S..........",
  "...S...S...S......",
  "....S..S..S.......",
  ".....SSSSS........",
  ".......S..........",
  "SSSSSSSSSSSSS.....",
  ".......S..........",
  ".....SSSSS........",
  "....S..S..S.......",
  "...S...S...S......",
  ".......S..........",
]);

add("Lightning", "weather", "icon", [
  "......YYYY........",
  ".....YYYYY........",
  "....YYYY..........",
  "...YYYY...........",
  "...YYYYYYY........",
  "......YYYY........",
  ".....YYYY.........",
  "....YYYY..........",
  "...YYYY...........",
  "...YYY............",
  "...YY.............",
]);

add("Raincloud", "weather", "icon", [
  ".....AAAAAA.......",
  "....AAAAAAAA......",
  "...AAAAAAAAAA.....",
  "..AAAAAAAAAAAA....",
  "..AAAAAAAAAAAA....",
  "...AAAAAAAAAA.....",
  "....S..S..S.......",
  "....S..S..S.......",
  "...S..S..S........",
  "...S..S..S........",
]);

add("Bee", "insect", "icon", [
  "WW..........WW....",
  ".WW........WW.....",
  "..WWWWWWWWWW......",
  "...WYYYYYYYW......",
  "...YYKKKKKYY......",
  "...YYYYYYYYY......",
  "...YYKKKKKYY......",
  "...YYYYYYYYY......",
  "....YYYYYYY.......",
  ".....K...K........",
]);

add("Ladybird", "insect", "icon", [
  "......KK..........",
  ".....KKKK.........",
  "....EEEEEEEE......",
  "...EEWEEEEEEE.....",
  "...EWEKEKEEEE.....",
  "...EEEEKEEEEE.....",
  "...EEKEKEEEEE.....",
  "...EEEEEEEEEE.....",
  "....EEEEEEEE......",
  ".....E....E.......",
]);

add("Butterfly", "insect", "icon", [
  "VVV..........VVV..",
  "VVVV...KK...VVVV..",
  "VVHVV..KK..VVHVV..",
  "VVVVVVKKKKVVVVVV..",
  "VVHVVVVKKVVVVHVV..",
  "VVVVVV.KK.VVVVVV..",
  "VVVVV..KK..VVVVV..",
  ".VVV...KK...VVV...",
  ".......KK.........",
]);

add("Dragonfly", "insect", "icon", [
  "WWW....TT....WWW..",
  "WWWWW.TTTT.WWWWW..",
  "WWWWWTTTTTTWWWWW..",
  "WWW...TTTT...WWW..",
  ".......TT.........",
  "WWW...TTTT...WWW..",
  "WWWWWTTTTTTWWWWW..",
  "WWWWW.TTTT.WWWWW..",
  "WWW....TT....WWW..",
]);

add("Snail", "insect", "icon", [
  "..........MM......",
  ".........MMMM.....",
  "....OOOOOMMMM.....",
  "...OOWWOOOOO......",
  "...OWKWOOOOO......",
  "...OOWWOOOOO......",
  "....OOOOOOOO......",
  "....OOOOOOOO......",
  "...MM......MM.....",
  "...M........M.....",
]);

add("Hat", "clothes", "icon", [
  "......EEEE........",
  ".....EEWWEE.......",
  "....EEEEEEEE......",
  "...EEEEEEEEEE.....",
  "...EEEEEEEEEE.....",
  "..EEEEEEEEEEEE....",
  ".EEEEEEEEEEEEEE...",
  "EEEEEEEEEEEEEEEE..",
]);

add("Boot", "clothes", "icon", [
  "....UUUUU.........",
  "....UWWUU.........",
  "....UUUUU.........",
  "....UUUUU.........",
  "....UUUUU.........",
  "....UUUUU.........",
  "....UUUUUUUUU.....",
  "....UUUUUUUUU.....",
  "....UWWWWWWUU.....",
  "....UUUUUUUUU.....",
]);

add("Dress", "clothes", "icon", [
  "......VV..........",
  ".....VVVV.........",
  ".....VWWV.........",
  ".....VVVV.........",
  "....VVVVVV........",
  "...VVVVVVVV.......",
  "..VVHVVVVHVV......",
  ".VVVVVVVVVVVV.....",
  ".VVVVVVVVVVVV.....",
  "..VVVVVVVVVV......",
]);

add("Crown", "clothes", "icon", [
  "Y....Y....Y.......",
  "YY..YYY..YY.......",
  "YYYYYYYYYYY.......",
  "YYWYYYYYWYY.......",
  "YYYYYYYYYYY.......",
  "YYYYRRYYYYY.......",
  "YYYYYYYYYYY.......",
  ".YYYYYYYYY........",
]);

add("Scarf", "clothes", "icon", [
  "..............EE..",
  ".............EEE..",
  ".EEEEEEEEEEEEEE...",
  "EEWWEEEEEEEEEE....",
  "EEEEEEEEEEEE......",
  "EEEEEEEEEE........",
  "..EE...EE.........",
  "..EE....EE........",
  "..EEE....EE.......",
  "...EE.............",
]);

add("Planet", "space", "icon", [
  "......NNNN........",
  "....NNNNNNNN......",
  "...NNTTNNNNNN.....",
  "..NNTTNNNNNNNN....",
  "..NTTNNNNNNNNN....",
  ".NNTTTTNNNNNNNN...",
  ".NNNNTTNNNNNNNN...",
  "..NNNNNNNNTTTT....",
  "..NNNNNNNNNTTN....",
  "...NNNNNNNNNN.....",
  "....NNNNNNNN......",
  "......NNNN........",
]);

add("Moon", "space", "icon", [
  ".....WWWWW........",
  "....WWWWWWWW......",
  "...WWWAAWWWWW.....",
  "...WWWWWWAAWW.....",
  "..WWWWWWWWWWW.....",
  "..WWAAWWWWWWW.....",
  "..WWWWWWWAAWW.....",
  "...WWWWWWWWWW.....",
  "...WWWAAWWWW......",
  "....WWWWWWW.......",
  ".....WWWWW........",
]);

add("Satellite", "space", "icon", [
  "AA............AA..",
  "AAAA........AAAA..",
  "AWWAAAAAAAAAAWWA..",
  "AAAA....WW..AAAA..",
  "AA.....WWWW...AA..",
  "......WWWWWW......",
  ".......WWWW.......",
  "........WW........",
  "........WW........",
  "........YY........",
]);

add("UFO", "space", "icon", [
  "......MMMM........",
  ".....MWWWWM.......",
  "....MWWKWWWM......",
  "...MMMWWWWMMM.....",
  "..AAAAAAAAAAAA....",
  ".AAYWYAAYWYAAA....",
  "..AAAAAAAAAAAA....",
  "...AAAAAAAAAA.....",
  "......S..S........",
  ".....S....S.......",
]);

add("Comet", "space", "icon", [
  "WW................",
  ".WWW..............",
  "..WWWW....YYYY....",
  "...WWWWW.YYYYYY...",
  "....WWWWWYYWWYY...",
  ".....WWWWWYWYY....",
  "......WWWWYYY.....",
  ".......WWWWW......",
  "........WWW.......",
  ".........W........",
]);

add("Kite", "toy", "icon", [
  ".......EE.........",
  "......EEEE........",
  ".....EEYYEE.......",
  "....EEYYYYEE......",
  "...EEYYVVYYEE.....",
  "....EEYYYYEE......",
  ".....EEYYEE.......",
  "......EEEE........",
  ".......EK.........",
  "......K..K........",
  ".....K....K.......",
  "....K......K......",
]);

add("Teddy", "toy", "icon", [
  "..PP....PP........",
  ".PPPP..PPPP.......",
  ".PWWPPPPWWPP......",
  ".PWKPPPPWKPP......",
  ".PPPPPPPPPPP......",
  ".PPPPHHPPPPP......",
  ".PPPPPPPPPPP......",
  "..PPPPPPPPP.......",
  "..PP.PPPP.PP......",
  "...P......P.......",
]);

add("Robot", "toy", "icon", [
  "......S..S........",
  ".....SSSSSS.......",
  "....SWWSSWWS......",
  "....SWKSSKWS......",
  "....SSSSSSSS......",
  "....SSHHHHSS......",
  "...SSSSSSSSSS.....",
  "...SS.SSSS.SS.....",
  "...SS.SSSS.SS.....",
  "...SS......SS.....",
]);

add("Dice", "toy", "icon", [
  "....WWWWWWWW......",
  "...WWKWWWWKWW.....",
  "...WWWWKWWWWW.....",
  "...WWKWWWWKWW.....",
  "...WWWWWWWWWW.....",
  "...WWWWWWWWWA.....",
  "...WWWWWWWAAA.....",
  "...WWWWWWAAAA.....",
  "....WWWWWAAAA.....",
  ".....AAAAAAAA.....",
]);

add("Yoyo", "toy", "icon", [
  "....EEEEEEEE......",
  "...EEWWWWWWEE.....",
  "...EWWEEEEWWE.....",
  "...EWEEEEEEWE.....",
  "...EWWEEEEWWE.....",
  "...EEWWWWWWEE.....",
  "....EEEEEEEE......",
  "........KK........",
  "........KK........",
  "........KK........",
  "........KK........",
]);

add("Barn", "building", "icon", [
  "......EE..........",
  ".....EEEE.........",
  "....EEEEEEEE......",
  "...EEEEEEEEEE.....",
  "..EEEEEEEEEEEE....",
  ".EEEEEEEEEEEEEE...",
  ".EWWWWWWWWWWWWEE..",
  ".EWWEEEEEEEEWWE...",
  ".EWEEEEEEEEEEWE...",
  ".EWEEEWWWWEEEWE...",
  ".EWEEEWUUWEEEWE...",
  ".EEEEEEEEEEEEEE...",
  ".FFFFFFFFFFFFFF...",
]);

add("Tent", "building", "icon", [
  ".......OO.........",
  "......OOOO........",
  ".....OOWWOO.......",
  "....OOWWWWOO......",
  "...OOOWWWWOOO.....",
  "...OOOOWWOOOO.....",
  "..OOOOOOOOOOOO....",
  "..OOOWWWWWWOOO....",
  ".OOOOWUUUUWOOOO...",
  ".OOOOWUUUUWOOOO...",
  ".OOOOOOOOOOOOOO...",
]);

add("Igloo", "building", "icon", [
  ".....WWWWW........",
  "....WWWWWWW.......",
  "...WWWWWWWWW......",
  "..WWWSSSSSWWW.....",
  "..WWSSWWSSWWW.....",
  ".WWWSSWWSSWWWW....",
  ".WWWWSSSSSWWWW....",
  ".WWWWWWWWWWWWW....",
  ".WWWWW....WWWW....",
  ".WWWWW....WWWW....",
  "..WWWWWWWWWWW.....",
]);

add("Well", "building", "icon", [
  "....UU....UU......",
  "....UUUUUUUU......",
  ".....U.AA.U.......",
  ".....U.AA.U.......",
  ".....U.AA.U.......",
  "....AAAAAAAA......",
  "....AWWWWWWAA.....",
  "....AAAAAAAA......",
  "....AWWWWWWAA.....",
  "....AAAAAAAA......",
  ".....AAAAAA.......",
]);

add("House", "building", "icon", [
  ".......EE.........",
  "......EEEE........",
  ".....EEEEEE.......",
  "....EEEEEEEE......",
  "...EEEEEEEEEE.....",
  "..EEEEEEEEEEEE....",
  ".EEEEEEEEEEEEEE...",
  ".EWWWWWWWWWWWWEE..",
  ".EWWWWWWWWWWWWE...",
  ".EWWYYWWWWYYWWE...",
  ".EWWYYWWUUYYWWE...",
  ".EWWWWWWUUWWWWE...",
  ".EEEEEEEEEEEEEE...",
]);

add("Teapot", "object", "icon", [
  ".........TT.......",
  "........TTT.......",
  "AA....TTTTTT......",
  "AAA..TTWWTTTT.....",
  "A.A.TTWWTTTTT.AA..",
  "AA..TTTTTTTTTAA...",
  "....TTTTTTTTAA....",
  "....TTTTTTTTA.....",
  "....TTTTTTTT......",
  ".....TTTTTT.......",
]);

add("Umbrella", "object", "icon", [
  ".....EEEEEE.......",
  "....EEEEEEEE......",
  "...EEEWWEEEE......",
  "..EEEEWWEEEEE.....",
  ".EEEEEEEEEEEEE....",
  "EEEEEEEEEEEEEEEE..",
  ".......UU.........",
  ".......UU.........",
  ".......UU.........",
  ".......UU.........",
  "......UUU.........",
  "......UU..........",
]);

add("Lantern", "object", "icon", [
  "......AAA.........",
  ".....AAAAA........",
  "....AAAAAAAA......",
  "....AYYYYYYA......",
  "....AYYWYYA.......",
  "....AYYYYYYA......",
  "....AYYWYYA.......",
  "....AYYYYYYA......",
  "....AAAAAAAA......",
  ".....AAAAA........",
  "......AAA.........",
]);

add("Gift", "object", "icon", [
  ".....EE..EE.......",
  "......EEEE........",
  "....EEEEEEEE......",
  "...RRRREEEERRRR...",
  "...RRRRERRRRRR....",
  "...RRRREEEERRRR...",
  "...RRRRERRRRRR....",
  "...RRRREEEERRRR...",
  "...RRRRERRRRRR....",
  "...RRRRRRRRRRR....",
]);

add("Clock", "object", "icon", [
  ".....WWWWW........",
  "....WWWWWWW.......",
  "...WWWKWWWWW......",
  "...WWWKWWWWW......",
  "..WWWWKWWWWWW.....",
  "..WWWWKKKWWWW.....",
  "..WWWWWWKWWWW.....",
  "...WWWWWWWWWW.....",
  "...WWWWWWWWW......",
  "....WWWWWWW.......",
  ".....WWWWW........",
]);

add("Trophy", "object", "icon", [
  "AA..YYYYYY..AA....",
  "AA.YYYYYYYY.AA....",
  "A..YYWWWWYY..A....",
  "...YYYYYYYY.......",
  "...YYYYYYYY.......",
  "....YYYYYY........",
  ".....YYYY.........",
  "......YY..........",
  ".....YYYY.........",
  "....YYYYYY........",
  "....YYYYYY........",
]);

add("Camera", "object", "icon", [
  "......AAA.........",
  ".....AAAAA........",
  "..AAAAAAAAAAAA....",
  ".AAAAAAAAAAAAAA...",
  ".AAWWWWWWWWWWAA...",
  ".AAWWKKKKKKWWAA...",
  ".AAWWKYYYYKWWAA...",
  ".AAWWKKKKKKWWAA...",
  ".AAWWWWWWWWWWAA...",
  ".AAAAAAAAAAAAAA...",
  "..AAAAAAAAAAAA....",
]);

add("Backpack", "object", "icon", [
  ".....VVVVVV.......",
  "....VVWWVVVV......",
  "...VVVWWVVVVV.....",
  "...VVVVVVVVVV.....",
  "...VVYYYYYYVV.....",
  "...VVVVVVVVVV.....",
  "...VVYYYYYYVV.....",
  "...VVVVVVVVVV.....",
  "...VV....VVVV.....",
  "...VV....VVVV.....",
  "....VVVVVVVV......",
]);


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

function scaleN(rows, n) {

  const out = [];
  for (const line of rows) {
    let wide = "";
    for (const ch of line) wide += ch.repeat(n);
    for (let i = 0; i < n; i++) out.push(wide);
  }
  return out;
}

/** Uniform nearest-neighbour scale so the icon fills as much of the 28×32 plate as it can. */
function scaleTo(rows, boxW, boxH) {
  rows = trimRows(rows);
  const tw = rows[0].length, th = rows.length;
  const s = Math.min(boxW / tw, boxH / th);
  let nw = Math.max(1, Math.round(tw * s));
  let nh = Math.max(1, Math.round(th * s));
  if (nw > boxW) nw = boxW;
  if (nh > boxH) nh = boxH;
  const out = [];
  for (let y = 0; y < nh; y++) {
    const sy = Math.min(th - 1, Math.floor((y + 0.5) * th / nh));
    let line = "";
    for (let x = 0; x < nw; x++) {
      const sx = Math.min(tw - 1, Math.floor((x + 0.5) * tw / nw));
      line += rows[sy][sx];
    }
    out.push(line);
  }
  return out;
}

function fitIcon(rows, boxW, boxH) {
  return { rows: scaleTo(rows, boxW, boxH), scale: 0 };
}

function pixelCount(g) {
  let n = 0;
  for (const row of g) for (const ch of row) if (ch && ch !== ".") n++;
  return n;
}

const COLOR_CLASH = {
  R: "EUHOP", E: "RUHOP", U: "ERAO", O: "ERYUG",
  Y: "GOCW", G: "YO", F: "MTN", M: "FT", T: "FNSK",
  N: "TKA", K: "NAT", A: "NKWU", W: "CAY", C: "WYP",
  P: "RHC", H: "RPE", S: "TCW", V: "NH",
};
function clashes(ch, used) {
  for (const u of used) {
    if (u === ch) return true;
    if ((COLOR_CLASH[u] || "").includes(ch)) return true;
  }
  return false;
}
function badgeLetter(used, name) {
  const LIGHT = new Set(["C", "W", "Y", "G", "M", "P", "S", "H", "T", "O", "R", "E"]);
  const hasLight = [...used].some((c) => LIGHT.has(c));
  // Contrast with the subject, skip near-neighbours (crimson hat must not
  // sit on a rust or coral field), then pick a unique colour per name.
  const cands = hasLight
    ? ["N", "F", "A", "T", "K", "U", "E"]
    : ["C", "Y", "S", "P", "H", "M", "W"];
  const free = cands.filter((c) => !clashes(c, used));
  const pool = free.length ? free : cands.filter((c) => !used.has(c));
  const pick = pool.length ? pool : cands;
  let h = 0;
  const s = name || "";
  for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0;
  return pick[h % pick.length];
}

/** Unique plain background for thin silhouettes, leaving a 1-cell dark frame. */
function paintSubjectGround(g, colour, minPixels) {
  if (pixelCount(g) >= minPixels) return false;
  const h = g.length, w = g[0].length;
  const inset = 1;
  for (let y = inset; y < h - inset; y++) {
    for (let x = inset; x < w - inset; x++) {
      if (!g[y][x] || g[y][x] === ".") g[y][x] = colour;
    }
  }
  return true;
}

const DARK_INK = ["K", "U", "F", "N", "A", "E"];
function outlineLetter(used) {
  for (const ch of DARK_INK) if (used.has(ch)) return ch;
  return "K";
}

function usedLetters(g) {
  const s = new Set();
  for (const row of g) for (const ch of row) if (ch && ch !== ".") s.add(ch);
  return s;
}

/** 4-connected outline around the icon, into empty cells only. */
function addOutline(g, ink) {
  const h = g.length, w = g[0].length;
  const paint = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (g[y][x] && g[y][x] !== ".") continue;
      let next = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const xx = x + dx, yy = y + dy;
        if (yy < 0 || xx < 0 || yy >= h || xx >= w) continue;
        const ch = g[yy][xx];
        if (ch && ch !== "." && ch !== ink) { next = true; break; }
      }
      if (next) paint.push([x, y]);
    }
  }
  for (const [x, y] of paint) g[y][x] = ink;
}

function letterCountsGrid(g) {
  const n = {};
  for (const row of g) for (const ch of row) if (ch && ch !== ".") n[ch] = (n[ch] || 0) + 1;
  return n;
}

/** Merge the scarcest colour into its most common neighbour until <= cap. Never drop below 4 if we can help it. */
function clampIconColors(g, cap) {
  const budget = Math.max(4, Math.min(6, cap || 5));
  for (let guard = 0; guard < 12; guard++) {
    const counts = letterCountsGrid(g);
    const used = Object.keys(counts).sort((a, b) => counts[a] - counts[b]);
    if (used.length <= budget) return;
    const from = used[0];
    const allowed = used.filter((c) => c !== from);
    const fallback = allowed[allowed.length - 1];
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

function addHighlightAndShade(g, body, hi, shade) {
  const h = g.length, w = g[0].length;
  // Light top-left edge of the body, dark bottom-right — connected, not speckles.
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      if (g[y][x] !== body) continue;
      const up = g[y - 1][x], left = g[y][x - 1], down = g[y + 1][x], right = g[y][x + 1];
      if (hi && (up !== body && up !== hi && up !== shade) && (left !== body && left !== hi)) {
        if ((x + y) % 2 === 0) g[y][x] = hi;
      } else if (shade && (down === body || down === shade) && (right === body || right === shade)) {
        if (down !== body && right !== body) continue;
        if (y > h * 0.55 && (x + y) % 3 === 0) g[y][x] = shade;
      }
    }
  }
}

function enrichIcon(g, minDetail) {
  const score = () => pictureMetricsFromGrid(g).detail;
  if (score() >= minDetail) return;
  const counts = letterCountsGrid(g);
  const used = Object.keys(counts);
  if (used.length < 2) return;
  const body = used.slice().sort((a, b) => counts[b] - counts[a])[0];
  const accent = used.find((c) => c !== body) || body;
  // A connected inner contour of the accent colour adds edges without speckles.
  const h = g.length, w = g[0].length;
  const paint = [];
  for (let y = 1; y < h - 1 && score() < minDetail; y++) {
    for (let x = 1; x < w - 1; x++) {
      if (g[y][x] !== body) continue;
      let border = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ch = g[y + dy][x + dx];
        if (ch && ch !== body && ch !== ".") { border = true; break; }
      }
      if (border && (x + y) % 2 === 0) paint.push([x, y]);
    }
  }
  for (const [x, y] of paint) {
    if (score() >= minDetail) break;
    g[y][x] = accent;
  }
}

export function composeEndlessIcon(subject0, target) {
  const t = target || { w: 28, h: 32, colors: 5, minPixels: 600, minDetail: 200 };
  const w = t.w || 28;
  const h = t.h || 32;
  const colorBudget = Math.max(4, Math.min(6, t.colors || 5));

  const g = blank(w, h, ".");
  const fitted = fitIcon(subject0.rows, w, h);
  const sw = fitted.rows[0].length, sh = fitted.rows.length;
  const x = Math.max(0, Math.floor((w - sw) / 2));
  const y = Math.max(0, Math.floor((h - sh) / 2));
  stamp(g, x, y, fitted.rows, null);

  const used = usedLetters(g);
  const ink = outlineLetter(used);
  addOutline(g, ink);

  // Chunky icons stay on the dark plate. Thin silhouettes get a unique
  // plain background (campaign-style) so the picture fills the grid
  // without a shared template colour.
  // Shading and detail on the icon first, then a unique ground if the
  // silhouette is still thin — so enrich never hatches the background.
  clampIconColors(g, colorBudget);

  let present = usedLetters(g);
  if (present.size < 4) {
    const counts = letterCountsGrid(g);
    const body = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
    const LIGHT_BODY = new Set(["W", "C", "Y", "G", "P", "S", "H", "M"]);
    const hiCands = ["W", "C", "Y", "P"].filter((c) => c !== body);
    const shCands = (LIGHT_BODY.has(body) ? ["A", "N"] : ["U", "K", "A", "F"]).filter((c) => c !== body);
    const hi = hiCands.find((c) => !present.has(c)) || hiCands[0];
    const shade = shCands.find((c) => !present.has(c) && c !== hi) || shCands[0];
    addHighlightAndShade(g, body, hi, shade);
    const gg = g, hh = g.length, ww = g[0].length;
    const ensure = (letter, pred, maxN) => {
      if (usedLetters(gg).has(letter)) return;
      let n = 0;
      for (let y = 1; y < hh - 1 && n < maxN; y++) {
        for (let x = 1; x < ww - 1 && n < maxN; x++) {
          if (gg[y][x] !== body) continue;
          if (!pred(x, y, ww, hh)) continue;
          let edge = false;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const ch = gg[y + dy][x + dx];
            if (ch && ch !== body && ch !== ".") { edge = true; break; }
          }
          if (edge) { gg[y][x] = letter; n++; }
        }
      }
    };
    ensure(hi, (x, y, w, h) => x + y < (w + h) * 0.45, 10);
    ensure(shade, (x, y, w, h) => x + y > (w + h) * 0.55, 10);
    clampIconColors(g, colorBudget);
  }

  enrichIcon(g, t.minDetail || 0);
  clampIconColors(g, colorBudget);

  if (pictureMetricsFromGrid(g).detail < (t.minDetail || 0)) {
    const counts = letterCountsGrid(g);
    const ink2 = Object.keys(counts).sort((a, b) => counts[a] - counts[b])[0];
    addOutline(g, ink2);
    clampIconColors(g, colorBudget);
    enrichIcon(g, t.minDetail || 0);
    clampIconColors(g, colorBudget);
  }

  const fillFloor = 560;
  const addedGround = paintSubjectGround(g, badgeLetter(usedLetters(g), subject0.name), fillFloor);
  const cap = addedGround ? Math.max(colorBudget, Math.min(6, colorBudget + 1)) : colorBudget;
  clampIconColors(g, cap);

  return { name: subject0.name, kind: subject0.kind, rows: g.map((row) => row.join("")) };
}

export function generateEndless(index, _packRng, target) {
  const t = target || { w: 28, h: 32, colors: 5, minPixels: 600, minDetail: 180 + (index - 29) * 4 };
  return composeEndlessIcon(pickSubject(index), t);
}

export { SPRITES };
