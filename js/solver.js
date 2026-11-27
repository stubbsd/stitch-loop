import { Game, computeLayout } from "./engine.js";
import { HANDMADE_COUNT } from "./config.js";
import { buildLevel } from "./levels.js";

export function makeGame(index, { fast = true, seed, level } = {}) {
  const g = new Game();
  if (level) {
    g.levelIndex = index;
    g.resetRuntime();
    g.level = level;
    g.picture = {
      w: level.w, h: level.h,
      color: level.pixels.map((row) => row.slice()),
      filled: level.pixels.map((row) => row.map((ch) => !!ch)),
      reserved: level.pixels.map((row) => row.map(() => false)),
    };
    g.remaining = { ...level.counts };
    g.colors = level.colorList.slice();
    g.columns = level.columns.map((col) => col.map((b) => ({ ...b })));
    g.startedAt = Date.now();
  } else {
    g.loadLevel(index);
  }
  g.setLayout(computeLayout(800, 800, g.picture.w, g.picture.h));
  g.boost = true;
  g.fastTravel = true;
  if (fast) {
    g.lapSec = 1.2;
    g.firePerSec = 48;
  }
  return g;
}

function legalColumnSends(game) {
  const out = [];
  const seen = new Set();
  for (let c = 0; c < game.columns.length; c++) {
    const group = game.groupFromColumn(c);
    if (!group.length) continue;
    const key = group.map((x) => x.bob.id).sort().join(",");
    if (seen.has(key)) continue;
    seen.add(key);
    const top = game.columnTop(c);
    if (top && top.linkId) {
      let members = 0;
      for (const stack of game.columns) for (const b of stack) if (b.linkId === top.linkId) members++;
      if (group.length < members) continue;
    }
    if (group.length > game.freePlaces()) continue;
    out.push({ kind: "column", index: c, group });
  }
  return out;
}

function legalRackSends(game) {
  const out = [];
  const seen = new Set();
  for (let i = 0; i < game.rackCap; i++) {
    const group = game.groupFromRack(i);
    if (!group.length) continue;
    const key = group.map((x) => x.bob.id).sort().join(",");
    if (seen.has(key)) continue;
    seen.add(key);
    if (group.length > game.freePlaces()) continue;
    out.push({ kind: "rack", index: i, group });
  }
  return out;
}

function scoreSend(game, send, exp) {
  const colors = send.group.map((g) => g.bob.color);
  const useful = colors.filter((c) => exp.has(c)).length;
  let score = useful * 100;
  const rem = colors.reduce((s, c) => s + Math.min(send.group.find((g) => g.bob.color === c).bob.count, game.remaining[c] || 0), 0);
  score += Math.min(40, rem);
  // Prefer not filling the last rack slots with a miss.
  if (!useful) {
    score -= 80;
    if (game.rackFreeCount() <= send.group.length) score -= 200;
    // Revealing a buried colour that is (or will be) needed
    if (send.kind === "column") {
      const stack = game.columns[send.index];
      const next = stack[1];
      if (next && (exp.has(next.color) || (game.remaining[next.color] || 0) > 0)) score += 30;
    }
  }
  // Linked mixed bag: still ok if any useful
  if (send.group.length > 1 && useful === 0) score -= 20;
  return score;
}

function pickSend(game) {
  if (game.freePlaces() <= 0) return null;
  const exp = game.exposedColors();
  const options = [...legalColumnSends(game), ...legalRackSends(game)];
  if (!options.length) return null;
  let best = null, bestScore = -Infinity;
  for (const s of options) {
    const sc = scoreSend(game, s, exp);
    if (sc > bestScore) { bestScore = sc; best = s; }
  }
  // Don't send a clearly useless bobbin if the track is already working
  // or if the rack is tight — wait instead, unless nothing is on the track.
  if (bestScore < 0 && (game.track.length > 0 || game.gateHold.length > 0)) return null;
  if (bestScore < -50 && game.rackFreeCount() <= 1) return null;
  return best;
}

function applySend(game, send) {
  if (!send) return { ok: false };
  if (send.kind === "column") return game.tapColumn(send.index);
  return game.tapRack(send.index);
}

/**
 * Play a level to completion or timeout using a greedy send policy
 * plus a short wait for laps to resolve.
 */
export function solveLevel(index, { maxSimSec = 240, dt = 1 / 20, fast = true, seed, level } = {}) {
  const g = makeGame(index, { fast, seed, level });
  let ticks = 0;
  const maxTicks = Math.ceil(maxSimSec / dt);
  let lastFire = 0;
  let lastSend = 0;
  let sends = 0;

  while (ticks < maxTicks && !g.won && !g.stuck) {
    // Decide ~8 times a second of sim time (or every tick if fast laps)
    if (ticks % 2 === 0) {
      const send = pickSend(g);
      if (send) {
        const r = applySend(g, send);
        if (r.ok) {
          sends++;
          lastSend = g.elapsed;
        }
      }
    }
    g.tick(dt);
    ticks++;
    const ev = g.drainEvents();
    if (ev.some((e) => e.type === "fire")) lastFire = g.elapsed;
    if (g.won) break;
    if (g.stuck) break;

    // If idle too long, force a send (even a reveal) before declaring fail.
    if (g._idle() && g.elapsed - lastSend > 0.6) {
      const send = pickSend(g);
      if (send) {
        const r = applySend(g, send);
        if (r.ok) { sends++; lastSend = g.elapsed; }
      } else if (g.elapsed - lastFire > 3) {
        break;
      }
    }
  }

  const left = Object.values(g.remaining).reduce((a, b) => a + b, 0);
  return {
    ok: !!g.won && left === 0,
    time: g.elapsed,
    ticks,
    sends,
    remaining: left,
    name: g.level && g.level.name,
    index,
    procedural: !!(g.level && g.level.procedural),
    stuck: !!g.stuck,
    reason: g.won ? "win" : g.stuck ? "stuck" : left ? "timeout" : "empty-but-no-win",
  };
}

export { pickSend, legalColumnSends, legalRackSends };

export function buildSolvableLevel(index, seed) {
  if (index < HANDMADE_COUNT) return buildLevel(index, seed);
  const base = seed == null ? (index + 1) * 9973 + 17 : seed;
  for (let t = 0; t < 24; t++) {
    const s = (base + t * 104729) >>> 0;
    const level = buildLevel(index, s);
    const r = solveLevel(index, { maxSimSec: 220, level });
    if (r.ok) return level;
  }
  return buildLevel(index, base);
}
