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
    this.fastTravel = false;
    this.posOf = null;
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
    this.flights = [];
    this.gateHold = null;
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

    this._advanceFlights(dt); // unboosted so the gate path stays readable
    this._tryEnterGate();
    this._moveBobbins(realDt);
    this._tryFire(realDt);
    this._advanceStitches(realDt);
    this._reapEmpty();
    this._feedQueue();
    this._tryEnterGate();
    this._checkWin();
  }

  _minGap() {
    const scale = (this.layout && this.layout.scale) || 1;
    const bySize = 56 * scale; // a bit over two bobbin radii, close convoy
    const byRatio = this.path ? this.path.total * MIN_SPACING_RATIO : bySize;
    const raw = Math.max(bySize, byRatio * 0.75);
    // Five bobbins must always fit with slack, or the pack jams in a corner.
    if (this.path) return Math.min(raw, this.path.total / (TRACK_CAP + 0.4));
    return raw;
  }

  _pos(kind, index = 0) {
    if (typeof this.posOf === "function") {
      const p = this.posOf(kind, index);
      if (p) return p;
    }
    if (kind === "gate" && this.path) {
      const pt = this.path.at(this.path.entryDist);
      const s = (this.layout && this.layout.scale) || 1;
      return { x: pt.x / s, y: pt.y / s };
    }
    return { x: 40, y: 300 };
  }

  _startFlight(b, start, end, kind, queueIndex = null, slot = null) {
    const dur = this.fastTravel ? 0 : (kind === "to-gate" ? 0.42 : 0.32);
    const cx = Math.min(start.x, end.x, 56) - 10;
    const cy = start.y * 0.35 + end.y * 0.65;
    this.flights.push({
      id: b.id, color: b.color, count: b.count,
      x0: start.x, y0: start.y, x1: end.x, y1: end.y, cx, cy,
      t: 0, dur, kind, queueIndex, slot,
    });
    if (dur === 0) {
      this._advanceFlights(0);
      this._tryEnterGate();
    }
  }

  flightPoint(f) {
    const t = f.dur <= 0 ? 1 : Math.min(1, f.t / f.dur);
    const e = t * t * (3 - 2 * t);
    const u = 1 - e;
    return {
      x: u * u * f.x0 + 2 * u * e * f.cx + e * e * f.x1,
      y: u * u * f.y0 + 2 * u * e * f.cy + e * e * f.y1,
    };
  }

  _advanceFlights(dt) {
    if (!this.flights.length) return;
    const stay = [];
    for (const f of this.flights) {
      f.t += dt;
      if (f.t < f.dur) { stay.push(f); continue; }
      const b = { id: f.id, color: f.color, count: f.count };
      if (f.kind === "to-gate") {
        this.gateHold = b;
      } else if (f.kind === "to-queue") {
        if (f.slot) {
          f.slot.incoming = false;
          f.slot.id = b.id;
          f.slot.color = b.color;
          f.slot.count = b.count;
        } else if (f.queueIndex != null) {
          this.queue[f.queueIndex] = b;
        }
      }
    }
    this.flights = stay;
  }

  _gateBusy() {
    return !!(this.gateHold || this.flights.some((f) => f.kind === "to-gate"));
  }

  _tryEnterGate() {
    if (!this.gateHold) return;
    if (this.track.length >= TRACK_CAP) return;
    if (!this._entryIsClear()) return;
    this._launchOntoTrack(this.gateHold);
    this.gateHold = null;
  }


  _moveBobbins(dt) {
    if (!this.path || !this.track.length) return;
    const speed = this.path.total / LAP_SEC;
    const step = speed * dt;
    const minGap = this._minGap();
    const total = this.path.total;
    const order = this.track.slice().sort((a, b) => a.pos - b.pos);
    const n = order.length;
    // Unwrapped dest in the same lap-frame as current pos. The bobbin ahead
    // of i is always (i+1) in this ring; the last one's ahead is first+total.
    // Never use a value-based wrap test on equal positions — that lets two
    // bobbins stack on the same spot and then pass through each other.
    const next = order.map((b) => b.pos + step);
    if (n > 1) {
      for (let pass = 0; pass < n + 2; pass++) {
        for (let i = n - 1; i >= 0; i--) {
          const j = (i + 1) % n;
          const ahead = next[j] + (j === 0 ? total : 0);
          const maxDest = ahead - minGap;
          if (next[i] > maxDest) next[i] = maxDest;
        }
      }
    }
    const returns = [];
    for (let i = 0; i < n; i++) {
      const b = order[i];
      let dest = next[i];
      if (dest < b.pos) dest = b.pos; // never reverse
      const crossed = dest >= total - 1e-9 && b.pos < total - 1e-9;
      b.prevPos = b.pos;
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

  _pathSamples(fromPos, toPos) {
    const total = this.path.total;
    let span = toPos - fromPos;
    if (span < 0) span += total;
    const cell = (this.layout && this.layout.cell) || 16;
    const step = Math.max(4, cell * 0.35);
    const n = Math.max(1, Math.ceil(span / step));
    const pts = [];
    for (let i = 1; i <= n; i++) pts.push(this.path.at(fromPos + (span * i) / n));
    return pts;
  }

  _tryFire(dt) {
    if (this.won) return;
    const interval = 1 / FIRE_PER_SEC;
    for (const b of this.track) {
      if (b.count <= 0) continue;
      b.fireCd = (b.fireCd || 0) - dt;
      const from = (b.prevPos == null) ? b.pos : b.prevPos;
      const samples = this._pathSamples(from, b.pos);
      while (b.fireCd <= 0 && b.count > 0) {
        let shot = false;
        for (const pt of samples) {
          if (!pt.straight) continue;
          const hit = this._nearestFromSide(pt);
          if (!hit) continue;
          if (hit.color !== b.color) continue;
          if (this.picture.reserved[hit.r][hit.c] || this.picture.filled[hit.r][hit.c]) continue;
          this.picture.reserved[hit.r][hit.c] = true;
          b.count -= 1;
          b.firedThisLap = true;
          b.fireCd += interval;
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
          shot = true;
          break;
        }
        if (!shot) break;
      }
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
    if (this._gateBusy()) return;
    if (this.track.length >= TRACK_CAP) return;
    const b = this.queue[0];
    if (!b || b.incoming) return;
    const start = this._pos("queue", 0);
    this.queue.shift();
    this.queue.push(null);
    this._normalizeQueue();
    const end = this._pos("gate");
    this._startFlight(b, start, end, "to-gate");
  }

  _entryIsClear() {
    if (!this.path) return false;
    const minGap = this._minGap();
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
  queueOccupancy() {
    return this.queue.filter((c) => c).length;
  }

  tapGrid(index, fromPos) {
    const b = this.grid[index];
    if (!b || this.won) return { ok: false, reason: "empty" };
    const start = fromPos || this._pos("grid", index);
    const queueHasWaiters = this.queueOccupancy() > 0 || this.flights.some((f) => f.kind === "to-queue");
    const canDirect = this.track.length < TRACK_CAP && !queueHasWaiters && !this._gateBusy();
    if (canDirect) {
      this.grid[index] = null;
      this._startFlight(b, start, this._pos("gate"), "to-gate");
      this.emit("to-gate", { color: b.color });
      return { ok: true, reason: "to-gate" };
    }
    const qi = this.queue.findIndex((c) => !c);
    if (qi < 0) return { ok: false, reason: "queue-full" };
    this.grid[index] = null;
    const placeholder = { id: b.id, color: b.color, count: b.count, incoming: true };
    this.queue[qi] = placeholder;
    this._startFlight(b, start, this._pos("queue", qi), "to-queue", qi, placeholder);
    this.emit("queue", { index: qi });
    return { ok: true, reason: "queued" };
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

  _normalizeQueue() {
    if (!Array.isArray(this.queue)) this.queue = [];
    while (this.queue.length < QUEUE_CAP) this.queue.push(null);
    if (this.queue.length > QUEUE_CAP) this.queue.length = QUEUE_CAP;
  }

  _checkWin() {
    if (this.won) return;
    const left = Object.values(this.remaining).reduce((a, b) => a + b, 0);
    if (left > 0) return;
    // Settle any in-flight stitches instantly, then freeze the track.
    // Firing must not continue under the Level Complete overlay.
    for (const st of this.stitches) {
      if (!this.picture.filled[st.r][st.c] && this.picture.color[st.r][st.c] === st.color) {
        this.picture.filled[st.r][st.c] = true;
        this.remaining[st.color] = Math.max(0, (this.remaining[st.color] || 0) - 1);
      }
      this.picture.reserved[st.r][st.c] = false;
    }
    this.stitches = [];
    this.flights = [];
    this.gateHold = null;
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

  _flushFlights() {
    for (const f of this.flights) {
      const b = { id: f.id, color: f.color, count: f.count };
      if (f.kind === "to-gate") this.gateHold = this.gateHold || b;
      else if (f.kind === "to-queue") {
        if (f.slot) { f.slot.incoming = false; Object.assign(f.slot, b); }
        else if (f.queueIndex != null) this.queue[f.queueIndex] = b;
      }
    }
    this.flights = [];
    this._tryEnterGate();
    if (this.gateHold) {
      const b = this.gateHold;
      this.gateHold = null;
      if (this.track.length < TRACK_CAP) this._launchOntoTrack(b);
      else {
        const qi = this.queue.findIndex((c) => !c);
        if (qi >= 0) this.queue[qi] = b;
      }
    }
  }

  serialize() {
    this._flushFlights();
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
      this._normalizeQueue();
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
  loop.r = Math.min(44 * scale, loop.w * 0.16, loop.h * 0.16);
  // Picture must sit fully inside the straight rails; otherwise corner
  // pixels never line up with a firing side and the level can stall.
  const innerPad = Math.max(trackStroke / 2 + 10 * scale, loop.r + 6 * scale);
  const innerW = loop.w - innerPad * 2;
  const innerH = loop.h - innerPad * 2;
  const cell = Math.min(innerW / picW, innerH / picH);
  const picX = loop.x + (loop.w - cell * picW) / 2;
  const picY = loop.y + (loop.h - cell * picH) / 2;
  return { canvasW, canvasH, meterW, pad: padT, padL, padT, padR, padB, trackStroke, loop, cell, picX, picY, picW, picH, scale };
}
