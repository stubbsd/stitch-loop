import {
  COLORS, GRID_SIZE, TRACK_CAP, QUEUE_CAP, SPAWN_COST, SPAWN_COUNT,
  START_COINS, GIFT_COOLDOWN_MS, LAP_SEC, FIRE_PER_SEC, STITCH_FLY_SEC,
  IDLE_LAPS_RETURN, MIN_SPACING_RATIO, HANDMADE_COUNT, nextId, setIdSeed, sizeBand,
} from "./config.js";
import { makeLoopPath } from "./path.js";
import { buildLevel } from "./levels.js";

export class Game {
  constructor() {
    this.coins = START_COINS;
    this.sound = true;
    this.boost = false;
    this.giftUntil = 0;
    this.levelIndex = 0;
    this.paused = false;
    this.won = false;
    this.spawnsUsed = 0;
    this.startedAt = 0;
    this.elapsed = 0;
    this.events = [];
    this.path = null;
    this.layout = null;
    this.resetRuntime();
  }

  resetRuntime() {
    this.grid = Array(GRID_SIZE).fill(null);
    this.track = [];
    this.queue = Array(QUEUE_CAP).fill(null);
    this.stitches = [];
    this.particles = [];
    this.picture = null;
    this.remaining = {};
    this.won = false;
    this.winStats = null;
    this.spawnsUsed = 0;
    this.elapsed = 0;
    this.recallFx = [];
  }

  loadLevel(index, { preserveCoins } = {}) {
    this.levelIndex = index;
    if (!preserveCoins && index === 0 && this.coins < START_COINS) {
      /* keep coins on later levels */
    }
    this.resetRuntime();
    const level = buildLevel(index);
    this.level = level;
    this.picture = {
      w: level.w,
      h: level.h,
      color: level.pixels.map((row) => row.slice()),
      filled: level.pixels.map((row) => row.map(() => false)),
      reserved: level.pixels.map((row) => row.map(() => false)),
    };
    this.remaining = { ...level.counts };
    this.colors = level.colorList.slice();
    this.grid = level.grid.slice();
    this.startedAt = Date.now();
    this.elapsed = 0;
    this.emit("level");
  }

  setLayout(layout) {
    this.layout = layout;
    this.path = makeLoopPath(layout.loop);
  }

  speedMul() {
    return this.boost ? 2 : 1;
  }

  now() {
    return Date.now();
  }

  emit(type, data) {
    this.events.push({ type, data, t: this.elapsed });
  }

  drainEvents() {
    const e = this.events;
    this.events = [];
    return e;
  }

  tick(dt) {
    if (this.won || this.paused || !this.picture || !this.path) return;
    const mul = this.speedMul();
    this.elapsed += dt;
    const realDt = dt * mul;

    this._moveBobbins(realDt);
    this._tryFire(realDt);
    this._advanceStitches(realDt);
    this._reapEmpty();
    this._feedQueue();
    this._checkWin();
  }

  _moveBobbins(dt) {
    if (!this.path || !this.track.length) return;
    const speed = this.path.total / LAP_SEC;
    const minGap = this.path.total * MIN_SPACING_RATIO;
    const total = this.path.total;
    const order = this.track.slice().sort((a, b) => a.pos - b.pos);
    const returns = [];
    for (let i = 0; i < order.length; i++) {
      const b = order[i];
      let dest = b.pos + speed * dt;
      const ahead = order[(i + 1) % order.length];
      if (ahead && ahead !== b) {
        let aheadPos = ahead.pos;
        if (aheadPos <= b.pos + 1e-6) aheadPos += total;
        const maxDest = aheadPos - minGap * 0.85;
        if (dest > maxDest) dest = maxDest;
      }
      const crossed = dest >= total;
      b.pos = ((dest % total) + total) % total;
      if (crossed) {
        if (!b.firedThisLap) b.idleLaps = (b.idleLaps || 0) + 1;
        else b.idleLaps = 0;
        b.firedThisLap = false;
        if (b.idleLaps >= IDLE_LAPS_RETURN && b.count > 0) returns.push(b);
      }
    }
    for (const b of returns) this._returnBobbin(b);
  }

  _tryFire(dt) {
    const interval = 1 / FIRE_PER_SEC;
    for (const b of this.track) {
      if (b.count <= 0) continue;
      b.fireCd = (b.fireCd || 0) - dt;
      if (b.fireCd > 0) continue;
      const pt = this.path.at(b.pos);
      if (!pt.straight) continue;
      const hit = this._nearestFromSide(pt);
      if (!hit) continue;
      if (hit.color !== b.color) continue; // blocked
      if (this.picture.reserved[hit.r][hit.c] || this.picture.filled[hit.r][hit.c]) continue;

      this.picture.reserved[hit.r][hit.c] = true;
      b.count -= 1;
      b.firedThisLap = true;
      b.fireCd = interval;
      const dest = this._cellCenter(hit.c, hit.r);
      this.stitches.push({
        color: b.color,
        x0: pt.x,
        y0: pt.y,
        x1: dest.x,
        y1: dest.y,
        r: hit.r,
        c: hit.c,
        t: 0,
        dur: STITCH_FLY_SEC,
      });
      this.emit("fire", { color: b.color });
    }
  }

  _advanceStitches(dt) {
    const left = [];
    for (const s of this.stitches) {
      s.t += dt;
      if (s.t >= s.dur) {
        if (!this.picture.filled[s.r][s.c] && this.picture.color[s.r][s.c] === s.color) {
          this.picture.filled[s.r][s.c] = true;
          this.remaining[s.color] = Math.max(0, (this.remaining[s.color] || 0) - 1);
          this.particles.push({ kind: "stitch", x: s.x1, y: s.y1, color: s.color, t: 0 });
        }
        this.picture.reserved[s.r][s.c] = false;
      } else {
        left.push(s);
      }
    }
    this.stitches = left;
    this.particles = this.particles.filter((p) => {
      p.t += dt;
      return p.t < 0.4;
    });
  }

  _reapEmpty() {
    const stayed = [];
    for (const b of this.track) {
      if (b.count <= 0) {
        const pt = this.path.at(b.pos);
        this.particles.push({ kind: "pop", x: pt.x, y: pt.y, color: b.color, t: 0 });
        this.emit("pop", { color: b.color });
      } else stayed.push(b);
    }
    this.track = stayed;
  }

  _feedQueue() {
    if (this.won) return;
    while (this.track.length < TRACK_CAP && this.queue[0]) {
      if (!this._entryIsClear()) break;
      const b = this.queue[0];
      this.queue.shift();
      this.queue.push(null);
      this._launchOntoTrack(b);
    }
  }

  _entryIsClear() {
    if (!this.path) return false;
    const minGap = this.path.total * MIN_SPACING_RATIO;
    const entry = this.path.entryDist;
    for (const b of this.track) {
      let d = b.pos - entry;
      if (d < 0) d += this.path.total;
      // also distance behind entry
      let behind = entry - b.pos;
      if (behind < 0) behind += this.path.total;
      if (d < minGap || behind < minGap * 0.35) return false;
    }
    return true;
  }

  _launchOntoTrack(b) {
    const bob = {
      id: b.id || nextId(),
      color: b.color,
      count: b.count,
      pos: this.path.entryDist,
      fireCd: 0.05,
      firedThisLap: false,
      idleLaps: 0,
    };
    this.track.push(bob);
    this.emit("launch", { color: bob.color });
  }

  _returnBobbin(b) {
    this.track = this.track.filter((x) => x !== b);
    const packed = { id: b.id, color: b.color, count: b.count };
    const empty = this.grid.findIndex((c) => !c);
    if (empty >= 0) {
      this.grid[empty] = packed;
      this.emit("return", { to: "grid", index: empty, color: packed.color });
      this.recallFx.push({ index: empty, t: 0 });
      return;
    }
    const qe = this.queue.findIndex((c) => !c);
    if (qe >= 0) {
      this.queue[qe] = packed;
      this.emit("return", { to: "queue", index: qe, color: packed.color });
      return;
    }
    // Swap with first grid bobbin; that bobbin takes the freed track slot.
    const swapIdx = this.grid.findIndex((c) => c);
    if (swapIdx >= 0) {
      const other = this.grid[swapIdx];
      this.grid[swapIdx] = packed;
      if (this._entryIsClear() && this.track.length < TRACK_CAP) this._launchOntoTrack(other);
      else this._enqueue(other);
      this.emit("return", { to: "grid-swap", index: swapIdx, color: packed.color });
    }
  }

  _enqueue(b) {
    const i = this.queue.findIndex((c) => !c);
    if (i >= 0) this.queue[i] = b;
    return i;
  }

  _nearestFromSide(pt) {
    const pic = this.picture;
    if (!pic) return null;
    const { col, row } = this._mapPointToCell(pt.x, pt.y);
    if (pt.side === "left" || pt.side === "right") {
      if (row < 0 || row >= pic.h) return null;
      const fromEnd = pt.side === "right";
      return this._walkLine("row", row, fromEnd);
    }
    if (pt.side === "top" || pt.side === "bottom") {
      if (col < 0 || col >= pic.w) return null;
      const fromEnd = pt.side === "bottom";
      return this._walkLine("col", col, fromEnd);
    }
    return null;
  }

  _walkLine(axis, index, fromEnd) {
    const pic = this.picture;
    const n = axis === "row" ? pic.w : pic.h;
    const start = fromEnd ? n - 1 : 0;
    const step = fromEnd ? -1 : 1;
    for (let i = start; i >= 0 && i < n; i += step) {
      const r = axis === "row" ? index : i;
      const c = axis === "row" ? i : index;
      const ch = pic.color[r][c];
      if (!ch) continue;
      if (pic.filled[r][c] || pic.reserved[r][c]) continue;
      return { r, c, color: ch };
    }
    return null;
  }

  _mapPointToCell(x, y) {
    const L = this.layout;
    const col = Math.floor((x - L.picX) / L.cell);
    const row = Math.floor((y - L.picY) / L.cell);
    return { col, row };
  }

  _cellCenter(c, r) {
    const L = this.layout;
    return {
      x: L.picX + (c + 0.5) * L.cell,
      y: L.picY + (r + 0.5) * L.cell,
    };
  }

  exposedColors() {
    const set = new Set();
    if (!this.picture) return set;
    for (let r = 0; r < this.picture.h; r++) {
      for (const end of [false, true]) {
        const hit = this._walkLine("row", r, end);
        if (hit) set.add(hit.color);
      }
    }
    for (let c = 0; c < this.picture.w; c++) {
      for (const end of [false, true]) {
        const hit = this._walkLine("col", c, end);
        if (hit) set.add(hit.color);
      }
    }
    return set;
  }

  neededColors() {
    return Object.keys(this.remaining).filter((k) => this.remaining[k] > 0);
  }

  pickNeededColor(rand = Math.random) {
    const needed = this.neededColors();
    if (!needed.length) return "coral";
    // Weight by remaining count
    let total = 0;
    const weights = needed.map((c) => {
      const w = this.remaining[c] || 1;
      total += w;
      return w;
    });
    let x = rand() * total;
    for (let i = 0; i < needed.length; i++) {
      x -= weights[i];
      if (x <= 0) return needed[i];
    }
    return needed[0];
  }

  _placeBobbin(color, count) {
    const empty = this.grid.findIndex((c) => !c);
    const bob = { id: nextId(), color, count };
    if (empty >= 0) {
      this.grid[empty] = bob;
      return { ok: true, mode: "place", index: empty, bob };
    }
    // Auto-merge into same colour if the grid is full
    const same = this.grid.findIndex((c) => c && c.color === color);
    if (same >= 0) {
      this.grid[same].count += count;
      return { ok: true, mode: "merge", index: same, bob: this.grid[same] };
    }
    const qsame = this.queue.findIndex((c) => c && c.color === color);
    if (qsame >= 0) {
      this.queue[qsame].count += count;
      return { ok: true, mode: "merge-queue", index: qsame, bob: this.queue[qsame] };
    }
    return { ok: false };
  }

  canSpawn() {
    if (this.won || this.coins < SPAWN_COST) return false;
    if (this.grid.some((c) => !c)) return true;
    // can auto-merge into a needed colour already present
    const need = this.neededColors();
    return this.grid.some((c) => c && need.includes(c.color));
  }

  spawn() {
    if (!this.canSpawn()) return { ok: false };
    const color = this.pickNeededColor();
    const res = this._placeBobbin(color, SPAWN_COUNT);
    if (!res.ok) return { ok: false };
    this.coins -= SPAWN_COST;
    this.spawnsUsed += 1;
    this.emit("spawn", res);
    return res;
  }

  canGift() {
    if (this.won) return false;
    if (this.now() < this.giftUntil) return false;
    if (this.grid.some((c) => !c)) return true;
    const need = this.neededColors();
    return this.grid.some((c) => c && need.includes(c.color));
  }

  giftRemainingMs() {
    return Math.max(0, this.giftUntil - this.now());
  }

  gift() {
    if (!this.canGift()) return { ok: false };
    const color = this.pickNeededColor();
    const res = this._placeBobbin(color, SPAWN_COUNT);
    if (!res.ok) return { ok: false };
    this.giftUntil = this.now() + GIFT_COOLDOWN_MS;
    this.emit("gift", res);
    return res;
  }

  toggleBoost() {
    this.boost = !this.boost;
    return this.boost;
  }

  /* ---- grid interactions ---- */
  tapGrid(index) {
    const b = this.grid[index];
    if (!b || this.won) return { ok: false, reason: "empty" };
    if (this.track.length < TRACK_CAP) {
      if (!this._entryIsClear()) {
        // wait in queue if there's room, else stay (will launch next tick if we put in queue)
        // Brief: if track has <5, go straight onto the track at entry; entry waits for a gap if needed.
        // We'll park it in a pending launch if entry isn't clear, by putting it in a special "entering" state
        // Simplest: if not clear, send to queue if the track is "effectively busy", but brief says go to track if <5.
        // Hold on a pending list at the entry.
        return this._sendToTrackOrWait(index);
      }
      return this._sendToTrackOrWait(index);
    }
    const qi = this.queue.findIndex((c) => !c);
    if (qi < 0) return { ok: false, reason: "queue-full" };
    this.queue[qi] = this.grid[index];
    this.grid[index] = null;
    this.emit("queue", { index: qi });
    return { ok: true, reason: "queued" };
  }

  _sendToTrackOrWait(index) {
    const b = this.grid[index];
    if (!b) return { ok: false };
    this.grid[index] = null;
    if (this.track.length < TRACK_CAP && this._entryIsClear()) {
      this._launchOntoTrack(b);
      return { ok: true, reason: "track" };
    }
    // Track has room but entry blocked: use first queue slot (FIFO still feeds).
    const qi = this.queue.findIndex((c) => !c);
    if (qi >= 0) {
      this.queue[qi] = b;
      return { ok: true, reason: "wait-entry" };
    }
    // No queue space either — put it back (shouldn't happen often if track < 5)
    this.grid[index] = b;
    return { ok: false, reason: "entry-blocked" };
  }

  dropGrid(from, to) {
    if (from === to || from < 0 || to < 0 || from >= GRID_SIZE || to >= GRID_SIZE) {
      return { ok: false, reason: "snap" };
    }
    const a = this.grid[from];
    const b = this.grid[to];
    if (!a) return { ok: false, reason: "snap" };
    if (!b) {
      this.grid[to] = a;
      this.grid[from] = null;
      return { ok: true, reason: "move" };
    }
    if (a.color === b.color) {
      b.count += a.count;
      this.grid[from] = null;
      this.emit("merge", { index: to, count: b.count, color: b.color });
      return { ok: true, reason: "merge", index: to, count: b.count };
    }
    return { ok: false, reason: "snap" };
  }

  _checkWin() {
    if (this.won) return;
    const left = Object.values(this.remaining).reduce((a, b) => a + b, 0);
    if (left > 0) return;
    // wait for in-flight stitches
    if (this.stitches.length) return;
    this.won = true;
    const time = this.elapsed;
    const spawns = this.spawnsUsed;
    let stars = 1;
    if (spawns <= 2 && time < 90) stars = 3;
    else if (spawns <= 5 && time < 180) stars = 2;
    const coinWin = 400 + Math.max(0, 3 - stars) * 0 + Math.round(Math.max(0, 200 - spawns * 40)) + (stars === 3 ? 200 : stars === 2 ? 80 : 0);
    this.coins += coinWin;
    this.winStats = { stars, coins: coinWin, time, spawns, level: this.levelIndex };
    this.emit("win", this.winStats);
  }

  nextLevel() {
    this.loadLevel(this.levelIndex + 1, { preserveCoins: true });
  }

  allFilled() {
    return this.picture && Object.values(this.remaining).every((n) => n <= 0);
  }

  serialize() {
    return {
      coins: this.coins,
      sound: this.sound,
      boost: this.boost,
      giftUntil: this.giftUntil,
      levelIndex: this.levelIndex,
      won: this.won,
      winStats: this.winStats,
      spawnsUsed: this.spawnsUsed,
      elapsed: this.elapsed,
      startedAt: this.startedAt,
      grid: this.grid,
      track: this.track,
      queue: this.queue,
      remaining: this.remaining,
      colors: this.colors,
      picture: this.picture
        ? {
            w: this.picture.w,
            h: this.picture.h,
            color: this.picture.color,
            filled: this.picture.filled,
          }
        : null,
      levelName: this.level && this.level.name,
      idSeed: nextId() + 100,
    };
  }

  deserialize(data) {
    if (!data) return false;
    this.coins = data.coins ?? START_COINS;
    this.sound = data.sound !== false;
    this.boost = !!data.boost;
    this.giftUntil = data.giftUntil || 0;
    this.levelIndex = data.levelIndex || 0;
    if (data.idSeed) setIdSeed(data.idSeed);
    if (data.picture && data.grid) {
      this.resetRuntime();
      this.level = { name: data.levelName || `Level ${this.levelIndex + 1}`, w: data.picture.w, h: data.picture.h };
      this.picture = {
        w: data.picture.w,
        h: data.picture.h,
        color: data.picture.color,
        filled: data.picture.filled,
        reserved: data.picture.color.map((row) => row.map(() => false)),
      };
      this.remaining = data.remaining || {};
      this.colors = data.colors || this.neededColors();
      this.grid = data.grid;
      this.track = data.track || [];
      this.queue = data.queue || Array(QUEUE_CAP).fill(null);
      this.won = !!data.won;
      this.winStats = data.winStats || null;
      this.spawnsUsed = data.spawnsUsed || 0;
      this.elapsed = data.elapsed || 0;
      this.startedAt = data.startedAt || Date.now();
      return true;
    }
    this.loadLevel(this.levelIndex, { preserveCoins: true });
    return true;
  }
}

export function computeLayout(canvasW, canvasH, picW, picH) {
  // Layout is computed in canvas backing pixels. `scale` maps 1 CSS px of the
  // 390-wide game frame onto backing pixels so spools, pads and the rail
  // stroke stay the same visual size as the DOM bobbins.
  const scale = canvasW / 390;
  const meterW = 44 * scale;
  const padL = 8 * scale;
  const padT = 34 * scale;
  const padR = 34 * scale;
  const padB = 48 * scale;
  const trackStroke = 26 * scale;
  const loop = {
    x: padL + meterW + 10 * scale,
    y: padT,
    w: canvasW - padL - meterW - 10 * scale - padR,
    h: canvasH - padT - padB,
    r: 0,
  };
  loop.r = Math.min(56 * scale, loop.w * 0.2, loop.h * 0.2);
  const innerPad = trackStroke / 2 + 10 * scale;
  const innerW = loop.w - innerPad * 2;
  const innerH = loop.h - innerPad * 2;
  const cell = Math.min(innerW / picW, innerH / picH);
  const picX = loop.x + (loop.w - cell * picW) / 2;
  const picY = loop.y + (loop.h - cell * picH) / 2;
  return { canvasW, canvasH, meterW, pad: padT, padL, padT, padR, padB, trackStroke, loop, cell, picX, picY, picW, picH, scale };
}
