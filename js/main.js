import { Game, computeLayout, pictureContentBox, setLevelBuilder } from "./engine.js";
import { buildSolvableLevel } from "./solver.js";
setLevelBuilder(buildSolvableLevel);
import { loadSave, writeSave, clearSave } from "./storage.js";
import { setSoundEnabled, stitchTick, whoosh, winChime, shakeClick, failSound } from "./audio.js";
import { resizeCanvas, drawFrame, drawGate } from "./render.js";
import { fitGame, bindUI, renderChrome, shakeEl, attachPositions, renderFlights } from "./ui.js";

const canvas = document.getElementById("stage");

function paintGateOverlay() {
  const overlay = document.getElementById("gate-layer");
  const stage = document.getElementById("stage");
  const wrap = document.getElementById("stage-wrap");
  const gameEl = document.getElementById("game");
  if (!overlay || !stage || !wrap || !gameEl || !game.layout || !game.path) {
    if (overlay) {
      const octx = overlay.getContext("2d");
      if (octx) octx.clearRect(0, 0, overlay.width, overlay.height);
    }
    return;
  }
  const wr = wrap.getBoundingClientRect();
  const gr = gameEl.getBoundingClientRect();
  const s = gr.width / 390 || 1;
  overlay.style.left = ((wr.left - gr.left) / s) + "px";
  overlay.style.top = ((wr.top - gr.top) / s) + "px";
  overlay.style.width = (wr.width / s) + "px";
  overlay.style.height = (wr.height / s) + "px";
  if (overlay.width !== stage.width || overlay.height !== stage.height) {
    overlay.width = stage.width;
    overlay.height = stage.height;
  }
  const octx = overlay.getContext("2d");
  octx.clearRect(0, 0, overlay.width, overlay.height);
  // Drawn above the flight layer so arriving bobbins pass under the tube.
  drawGate(octx, game);
}

const ctx = canvas.getContext("2d");
const game = new Game();

function layoutNow() {
  fitGame();
  const { w, h } = resizeCanvas(canvas);
  if (game.picture) {
    game.setLayout(computeLayout(w, h, game.picture.w, game.picture.h, pictureContentBox(game.picture)));
  }
}

function persist() {
  writeSave(game.serialize());
}

function startLevel(index) {
  game.loadLevel(index);
  layoutNow();
  renderChrome(game);
  persist();
}

function resetProgress() {
  clearSave();
  game.boost = false;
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
    else if (e.type === "send" || e.type === "plus" || e.type === "launch") whoosh();
    else if (e.type === "win") { winChime(); dirty = true; }
    else if (e.type === "failed" || e.type === "stuck") { failSound(); dirty = true; }
    else if (e.type === "plus-offer") dirty = true;
    else if (e.type === "pop" || e.type === "return" || e.type === "level" || e.type === "reveal" || e.type === "undo" || e.type === "retry") dirty = true;
    else if (e.type === "shake") dirty = true;
  }
  if (dirty || ev.some((e) => e.type === "fire" || e.type === "return")) renderChrome(game);
  if ((game.elapsed * 8 | 0) !== ((game.elapsed - dt) * 8 | 0)) renderChrome(game);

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
  paintGateOverlay();
  accSave += dt;
  if (accSave > 1.5) { accSave = 0; persist(); }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

if ("serviceWorker" in navigator) {
  // GitHub Pages caches sw.js for up to 10 minutes; skip the HTTP cache
  // and check for a new worker on load and whenever the app is opened again.
  // Reload only when replacing an already-active worker (home-screen / return visit).
  // A first visit has no controller, so claiming would otherwise bounce the page.
  let refreshing = false;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController || refreshing) return;
    refreshing = true;
    window.location.reload();
  });
  const register = () => navigator.serviceWorker
    .register("./sw.js", { updateViaCache: "none" })
    .then((reg) => {
      reg.update();
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") reg.update();
      });
    })
    .catch(() => {});
  register();
}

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
  state() {
    return {
      level: game.levelIndex,
      name: game.level && game.level.name,
      boost: game.boost,
      sound: game.sound,
      won: game.won,
      stuck: game.stuck,
      failReason: game.failReason,
      plusOffered: !!game.plusOffered,
      winStats: game.winStats,
      remaining: { ...game.remaining },
      columns: (game.columns || []).map((col) => col.map((b) => ({
        color: b.color, count: b.count, id: b.id, linkId: b.linkId || null,
        mystery: !!b.mystery, revealed: !!b.revealed,
      }))),
      rack: game.rack.map((b) => (b ? { color: b.color, count: b.count, id: b.id, linkId: b.linkId || null } : null)),
      rackCap: game.rackCap,
      plusUsed: game.plusUsed,
      track: game.track.map((b) => ({ color: b.color, count: b.count, pos: b.pos, id: b.id, linkId: b.linkId || null, lapDone: !!b.lapDone })),
      free: game.freePlaces(),
      occupied: game.trackOccupied(),
      filled: game.picture ? game.picture.filled.flat().filter(Boolean).length : 0,
      total: game.picture ? game.picture.color.flat().filter(Boolean).length : 0,
      undosLeft: game.undosLeft,
      undosUsed: game.undosUsed,
      rackSends: game.rackSends,
      procedural: !!(game.level && game.level.procedural),
    };
  },
  tapColumn(i) { return game.tapColumn(i, game.posOf ? game.posOf("column", i) : null); },
  tapRack(i) { return game.tapRack(i, game.posOf ? game.posOf("rack", i) : null); },
  plusOne() { return game.plusOne(); },
  undo() { return game.undo(); },
  retry() { game.retryLevel(); layoutNow(); renderChrome(game); persist(); },
  next() { game.nextLevel(); layoutNow(); renderChrome(game); persist(); },
};

document.addEventListener("visibilitychange", () => { if (document.hidden) persist(); });
