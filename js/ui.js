import { COLORS, SPAWN_COST, sizeBand } from "./config.js";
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
  $("btn-spawn").addEventListener("click", () => {
    const res = game.spawn();
    if (res.ok) audio.whoosh();
    hooks.onChange();
  });
  $("btn-gift").addEventListener("click", () => {
    const res = game.gift();
    if (res.ok) audio.whoosh();
    hooks.onChange();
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

  setupGridPointer(game, hooks);
  attachPositions(game);

  // Unlock audio on first interaction
  const unlock = () => { audio.unlock(); window.removeEventListener("pointerdown", unlock); };
  window.addEventListener("pointerdown", unlock, { passive: true });
}

function setupGridPointer(game, hooks) {
  const gridEl = document.getElementById("grid");
  const ghost = document.getElementById("drag-ghost");
  let start = null;
  let dragging = false;
  const THRESH = 10;

  const slotFromPoint = (x, y) => {
    const el = document.elementFromPoint(x, y);
    if (!el) return -1;
    const slot = el.closest(".grid-slot");
    if (!slot || !gridEl.contains(slot)) return -1;
    return Number(slot.dataset.index);
  };

  const clearDrag = () => {
    dragging = false;
    start = null;
    ghost.hidden = true;
    ghost.innerHTML = "";
    gridEl.querySelectorAll(".grid-slot").forEach((s) => s.classList.remove("dim"));
  };

  gridEl.addEventListener("pointerdown", (e) => {
    const slot = e.target.closest(".grid-slot");
    if (!slot) return;
    const index = Number(slot.dataset.index);
    if (!game.grid[index] || game.won) return;
    e.preventDefault();
    slot.setPointerCapture?.(e.pointerId);
    start = { index, x: e.clientX, y: e.clientY };
    dragging = false;
  });

  gridEl.addEventListener("pointermove", (e) => {
    if (!start) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (!dragging && Math.hypot(dx, dy) > THRESH) {
      dragging = true;
      const bob = game.grid[start.index];
      ghost.innerHTML = bobbinHTML(bob);
      ghost.hidden = false;
      gridEl.querySelectorAll(".grid-slot").forEach((s, i) => {
        if (i === start.index) s.classList.add("dim");
      });
    }
    if (dragging) {
      ghost.style.left = e.clientX + "px";
      ghost.style.top = e.clientY + "px";
    }
  });

  const finish = (e) => {
    if (!start) return;
    const from = start.index;
    if (dragging) {
      const to = slotFromPoint(e.clientX, e.clientY);
      const res = game.dropGrid(from, to);
      if (res.reason === "merge") {
        audio.mergePop();
        hooks.flashMerge(res.index);
      }
    } else {
      const res = game.tapGrid(from, game.posOf ? game.posOf("grid", from) : null);
      if (res.reason === "queue-full") {
        audio.shakeClick();
        hooks.shakeQueue();
      } else if (res.ok) {
        audio.whoosh();
      }
    }
    clearDrag();
    hooks.onChange();
  };

  gridEl.addEventListener("pointerup", finish);
  gridEl.addEventListener("pointercancel", () => clearDrag());
}

export function renderChrome(game) {
  const $ = (id) => document.getElementById(id);
  $("level-pill").textContent = `Level ${game.levelIndex + 1}`;
  $("btn-boost").classList.toggle("on", !!game.boost);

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

  $("coin-balance").innerHTML = `<span class="coin-ic"></span> ${game.coins}`;

  const spawn = $("btn-spawn");
  spawn.disabled = !game.canSpawn();

  const gift = $("btn-gift");
  const remain = game.giftRemainingMs();
  const can = game.canGift();
  gift.disabled = !can;
  gift.classList.toggle("cooling", remain > 0);
  $("gift-label").textContent = remain > 0 ? `${Math.ceil(remain / 1000)}s` : "+1";

  $("btn-sound").classList.toggle("on", game.sound);
  $("btn-sound").textContent = game.sound ? "On" : "Off";

  renderQueue(game);
  renderGrid(game);
  renderWin(game);
}

function renderQueue(game) {
  const el = document.getElementById("queue");
  const slots = [];
  for (let i = 0; i < 5; i++) {
    const b = (game.queue && game.queue[i]) || null;
    const ready = b && !b.incoming;
    const tag = i === 0 && ready ? `<span class="slot-next-tag">NEXT</span>` : "";
    slots.push(`<div class="slot" data-index="${i}">${tag}${ready ? bobbinHTML(b) : ""}</div>`);
  }
  el.innerHTML = slots.join("");
}

function renderGrid(game) {
  const el = document.getElementById("grid");
  if (el.childElementCount !== 15) {
    el.innerHTML = game.grid.map((_, i) => `<div class="grid-slot" data-index="${i}"></div>`).join("");
  }
  const slots = el.querySelectorAll(".grid-slot");
  game.grid.forEach((b, i) => {
    const cur = slots[i].querySelector(".bobbin");
    const want = b ? String(b.id) : "";
    if ((cur && cur.dataset.id) === want && b && cur && cur.querySelector(".count").textContent === String(b.count)
        && cur.classList.contains(b.color) && cur.classList.contains("s" + sizeBand(b.count))) {
      return;
    }
    slots[i].innerHTML = b ? bobbinHTML(b) : "";
  });
}

function renderWin(game) {
  const overlay = document.getElementById("win-overlay");
  if (!game.won) {
    overlay.classList.add("hidden");
    return;
  }
  overlay.classList.remove("hidden");
  const s = game.winStats || { stars: 1, coins: 0, level: game.levelIndex };
  document.getElementById("win-title").innerHTML = `Level ${s.level + 1}<br>Complete!`;
  document.getElementById("win-stars").innerHTML = [1, 2, 3].map((n) => {
    const on = n <= s.stars;
    const fill = on ? "#FFD056" : "rgba(255,255,255,0.12)";
    const stroke = on ? "#FFF3C0" : "rgba(255,255,255,0.2)";
    return `<svg width="36" height="36" viewBox="0 0 24 24"><path d="M12 2.4 l2.7 6.2 6.8.6-5.2 4.6 1.6 6.6L12 16.9 5.9 20.4l1.6-6.6L2.3 9.2l6.8-.6z" fill="${fill}" stroke="${stroke}" stroke-width="0.8"/></svg>`;
  }).join("");
  document.getElementById("win-coins").innerHTML = `<span class="coin-ic"></span> +${s.coins}`;
}

export function flashMerge(index) {
  const slot = document.querySelector(`.grid-slot[data-index="${index}"]`);
  if (!slot) return;
  const flash = document.createElement("div");
  flash.className = "merge-flash";
  slot.appendChild(flash);
  setTimeout(() => flash.remove(), 500);
}

export function shakeQueue() {
  const el = document.getElementById("queue");
  el.classList.remove("shake");
  void el.offsetWidth;
  el.classList.add("shake");
  setTimeout(() => el.classList.remove("shake"), 450);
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
    if (kind === "queue") return rel(document.querySelector(`#queue .slot[data-index="${index}"]`)) || { x: 80 + index * 60, y: 430 };
    if (kind === "grid") return rel(document.querySelector(`.grid-slot[data-index="${index}"]`)) || { x: 80, y: 600 };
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
    items.push({ id: f.id, color: f.color, count: f.count, x: p.x, y: p.y });
  }
  if (game.gateHold) {
    const p = game._pos("gate");
    items.push({ id: game.gateHold.id, color: game.gateHold.color, count: game.gateHold.count, x: p.x, y: p.y });
  }
  const have = new Set();
  for (const it of items) {
    have.add(String(it.id));
    let el = layer.querySelector(`[data-flight="${it.id}"]`);
    if (!el) {
      el = document.createElement("div");
      el.dataset.flight = String(it.id);
      el.className = "flight-bobbin";
      el.innerHTML = bobbinHTML({ id: it.id, color: it.color, count: it.count });
      layer.appendChild(el);
    } else {
      const c = el.querySelector(".count");
      if (c && c.textContent !== String(it.count)) {
        el.innerHTML = bobbinHTML({ id: it.id, color: it.color, count: it.count });
      }
    }
    el.style.left = it.x + "px";
    el.style.top = it.y + "px";
  }
  layer.querySelectorAll("[data-flight]").forEach((el) => {
    if (!have.has(el.dataset.flight)) el.remove();
  });
}
