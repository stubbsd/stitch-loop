import {
  TRACK_CAP, RACK_CAP, LAP_SEC, FIRE_PER_SEC, STITCH_FLY_SEC,
  MIN_SPACING_RATIO, nextId, setIdSeed, packBobbin,
} from "./config.js";
import { makeLoopPath } from "./path.js";
import { buildLevel as defaultBuildLevel } from "./levels.js";

let buildLevel = defaultBuildLevel;
export function setLevelBuilder(fn) {
  buildLevel = fn || defaultBuildLevel;
}

function deepClone(v) {
  return JSON.parse(JSON.stringify(v));
}

function sameLink(a, b) {
  return a && b && a.linkId && a.linkId === b.linkId;
}

export class Game {
  constructor() {
    this.sound = true;
    this.boost = false;
    this.levelIndex = 0;
    this.paused = false;
    this.won = false;
    this.stuck = false;
    this.startedAt = 0;
    this.elapsed = 0;
    this.events = [];
    this.path = null;
    this.layout = null;
    this.fastTravel = false;
    this.posOf = null;
    this.lapSec = LAP_SEC;
    this.firePerSec = FIRE_PER_SEC;
    this.resetRuntime();
  }

  resetRuntime() {
    this.columns = [];
    this.rack = Array(RACK_CAP).fill(null);
    this.rackCap = RACK_CAP;
    this.plusUsed = false;
    this.plusOffered = false;
    this.failReason = null;
    this.track = [];
    this.stitches = [];
    this.particles = [];
    this.picture = null;
    this.remaining = {};
    this.won = false;
    this.stuck = false;
    this.winStats = null;
    this.elapsed = 0;
    this.flights = [];
    this.gateHold = [];
    this.pendingReturn = [];
    this.undosLeft = 0;
    this.undosUsed = 0;
    this.undoStack = [];
    this.plusOffered = false;
    this.failReason = null;
    this.rackSends = 0;
    this.rackReturns = 0;
    this.reveals = [];
  }

  loadLevel(index) {
    this.levelIndex = index;
    this.resetRuntime();
    const level = buildLevel(index);
    this.level = level;
    this.picture = {
      w: level.w,
      h: level.h,
      color: level.pixels.map((row) => row.slice()),
      // Start fully stitched: every coloured pixel is present and bright.
      filled: level.pixels.map((row) => row.map((ch) => !!ch)),
      reserved: level.pixels.map((row) => row.map(() => false)),
    };
    this.remaining = { ...level.counts };
    this.colors = level.colorList.slice();
    this.columns = level.columns.map((col) => col.map((b) => ({ ...b })));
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

  emit(type, data) {
    this.events.push({ type, data, t: this.elapsed });
  }

  drainEvents() {
    const e = this.events;
    this.events = [];
    return e;
  }

  trackOccupied() {
    let n = this.track.length;
    n += this.gateHold.length;
    for (const f of this.flights) {
      if (f.kind === "to-gate") n += (f.group || [f]).length;
    }
    n += this.pendingReturn.length;
    return n;
  }

  freePlaces() {
    return Math.max(0, TRACK_CAP - this.trackOccupied());
  }

  rackUsedCount() {
    return this.rack.filter(Boolean).length;
  }

  rackFreeCount() {
    return this.rackCap - this.rackUsedCount();
  }

  tick(dt) {
    if (this.won || this.paused || this.stuck || !this.picture || !this.path) return;
    const mul = this.speedMul();
    this.elapsed += dt;
    const realDt = dt * mul;

    this._advanceFlights(dt);
    this._tryEnterGate();
    this._moveBobbins(realDt);
    this._tryFire(realDt);
    this._advanceStitches(realDt);
    this._reapEmpty();
    this._tryEnterGate();
    this._checkWin();
    if (!this.won) this._checkStuck();
  }

  _minGap() {
    const scale = (this.layout && this.layout.scale) || 1;
    const bySize = 56 * scale;
    const byRatio = this.path ? this.path.total * MIN_SPACING_RATIO : bySize;
    const raw = Math.max(bySize, byRatio * 0.75);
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
    if (kind === "rack") return { x: 80 + index * 60, y: 430 };
    if (kind === "column") return { x: 80 + index * 70, y: 620 };
    return { x: 0, y: 0 };
  }

  _startFlight(group, start, end, kind, meta = {}) {
    const dur = this.fastTravel ? 0 : (kind === "to-gate" || kind === "to-rack" ? 0.42 : 0.32);
    const cx = (start.x + end.x) / 2;
    const cy = Math.min(start.y, end.y) - 36;
    const f = {
      id: group[0].id,
      color: group[0].color,
      count: group[0].count,
      group: group.map((b) => packBobbin(b)),
      start, end, cx, cy,
      t: 0, dur, kind,
      ...meta,
    };
    this.flights.push(f);
    if (dur === 0) {
      this._advanceFlights(0);
      this._tryEnterGate();
    }
  }

  flightPoint(f) {
    const t = f.dur <= 0 ? 1 : Math.min(1, f.t / f.dur);
    const e = t * t * (3 - 2 * t);
    const x = (1 - e) * (1 - e) * f.start.x + 2 * (1 - e) * e * (f.cx ?? ((f.start.x + f.end.x) / 2)) + e * e * f.end.x;
    const y = (1 - e) * (1 - e) * f.start.y + 2 * (1 - e) * e * (f.cy ?? ((f.start.y + f.end.y) / 2)) + e * e * f.end.y;
    return { x, y };
  }

  _advanceFlights(dt) {
    if (!this.flights.length) return;
    const stay = [];
    for (const f of this.flights) {
      f.t += dt;
      if (f.t < f.dur) { stay.push(f); continue; }
      const group = f.group || [packBobbin(f)];
      if (f.kind === "to-gate") {
        this.gateHold.push(...group);
      } else if (f.kind === "to-rack") {
        this._seatInRack(group);
      }
    }
    this.flights = stay;
  }

  _tryEnterGate() {
    if (!this.gateHold.length) return;
    while (this.gateHold.length) {
      if (this.track.length >= TRACK_CAP) return;
      if (!this._entryIsClear()) return;
      const b = this.gateHold.shift();
      this._launchOntoTrack(b);
    }
  }

  _entryIsClear() {
    if (!this.path) return false;
    const minGap = this._minGap();
    const entry = this.path.entryDist;
    for (const b of this.track) {
      let d = b.pos - entry;
      if (d < 0) d += this.path.total;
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
      prevPos: this.path.entryDist,
      fireCd: 0.05,
      travelled: 0,
      lapDone: false,
      linkId: b.linkId || null,
    };
    this.track.push(bob);
    this.emit("launch", { color: bob.color });
  }

  _moveBobbins(dt) {
    if (!this.path || !this.track.length) return;
    const speed = this.path.total / this.lapSec;
    const step = speed * dt;
    const minGap = this._minGap();
    const total = this.path.total;
    const movers = this.track.filter((b) => !b.lapDone).sort((a, b) => a.pos - b.pos);
    const order = movers;
    const n = order.length;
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
    const finished = [];
    for (let i = 0; i < n; i++) {
      const b = order[i];
      if (b.lapDone) continue;
      let dest = next[i];
      if (dest < b.pos) dest = b.pos;
      const rawTravel = dest - b.pos;
      b.prevPos = b.pos;
      if (dest >= total - 1e-9) {
        b.pos = dest - total;
        if (b.pos < 0) b.pos = 0;
        b.travelled = total;
        b.lapDone = true;
        finished.push(b);
      } else {
        b.pos = dest;
        b.travelled = (b.travelled || 0) + rawTravel;
      }
    }
    this._handleLapDone(finished);
  }

  _partnersOnTrack(b) {
    if (!b.linkId) return [b];
    return this.track.filter((x) => x.linkId === b.linkId);
  }

  _handleLapDone(finished) {
    const seen = new Set();
    for (const b of finished) {
      if (seen.has(b.id)) continue;
      const group = this._partnersOnTrack(b);
      group.forEach((x) => seen.add(x.id));
      // Linked: wait until every member has finished the lap or is already empty-and-waiting.
      const ready = group.every((x) => x.lapDone || x.count <= 0);
      if (!ready) continue;
      const allEmpty = group.every((x) => x.count <= 0);
      if (allEmpty) {
        for (const x of group) this._popTrack(x);
        continue;
      }
      this._returnGroupToRack(group);
    }
  }

  _popTrack(b) {
    const was = this.track.length;
    this.track = this.track.filter((x) => x !== b);
    if (this.track.length < was && this.path) {
      const pt = this.path.at(b.pos || 0);
      this.particles.push({ kind: "pop", x: pt.x, y: pt.y, color: b.color, t: 0 });
      this.emit("pop", { color: b.color });
    }
  }

  _returnGroupToRack(group) {
    for (const b of group) this.track = this.track.filter((x) => x !== b);
    const packed = group.map((b) => packBobbin(b));
    if (this.rackFreeCount() < packed.length) {
      this.pendingReturn.push(...packed);
      this._rackOverflow("rack-full-return");
      return;
    }
    const start = this._pos("gate");
    // Prefer seating instantly when fastTravel; otherwise fly to rack slots.
    if (this.fastTravel) {
      this._seatInRack(packed);
      return;
    }
    const destIndex = this._firstRackEmptyRun(packed.length);
    const end = this._pos("rack", destIndex < 0 ? 0 : destIndex);
    this._startFlight(packed, start, end, "to-rack");
  }

  _firstRackEmptyRun(need) {
    if (need <= 1) return this.rack.findIndex((s) => !s);
    for (let i = 0; i <= this.rackCap - need; i++) {
      let ok = true;
      for (let k = 0; k < need; k++) if (this.rack[i + k]) { ok = false; break; }
      if (ok) return i;
    }
    return this.rack.findIndex((s) => !s);
  }

  _seatInRack(group) {
    const need = group.length;
    let start = this._firstRackEmptyRun(need);
    if (start < 0 || this.rackFreeCount() < need) {
      this.pendingReturn.push(...group);
      this._rackOverflow("rack-full-seat");
      return;
    }
    for (let i = 0; i < need; i++) {
      // If the run isn't contiguous, pack into any empties.
      let idx = start + i;
      if (idx >= this.rackCap || this.rack[idx]) {
        idx = this.rack.findIndex((s) => !s);
      }
      if (idx < 0) {
        this.pendingReturn.push(...group.slice(i));
        this._rackOverflow("rack-full-seat");
        return;
      }
      this.rack[idx] = group[i];
    }
    this.rackReturns += 1;
    this.emit("return", { n: need });
    if (!this.plusUsed && !this.plusOffered && this.rackFreeCount() <= 1) this._offerPlus();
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

  /** Picture lane this track point is sitting next to: one row on the
   *  left/right rails, one column on the top/bottom. Corners are not a square. */
  _trackSquareKey(pt) {
    if (!pt || !pt.straight || !this.picture) return null;
    const { col, row } = this._mapPointToCell(pt.x, pt.y);
    if (pt.side === "left" || pt.side === "right") {
      if (row < 0 || row >= this.picture.h) return null;
      return pt.side + ":" + row;
    }
    if (pt.side === "top" || pt.side === "bottom") {
      if (col < 0 || col >= this.picture.w) return null;
      return pt.side + ":" + col;
    }
    return null;
  }

  _tryFire(dt) {
    if (this.won) return;
    const interval = 1 / this.firePerSec;
    for (const b of this.track) {
      if (b.count <= 0) continue;
      b.fireCd = (b.fireCd || 0) - dt;
      const from = (b.prevPos == null) ? b.pos : b.prevPos;
      const samples = this._pathSamples(from, b.pos);
      // Record the path position of each fire so a later lap (nearly a
      // full loop later) may use the square again, but a corner or
      // rounding flicker cannot. Pruning by "currently occupied" was too
      // eager: entering a corner cleared the last straight square, then
      // leftover cooldown peeled it inward several more times.
      if (!b.firedAt || typeof b.firedAt.get !== "function") b.firedAt = new Map();
      const total = this.path ? this.path.total : 1;
      const minLeave = Math.max(
        ((this.layout && this.layout.cell) || 16) * 3,
        total * 0.1,
      );
      const travelled = (fromPos, toPos) => {
        let d = toPos - fromPos;
        if (d < 0) d += total;
        return d;
      };
      while (b.fireCd <= 0 && b.count > 0) {
        let shot = false;
        for (const pt of samples) {
          if (!pt.straight) continue;
          const key = this._trackSquareKey(pt);
          if (key == null) continue;
          const prev = b.firedAt.get(key);
          if (prev != null && travelled(prev, b.pos) < minLeave) continue;
          const hit = this._nearestFromSide(pt);
          if (!hit) continue;
          if (hit.color !== b.color) continue;
          if (!this.picture.filled[hit.r][hit.c] || this.picture.reserved[hit.r][hit.c]) continue;
          // Pull the stitch out now; it flies from the picture into the bobbin.
          this.picture.reserved[hit.r][hit.c] = true;
          this.picture.filled[hit.r][hit.c] = false;
          this.remaining[b.color] = Math.max(0, (this.remaining[b.color] || 0) - 1);
          b.count -= 1;
          b.fireCd += interval;
          b.firedAt.set(key, b.pos);
          const src = this._cellCenter(hit.c, hit.r);
          this.stitches.push({
            color: b.color,
            x0: src.x, y0: src.y, x1: pt.x, y1: pt.y,
            r: hit.r, c: hit.c, t: 0, dur: STITCH_FLY_SEC,
            bobId: b.id,
            square: key,
          });
          this.emit("fire", { color: b.color, square: key, r: hit.r, c: hit.c });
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
      // Home the flying thread onto the moving bobbin so it winds in.
      const bob = s.bobId != null ? this.track.find((b) => b.id === s.bobId) : null;
      if (bob && this.path) {
        const pt = this.path.at(bob.pos);
        s.x1 = pt.x;
        s.y1 = pt.y;
      }
      if (s.t >= s.dur) {
        if (this.picture) this.picture.reserved[s.r][s.c] = false;
        this.particles.push({ kind: "stitch", x: s.x1, y: s.y1, color: s.color, t: 0 });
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
    const doomed = [];
    for (const b of this.track) {
      if (b.count > 0) continue;
      if (b.linkId) {
        const partners = this._partnersOnTrack(b);
        if (partners.some((p) => p.count > 0)) continue; // stay attached
        if (!partners.every((p) => p.count <= 0)) continue;
        for (const p of partners) if (!doomed.includes(p)) doomed.push(p);
      } else {
        doomed.push(b);
      }
    }
    for (const b of doomed) this._popTrack(b);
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
      // Outermost remaining stitch on this line (still present, not mid-pull).
      if (!pic.filled[r][c] || pic.reserved[r][c]) continue;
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
    return { x: L.picX + (c + 0.5) * L.cell, y: L.picY + (r + 0.5) * L.cell };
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

  /* -------- supply / rack interactions -------- */

  columnTop(col) {
    const stack = this.columns[col];
    return stack && stack[0] ? stack[0] : null;
  }

  groupFromColumn(col) {
    const top = this.columnTop(col);
    if (!top) return [];
    if (!top.linkId) return [{ col, bob: top, source: "column" }];
    const group = [];
    for (let c = 0; c < this.columns.length; c++) {
      const t = this.columnTop(c);
      if (t && t.linkId === top.linkId) group.push({ col: c, bob: t, source: "column" });
    }
    return group;
  }

  groupFromRack(index) {
    const b = this.rack[index];
    if (!b) return [];
    if (!b.linkId) return [{ index, bob: b, source: "rack" }];
    const group = [];
    for (let i = 0; i < this.rackCap; i++) {
      const t = this.rack[i];
      if (t && t.linkId === b.linkId) group.push({ index: i, bob: t, source: "rack" });
    }
    return group;
  }

  _pushUndo() {
    this.undoStack.push(this._capture());
    if (this.undoStack.length > 20) this.undoStack.shift();
  }

  _revealAfterRemove(col) {
    const stack = this.columns[col];
    if (!stack || !stack[0]) return;
    const next = stack[0];
    if (next.mystery && !next.revealed) {
      next.revealed = true;
      this.reveals.push({ col, id: next.id, t: 0 });
      this.emit("reveal", { col, color: next.color, id: next.id });
    } else {
      next.revealed = true;
    }
  }

  tapColumn(col, fromPos) {
    if (this.won || this.stuck) return { ok: false, reason: "locked" };
    if (this._ignorePlusIfPending()) return { ok: false, reason: "failed" };
    const group = this.groupFromColumn(col);
    if (!group.length) return { ok: false, reason: "empty" };
    // A linked group only leaves when every member is a current column top.
    const top = this.columnTop(col);
    if (top && top.linkId) {
      let members = 0;
      for (const stack of this.columns) {
        for (const b of stack) if (b.linkId === top.linkId) members++;
      }
      if (group.length < members) return { ok: false, reason: "link-buried" };
    }
    if (this.freePlaces() < group.length) {
      this.emit("shake", { target: "column", col });
      return { ok: false, reason: "track-full" };
    }
    this._pushUndo();
    const packed = group.map((g) => packBobbin(g.bob));
    for (const g of group) {
      this.columns[g.col].shift();
      this._revealAfterRemove(g.col);
    }
    const start = fromPos || this._pos("column", col);
    this._startFlight(packed, start, this._pos("gate"), "to-gate");
    this.emit("send", { from: "column", n: packed.length, color: packed[0].color });
    return { ok: true, reason: "to-gate", n: packed.length };
  }

  tapRack(index, fromPos) {
    if (this.won || this.stuck) return { ok: false, reason: "locked" };
    if (this._ignorePlusIfPending()) return { ok: false, reason: "failed" };
    const group = this.groupFromRack(index);
    if (!group.length) return { ok: false, reason: "empty" };
    if (this.freePlaces() < group.length) {
      this.emit("shake", { target: "rack", index });
      return { ok: false, reason: "track-full" };
    }
    this._pushUndo();
    const packed = group.map((g) => packBobbin(g.bob));
    for (const g of group) this.rack[g.index] = null;
    const start = fromPos || this._pos("rack", index);
    this._startFlight(packed, start, this._pos("gate"), "to-gate");
    this.rackSends += 1;
    this.emit("send", { from: "rack", n: packed.length, color: packed[0].color });
    return { ok: true, reason: "to-gate", n: packed.length };
  }

  rackAboutToOverflow() {
    return this.rackFreeCount() <= 1 || this.plusOffered || this.pendingReturn.length > 0;
  }

  canPlusOne() {
    if (this.won || this.stuck || this.plusUsed) return false;
    return this.plusOffered || this.rackUsedCount() >= this.rackCap - 1 || this.pendingReturn.length > 0;
  }

  plusOne() {
    if (!this.canPlusOne()) return { ok: false };
    this.plusUsed = true;
    this.plusOffered = false;
    this.rackCap = RACK_CAP + 1;
    while (this.rack.length < this.rackCap) this.rack.push(null);
    if (this.pendingReturn.length && this.rackFreeCount() >= this.pendingReturn.length) {
      const g = this.pendingReturn.splice(0, this.pendingReturn.length);
      this._seatInRack(g);
    }
    this.emit("plus");
    return { ok: true };
  }

  _offerPlus() {
    if (this.plusUsed || this.plusOffered || this.won || this.stuck) return;
    this.plusOffered = true;
    this.emit("plus-offer");
  }

  _fail(reason) {
    if (this.won || this.stuck) return;
    this.stuck = true;
    this.failReason = reason || "rack-full";
    this.emit("failed", { reason: this.failReason });
    this.emit("stuck", { reason: this.failReason });
  }

  _rackOverflow(reason) {
    // Offer the one-off +1 and hold the leftover. Fail only once the
    // lifeline has already been used, or if the player ignores it and
    // sends another bobbin (see _ignorePlusIfPending).
    if (!this.plusUsed) {
      this._offerPlus();
      return;
    }
    this._fail(reason);
  }

  _ignorePlusIfPending() {
    if (this.plusOffered && !this.plusUsed && this.pendingReturn.length) {
      this._fail("rack-full-return");
      return true;
    }
    return false;
  }

  canUndo() {
    return this.undoStack.length > 0 && (this.stuck || this.undosLeft > 0) && !this.won;
  }

  undo() {
    if (!this.undoStack.length || this.won) return { ok: false };
    // Stuck undo is always available as the escape hatch.
    if (!this.stuck) {
      if (this.undosLeft <= 0) return { ok: false };
      this.undosLeft -= 1;
      this.undosUsed += 1;
    } else {
      // Still counts as used if budget remains, but works even at 0.
      if (this.undosLeft > 0) {
        this.undosLeft -= 1;
        this.undosUsed += 1;
      }
    }
    const snap = this.undoStack.pop();
    this._restore(snap, { keepUndo: true });
    this.stuck = false;
    this.pendingReturn = [];
    this.emit("undo");
    return { ok: true };
  }

  retryLevel() {
    this.loadLevel(this.levelIndex);
    this.emit("retry");
  }

  _idle() {
    return this.track.length === 0
      && this.gateHold.length === 0
      && this.flights.length === 0
      && this.pendingReturn.length === 0
      && this.stitches.length === 0;
  }

  hasHelpfulMove() {
    if (this.freePlaces() <= 0) return false;
    const exp = this.exposedColors();
    for (let c = 0; c < this.columns.length; c++) {
      const group = this.groupFromColumn(c);
      if (!group.length) continue;
      const top = this.columnTop(c);
      if (top && top.linkId) {
        let members = 0;
        for (const stack of this.columns) for (const b of stack) if (b.linkId === top.linkId) members++;
        if (group.length < members) continue;
        if (group.length > this.freePlaces()) continue;
      }
      if (group.some((g) => exp.has(g.bob.color))) return true;
    }
    for (let i = 0; i < this.rackCap; i++) {
      const group = this.groupFromRack(i);
      if (!group.length) continue;
      if (group.length > this.freePlaces()) continue;
      if (group.some((g) => exp.has(g.bob.color))) return true;
    }
    // A reveal is helpful only if the rack can park a wasted lap.
    if (this.rackFreeCount() > 0) {
      for (const col of this.columns) {
        if (col.length > 1) return true;
      }
    }
    return false;
  }

  _checkStuck() {
    if (this.stuck || this.won) return;
    if (!this._idle()) return;
    const rackFull = this.rackFreeCount() <= 0;
    if (rackFull && !this.hasHelpfulMove()) {
      if (!this.plusUsed) {
        this._offerPlus();
        return;
      }
      this._fail("no-move");
    }
  }

  _checkWin() {
    if (this.won) return;
    const left = Object.values(this.remaining).reduce((a, b) => a + b, 0);
    if (left > 0) return;
    // Wait for the last pulled threads to wind into the bobbins.
    if (this.stitches.length) return;
    this.stitches = [];
    this.flights = [];
    this.gateHold = [];
    this.pendingReturn = [];
    this.stuck = false;
    this.won = true;
    const time = this.elapsed;
    let stars = 1;
    if (!this.plusUsed && this.rackSends <= 2) stars = 3;
    else if (!this.plusUsed || this.rackSends <= 5) stars = 2;
    this.winStats = {
      stars,
      time,
      plusUsed: !!this.plusUsed,
      rackSends: this.rackSends,
      rackReturns: this.rackReturns,
      level: this.levelIndex,
    };
    this.emit("win", this.winStats);
  }

  nextLevel() {
    this.loadLevel(this.levelIndex + 1);
  }

  toggleBoost() {
    this.boost = !this.boost;
    return this.boost;
  }

  _flushFlights() {
    for (const f of this.flights) {
      const group = f.group || [packBobbin(f)];
      if (f.kind === "to-gate") this.gateHold.push(...group);
      else if (f.kind === "to-rack") this._seatInRack(group);
    }
    this.flights = [];
    this._tryEnterGate();
  }

  _capture() {
    return {
      columns: deepClone(this.columns),
      rack: deepClone(this.rack),
      rackCap: this.rackCap,
      plusUsed: this.plusUsed,
      track: deepClone(this.track),
      remaining: { ...this.remaining },
      colors: this.colors && this.colors.slice(),
      picture: this.picture
        ? {
            w: this.picture.w,
            h: this.picture.h,
            color: deepClone(this.picture.color),
            filled: deepClone(this.picture.filled),
          }
        : null,
      gateHold: deepClone(this.gateHold),
      pendingReturn: deepClone(this.pendingReturn),
      won: this.won,
      stuck: this.stuck,
      winStats: this.winStats ? { ...this.winStats } : null,
      elapsed: this.elapsed,
      startedAt: this.startedAt,
      rackSends: this.rackSends,
      rackReturns: this.rackReturns,
      undosLeft: this.undosLeft,
      undosUsed: this.undosUsed,
      levelIndex: this.levelIndex,
      levelName: this.level && this.level.name,
      boost: this.boost,
      sound: this.sound,
    };
  }

  _restore(data, { keepUndo } = {}) {
    this.columns = deepClone(data.columns || []);
    this.rackCap = data.rackCap || RACK_CAP;
    this.rack = deepClone(data.rack || []);
    while (this.rack.length < this.rackCap) this.rack.push(null);
    if (this.rack.length > this.rackCap) this.rack.length = this.rackCap;
    this.plusUsed = !!data.plusUsed;
    this.track = deepClone(data.track || []);
    this.gateHold = deepClone(data.gateHold || []);
    this.pendingReturn = deepClone(data.pendingReturn || []);
    this.flights = [];
    this.stitches = [];
    this.particles = [];
    this.reveals = [];
    if (data.picture) {
      this.picture = {
        w: data.picture.w,
        h: data.picture.h,
        color: deepClone(data.picture.color),
        filled: deepClone(data.picture.filled),
        reserved: data.picture.color.map((row) => row.map(() => false)),
      };
    }
    this.remaining = { ...(data.remaining || {}) };
    // Old paint-on saves stored an empty hoop with a full remaining count.
    // Collect-mode starts (and those saves) should show a fully stitched picture.
    if (this.picture && !this.won) {
      const anyFilled = this.picture.filled.flat().some(Boolean);
      const left = Object.values(this.remaining).reduce((a, b) => a + b, 0);
      const total = this.picture.color.flat().filter(Boolean).length;
      if (!anyFilled && left === total && total > 0) {
        this.picture.filled = this.picture.color.map((row) => row.map((ch) => !!ch));
      }
    }
    this.colors = data.colors || this.neededColors();
    this.won = !!data.won;
    this.stuck = !!data.stuck;
    this.winStats = data.winStats || null;
    this.elapsed = data.elapsed || 0;
    this.startedAt = data.startedAt || Date.now();
    this.rackSends = data.rackSends || 0;
    this.rackReturns = data.rackReturns || 0;
    if (!keepUndo) {
      this.undosLeft = 0;
      this.undosUsed = data.undosUsed || 0;
      this.undoStack = [];
    }
    this.levelIndex = data.levelIndex || this.levelIndex;
    this.level = this.level || { name: data.levelName || `Level ${this.levelIndex + 1}` };
    if (data.levelName) this.level.name = data.levelName;
    this.boost = !!data.boost;
    this.sound = data.sound !== false;
  }

  serialize() {
    this._flushFlights();
    const data = this._capture();
    data.idSeed = nextId() + 100;
    return data;
  }

  deserialize(data) {
    if (!data) return false;
    this.sound = data.sound !== false;
    this.boost = !!data.boost;
    this.levelIndex = data.levelIndex || 0;
    if (data.idSeed) setIdSeed(data.idSeed);
    if (data.picture && data.columns) {
      this.resetRuntime();
      this._restore(data);
      return true;
    }
    this.loadLevel(this.levelIndex);
    return true;
  }
}

/** Bounding box of coloured cells, used so the visible art fills the track. */
export function pictureContentBox(pic) {
  if (!pic) return { c0: 0, r0: 0, w: 1, h: 1 };
  const grid = pic.color || pic.pixels;
  let r0 = pic.h, r1 = -1, c0 = pic.w, c1 = -1;
  for (let r = 0; r < pic.h; r++) {
    for (let c = 0; c < pic.w; c++) {
      if (grid && grid[r] && grid[r][c]) {
        if (r < r0) r0 = r;
        if (r > r1) r1 = r;
        if (c < c0) c0 = c;
        if (c > c1) c1 = c;
      }
    }
  }
  if (r1 < 0) return { c0: 0, r0: 0, w: pic.w, h: pic.h };
  return { c0, r0, w: c1 - c0 + 1, h: r1 - r0 + 1 };
}

export function computeLayout(canvasW, canvasH, picW, picH, content) {
  const scale = canvasW / 390;
  const meterW = 40 * scale;
  const padL = 8 * scale;
  const padT = 20 * scale;
  const padR = 16 * scale;
  const padB = 30 * scale;
  const trackStroke = 26 * scale;
  const loop = {
    x: padL + meterW + 8 * scale,
    y: padT,
    w: canvasW - padL - meterW - 8 * scale - padR,
    h: canvasH - padT - padB,
    r: 0,
  };
  loop.r = Math.min(44 * scale, loop.w * 0.16, loop.h * 0.16);
  // Bobbins are centred on the path, so the inner art only needs to clear
  // the bobbin radius plus a small gap — not the corner radius.
  const innerPad = 29 * scale + 8 * scale;
  const innerW = Math.max(8, loop.w - innerPad * 2);
  const innerH = Math.max(8, loop.h - innerPad * 2);
  const box = (content && content.w && content.h)
    ? content
    : { c0: 0, r0: 0, w: picW, h: picH };
  const cell = Math.min(innerW / box.w, innerH / box.h);
  const picX = loop.x + (loop.w - cell * box.w) / 2 - box.c0 * cell;
  const picY = loop.y + (loop.h - cell * box.h) / 2 - box.r0 * cell;
  return { canvasW, canvasH, meterW, pad: padT, padL, padT, padR, padB, trackStroke, loop, cell, picX, picY, picW, picH, scale, content: box };
}
