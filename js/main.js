import { Game, computeLayout } from "./engine.js";
import { loadSave, writeSave, clearSave } from "./storage.js";
import { START_COINS } from "./config.js";
import { setSoundEnabled, stitchTick, mergePop, whoosh, winChime } from "./audio.js";
import { resizeCanvas, drawFrame } from "./render.js";
import { fitGame, bindUI, renderChrome, flashMerge, shakeQueue, attachPositions, renderFlights } from "./ui.js";

const canvas = document.getElementById("stage");
const ctx = canvas.getContext("2d");
const game = new Game();

function layoutNow() {
  fitGame();
  const { w, h } = resizeCanvas(canvas);
  if (game.picture) {
    game.setLayout(computeLayout(w, h, game.picture.w, game.picture.h));
  }
}

function persist() {
  writeSave(game.serialize());
}

function startLevel(index, { fromSave } = {}) {
  if (!fromSave) game.loadLevel(index, { preserveCoins: index !== 0 });
  layoutNow();
  renderChrome(game);
  persist();
}

function resetProgress() {
  clearSave();
  game.coins = START_COINS;
  game.boost = false;
  game.giftUntil = 0;
  game.sound = true;
  setSoundEnabled(true);
  startLevel(0);
}

const saved = loadSave();
if (saved) {
  game.deserialize(saved);
  setSoundEnabled(game.sound);
  layoutNow();
  renderChrome(game);
} else {
  startLevel(0);
}

attachPositions(game);
bindUI(game, {
  onChange(relayout) {
    if (relayout) layoutNow();
    renderChrome(game);
    persist();
  },
  onReset: resetProgress,
  flashMerge,
  shakeQueue,
});

["resize", "load"].forEach((ev) => window.addEventListener(ev, () => { layoutNow(); renderChrome(game); }));
document.fonts?.ready?.then(() => { layoutNow(); renderChrome(game); });
setTimeout(() => { layoutNow(); renderChrome(game); }, 60);
setTimeout(() => { layoutNow(); renderChrome(game); }, 300);
window.addEventListener("resize", () => { layoutNow(); renderChrome(game); });
window.addEventListener("orientationchange", () => setTimeout(() => { layoutNow(); renderChrome(game); }, 80));

let last = performance.now();
let accSave = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.tick(dt);
  const ev = game.drainEvents();
  let dirty = false;
  for (const e of ev) {
    if (e.type === "fire") stitchTick();
    else if (e.type === "merge") mergePop();
    else if (e.type === "launch" || e.type === "spawn" || e.type === "gift") whoosh();
    else if (e.type === "win") { winChime(); dirty = true; }
    else if (e.type === "pop" || e.type === "return" || e.type === "level") dirty = true;
  }
  if (dirty || ev.some((e) => e.type === "fire" || e.type === "queue")) renderChrome(game);
  // Always refresh chrome counters at a modest rate
  if ((game.elapsed * 8 | 0) !== ((game.elapsed - dt) * 8 | 0)) renderChrome(game);

  // Keep canvas backing in sync if flex layout settled after first paint.
  const wrap = canvas.parentElement;
  if (wrap) {
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    const wantW = Math.round(wrap.clientWidth * dpr);
    const wantH = Math.round(wrap.clientHeight * dpr);
    if (wantW && wantH && (canvas.width !== wantW || canvas.height !== wantH)) {
      layoutNow();
    }
  }
  if (game.layout) drawFrame(ctx, game, now / 1000);
  renderFlights(game);
  accSave += dt;
  if (accSave > 1.5) { accSave = 0; persist(); }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}

/* ---- Playwright / debug hook ---- */
window.StitchLoop = {
  game,
  persist,
  reloadFromSave() {
    const data = loadSave();
    if (data) game.deserialize(data);
    layoutNow();
    renderChrome(game);
    return data;
  },
  jumpTo(index) {
    startLevel(index);
  },
  skipGiftCooldown() {
    game.giftUntil = 0;
    renderChrome(game);
  },
  forceCoins(n) {
    game.coins = n;
    renderChrome(game);
  },
  state() {
    return {
      level: game.levelIndex,
      name: game.level && game.level.name,
      coins: game.coins,
      boost: game.boost,
      sound: game.sound,
      won: game.won,
      winStats: game.winStats,
      remaining: { ...game.remaining },
      grid: game.grid.map((b) => (b ? { color: b.color, count: b.count, id: b.id } : null)),
      track: game.track.map((b) => ({ color: b.color, count: b.count, pos: b.pos, id: b.id })),
      queue: game.queue.map((b) => (b ? { color: b.color, count: b.count, id: b.id } : null)),
      filled: game.picture
        ? game.picture.filled.flat().filter(Boolean).length
        : 0,
      total: game.picture
        ? game.picture.color.flat().filter(Boolean).length
        : 0,
      giftMs: game.giftRemainingMs(),
      procedural: !!(game.level && game.level.procedural),
    };
  },
  deploy(index) { return game.tapGrid(index); },
  merge(from, to) { return game.dropGrid(from, to); },
  spawn() { return game.spawn(); },
  gift() { return game.gift(); },
  next() { game.nextLevel(); layoutNow(); renderChrome(game); persist(); },
};

document.addEventListener("visibilitychange", () => { if (document.hidden) persist(); });
