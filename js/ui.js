import { COLORS, sizeBand, APP_VERSION } from "./config.js";
import { bobbinHTML } from "./render.js";
import * as audio from "./audio.js";

export function fitGame() {
  const shell = document.getElementById("shell");
  const gameEl = document.getElementById("game");
  const w = shell.clientWidth;
  const h = shell.clientHeight;
  const s = Math.min(w / 390, h / 844);
  gameEl.style.transform = `scale(${s})`;
}

export function bindUI(game, hooks) {
  const $ = (id) => document.getElementById(id);

  $("btn-boost").addEventListener("click", () => {
    game.toggleBoost();
    hooks.onChange();
  });
  $("btn-plus").addEventListener("click", () => {
    const res = game.plusOne();
    if (res.ok) audio.whoosh();
    hooks.onChange();
  });
  $("btn-undo").addEventListener("click", () => {
    const res = game.undo();
    if (res.ok) audio.shakeClick();
    hooks.onChange(true);
  });
  $("btn-stuck-undo").addEventListener("click", () => {
    const res = game.undo();
    if (res.ok) audio.shakeClick();
    hooks.onChange(true);
  });
  $("btn-stuck-retry").addEventListener("click", () => {
    game.retryLevel();
    hooks.onChange(true);
  });
  $("btn-settings").addEventListener("click", () => {
    $("settings-overlay").classList.remove("hidden");
  });
  $("btn-close-settings").addEventListener("click", () => {
    $("settings-overlay").classList.add("hidden");
    $("confirm-reset").classList.add("hidden");
  });
  $("btn-sound").addEventListener("click", () => {
    game.sound = !game.sound;
    audio.setSoundEnabled(game.sound);
    hooks.onChange();
  });
  $("btn-reset").addEventListener("click", () => {
    $("confirm-reset").classList.remove("hidden");
  });
  $("confirm-no").addEventListener("click", () => {
    $("confirm-reset").classList.add("hidden");
  });
  $("confirm-yes").addEventListener("click", () => {
    $("confirm-reset").classList.add("hidden");
    $("settings-overlay").classList.add("hidden");
    hooks.onReset();
  });
  $("btn-next").addEventListener("click", () => {
    game.nextLevel();
    hooks.onChange(true);
  });

  setupTaps(game, hooks);
  attachPositions(game);

  const unlock = () => { audio.unlock(); window.removeEventListener("pointerdown", unlock); };
  window.addEventListener("pointerdown", unlock, { passive: true });
}

function setupTaps(game, hooks) {
  const supply = document.getElementById("supply");
  const rack = document.getElementById("rack");

  supply.addEventListener("pointerup", (e) => {
    const colEl = e.target.closest(".column");
    if (!colEl || game.won || game.stuck) return;
    const col = Number(colEl.dataset.col);
    const res = game.tapColumn(col, game.posOf ? game.posOf("column", col) : null);
    if (res.reason === "track-full" || res.reason === "link-buried") {
      audio.shakeClick();
      shakeEl(colEl);
      if (res.reason === "track-full") shakeEl(document.getElementById("rack-wrap"));
    } else if (res.ok) {
      audio.whoosh();
    }
    hooks.onChange();
  });

  rack.addEventListener("pointerup", (e) => {
    const slot = e.target.closest(".slot");
    if (!slot || game.won || game.stuck) return;
    const index = Number(slot.dataset.index);
    if (!game.rack[index]) return;
    const res = game.tapRack(index, game.posOf ? game.posOf("rack", index) : null);
    if (res.reason === "track-full") {
      audio.shakeClick();
      shakeEl(slot);
      shakeEl(document.getElementById("rack-wrap"));
    } else if (res.ok) {
      audio.whoosh();
    }
    hooks.onChange();
  });
}

export function shakeEl(el) {
  if (!el) return;
  el.classList.remove("shake");
  void el.offsetWidth;
  el.classList.add("shake");
  setTimeout(() => el.classList.remove("shake"), 450);
}

export function renderChrome(game) {
  const $ = (id) => document.getElementById(id);
  $("level-pill").textContent = `Level ${game.levelIndex + 1}`;
  $("btn-boost").classList.toggle("on", !!game.boost);
  const tip = $("level-tip");
  if (tip) tip.classList.toggle("hidden", game.levelIndex !== 0 || game.won);
  const ver = $("app-version");
  if (ver) ver.textContent = APP_VERSION;

  const targets = $("targets");
  const colors = game.colors || game.neededColors();
  targets.innerHTML = colors.map((c) => {
    const pal = COLORS[c];
    const n = game.remaining[c] || 0;
    return `<div class="target" data-color="${c}">
      <span class="swatch" style="background:${pal.hex}"></span>
      <span class="num">${n}</span>
    </div>`;
  }).join("");

  const plus = $("btn-plus");
  const canPlus = game.canPlusOne();
  plus.disabled = !canPlus;
  plus.classList.toggle("used", !!game.plusUsed);
  $("plus-label").textContent = game.plusUsed ? "used" : "slot";

  $("btn-undo").disabled = !game.canUndo() && !game.stuck;
  $("undo-left").textContent = String(game.undosLeft);
  $("btn-sound").classList.toggle("on", game.sound);
  $("btn-sound").textContent = game.sound ? "On" : "Off";

  renderRack(game);
  renderSupply(game);
  renderWin(game);
  renderStuck(game);
}

function renderRack(game) {
  const el = document.getElementById("rack");
  const cap = game.rackCap || 5;
  const slots = [];
  for (let i = 0; i < cap; i++) {
    const b = game.rack[i] || null;
    const tight = cap - game.rackUsedCount() <= 1 && !b;
    slots.push(`<div class="slot${tight ? " tight" : ""}" data-index="${i}">${b ? bobbinHTML(b) : ""}</div>`);
  }
  el.innerHTML = slots.join("");
  drawLinkBars(el, "slot");
}

function stackHTML(col, colIndex, reveals) {
  const depth = col.length;
  const peek = col.slice(0, Math.min(6, depth));
  const hidden = Math.max(0, depth - peek.length);
  // Render back-to-front so the top sits last (highest).
  const layers = [];
  for (let i = peek.length - 1; i >= 0; i--) {
    const b = peek[i];
    const isTop = i === 0;
    const cls = isTop ? "top" : "peek";
    const reveal = isTop && reveals.has(b.id) ? " revealing" : "";
    layers.push(`<div class="stack-item ${cls}${reveal}" data-depth="${i}">${bobbinHTML(b)}</div>`);
  }
  const badge = depth > 1 ? `<span class="depth-badge">${depth}</span>` : "";
  return `<div class="column" data-col="${colIndex}" data-depth="${depth}">
    <div class="stack">${layers.join("")}</div>
    ${badge}
  </div>`;
}

function renderSupply(game) {
  const el = document.getElementById("supply");
  const cols = game.columns || [];
  const reveals = new Set((game.reveals || []).map((r) => r.id));
  el.dataset.cols = String(cols.length);
  el.innerHTML = cols.map((col, i) => stackHTML(col, i, reveals)).join("");
  drawLinkBars(el, "column");
}

function drawLinkBars(root, kind) {
  // CSS bars between adjacent linked tops / rack bobbins
  const nodes = [...root.querySelectorAll(kind === "column" ? ".column .stack-item.top .bobbin" : ".slot .bobbin")];
  const byLink = new Map();
  for (const n of nodes) {
    const id = n.dataset.link;
    if (!id) continue;
    if (!byLink.has(id)) byLink.set(id, []);
    byLink.get(id).push(n);
  }
  for (const group of byLink.values()) {
    if (group.length < 2) continue;
    const rects = group.map((n) => n.getBoundingClientRect());
    const rootR = root.getBoundingClientRect();
    // sort left to right
    const pts = rects.map((r, i) => ({ i, x: r.left + r.width / 2 - rootR.left, y: r.top + r.height / 2 - rootR.top }))
      .sort((a, b) => a.x - b.x);
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const bar = document.createElement("div");
      bar.className = "link-bar";
      const x = a.x, y = (a.y + b.y) / 2, w = b.x - a.x;
      bar.style.left = x + "px";
      bar.style.top = (y - 3) + "px";
      bar.style.width = Math.max(8, w) + "px";
      root.appendChild(bar);
    }
  }
}

function renderWin(game) {
  const overlay = document.getElementById("win-overlay");
  if (!game.won) {
    overlay.classList.add("hidden");
    return;
  }
  overlay.classList.remove("hidden");
  const s = game.winStats || { stars: 1, level: game.levelIndex, undos: 0, rackSends: 0 };
  document.getElementById("win-title").innerHTML = `Level ${s.level + 1}<br>Cleared!`;
  const copy = document.getElementById("win-copy");
  if (copy) copy.textContent = "You pulled every colour off the picture.";
  document.getElementById("win-stars").innerHTML = [1, 2, 3].map((n) => {
    const on = n <= s.stars;
    const fill = on ? "#FFD056" : "rgba(255,255,255,0.12)";
    const stroke = on ? "#FFF3C0" : "rgba(255,255,255,0.2)";
    return `<svg width="36" height="36" viewBox="0 0 24 24"><path d="M12 2.4 l2.7 6.2 6.8.6-5.2 4.6 1.6 6.6L12 16.9 5.9 20.4l1.6-6.6L2.3 9.2l6.8-.6z" fill="${fill}" stroke="${stroke}" stroke-width="0.8"/></svg>`;
  }).join("");
  const u = s.undos || 0;
  const r = s.rackSends || 0;
  document.getElementById("win-stats").textContent =
    `${u} undo${u === 1 ? "" : "s"} · rack used ${r} time${r === 1 ? "" : "s"}`;
}

function renderStuck(game) {
  const overlay = document.getElementById("stuck-overlay");
  if (!game.stuck || game.won) {
    overlay.classList.add("hidden");
    return;
  }
  overlay.classList.remove("hidden");
  const undoBtn = document.getElementById("btn-stuck-undo");
  undoBtn.disabled = game.undoStack.length === 0;
}

export function attachPositions(game) {
  const gameEl = document.getElementById("game");
  const rel = (el) => {
    if (!el || !gameEl) return null;
    const g = gameEl.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const s = g.width / 390 || 1;
    return {
      x: (r.left + r.width / 2 - g.left) / s,
      y: (r.top + r.height / 2 - g.top) / s,
    };
  };
  game.posOf = (kind, index = 0) => {
    if (kind === "gate") {
      const canvas = document.getElementById("stage");
      if (!canvas || !game.path) return { x: 56, y: 300 };
      const pt = game.path.at(game.path.entryDist);
      const cr = canvas.getBoundingClientRect();
      const g = gameEl.getBoundingClientRect();
      const s = g.width / 390 || 1;
      const x = cr.left + (pt.x / canvas.width) * cr.width;
      const y = cr.top + (pt.y / canvas.height) * cr.height;
      return { x: (x - g.left) / s, y: (y - g.top) / s };
    }
    if (kind === "rack") return rel(document.querySelector(`#rack .slot[data-index="${index}"]`)) || { x: 80 + index * 60, y: 430 };
    if (kind === "column") return rel(document.querySelector(`.column[data-col="${index}"] .stack-item.top`)) || { x: 80 + index * 70, y: 620 };
    return { x: 0, y: 0 };
  };
}

export function renderFlights(game) {
  const layer = document.getElementById("flight-layer");
  if (!layer) return;
  if (game.won) { layer.innerHTML = ""; return; }
  const items = [];
  for (const f of game.flights || []) {
    const p = game.flightPoint(f);
    const group = f.group || [{ id: f.id, color: f.color, count: f.count }];
    group.forEach((b, i) => {
      items.push({ id: b.id, color: b.color, count: b.count, x: p.x + i * 18, y: p.y, linkId: b.linkId });
    });
  }
  for (const b of game.gateHold || []) {
    const p = game._pos("gate");
    items.push({ id: b.id, color: b.color, count: b.count, x: p.x, y: p.y, linkId: b.linkId });
  }
  const have = new Set();
  for (const it of items) {
    have.add(String(it.id));
    let el = layer.querySelector(`[data-flight="${it.id}"]`);
    if (!el) {
      el = document.createElement("div");
      el.dataset.flight = String(it.id);
      el.className = "flight-bobbin";
      el.innerHTML = bobbinHTML({ id: it.id, color: it.color, count: it.count, linkId: it.linkId, revealed: true });
      layer.appendChild(el);
    } else {
      const c = el.querySelector(".count");
      if (c && c.textContent !== String(it.count)) {
        el.innerHTML = bobbinHTML({ id: it.id, color: it.color, count: it.count, linkId: it.linkId, revealed: true });
      }
    }
    el.style.left = it.x + "px";
    el.style.top = it.y + "px";
  }
  layer.querySelectorAll("[data-flight]").forEach((el) => {
    if (!have.has(el.dataset.flight)) el.remove();
  });
}

// Back-compat no-ops so older tests don't explode if imported
export function flashMerge() {}
export function shakeQueue() {
  shakeEl(document.getElementById("rack-wrap"));
}
