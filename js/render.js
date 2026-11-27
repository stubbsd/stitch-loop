import { COLORS, bobbinRadius, sizeBand } from "./config.js";

export function resizeCanvas(canvas) {
  const wrap = canvas.parentElement;
  const cssW = Math.max(1, wrap.clientWidth);
  const cssH = Math.max(1, wrap.clientHeight);
  const dpr = Math.min(2.5, window.devicePixelRatio || 1);
  canvas.style.width = cssW + "px";
  canvas.style.height = cssH + "px";
  const w = Math.round(cssW * dpr);
  const h = Math.round(cssH * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  return { cssW, cssH, dpr, w, h };
}

export function drawFrame(ctx, game, t) {
  const { canvasW: W, canvasH: H, loop, cell, picX, picY, picW, picH, meterW, trackStroke } = game.layout;
  ctx.save();
  ctx.clearRect(0, 0, W, H);

  // Stage plate
  roundRect(ctx, 0, 0, W, H, 18);
  ctx.fillStyle = "#0A1020";
  ctx.fill();

  drawTrack(ctx, game, t);
  drawMeter(ctx, game);
  drawPicture(ctx, game, t);
  if (!game.won) drawStitches(ctx, game);
  drawTrackBobbins(ctx, game);
  if (!game.won) drawParticles(ctx, game);
  if (game.won) drawWinGlow(ctx, game, t);

  ctx.restore();
}

function drawTrack(ctx, game) {
  const { loop, trackStroke } = game.layout;
  const { x, y, w, h, r } = loop;

  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // Outer shadow rail
  ctx.beginPath();
  rounded(ctx, x, y, w, h, r);
  ctx.strokeStyle = "rgba(0,0,0,0.45)";
  ctx.lineWidth = trackStroke + 8;
  ctx.stroke();

  // Main navy/blue rail
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, "#2A4A8C");
  grad.addColorStop(0.5, "#1A3268");
  grad.addColorStop(1, "#152850");
  ctx.beginPath();
  rounded(ctx, x, y, w, h, r);
  ctx.strokeStyle = grad;
  ctx.lineWidth = trackStroke;
  ctx.stroke();

  // Inner highlight
  ctx.beginPath();
  rounded(ctx, x, y, w, h, r);
  ctx.strokeStyle = "rgba(160, 200, 255, 0.35)";
  ctx.lineWidth = trackStroke - 10;
  ctx.stroke();

  // Groove
  ctx.beginPath();
  rounded(ctx, x, y, w, h, r);
  ctx.strokeStyle = "rgba(8, 14, 32, 0.55)";
  ctx.lineWidth = 8;
  ctx.stroke();

  // Entry highlight along the bottom rail, heading right (CCW).
  const s = game.layout.scale || 1;
  const entry = game.path.at(game.path.entryDist);
  const along = Math.min(64 * s, loop.w * 0.18);
  ctx.beginPath();
  ctx.moveTo(entry.x, entry.y);
  ctx.lineTo(entry.x + along, entry.y);
  ctx.strokeStyle = "#7EB0FF";
  ctx.lineWidth = trackStroke - 6 * s;
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(entry.x, entry.y);
  ctx.lineTo(entry.x + along, entry.y);
  ctx.strokeStyle = "rgba(255, 200, 80, 0.7)";
  ctx.lineWidth = 8 * s;
  ctx.stroke();

  ctx.restore();
}

export function drawGate(ctx, game) {
  if (!game.path || !game.layout) return;
  const { trackStroke, scale: s = 1 } = game.layout;
  const entry = game.path.at(game.path.entryDist);
  const post = 6 * s;
  const arm = 22 * s;
  const gap = trackStroke * 0.95;
  const gx = entry.x - post * 0.35;
  const topY = entry.y - gap / 2 - post;
  ctx.save();
  ctx.fillStyle = "#FFC94A";
  ctx.strokeStyle = "#C49200";
  ctx.lineWidth = 1.2 * s;
  // U-shaped entry gate, opening to the RIGHT. Drawn AFTER bobbins
  // so they pass under it like a tube.
  roundRect(ctx, gx, topY, arm, post, 2 * s);
  ctx.fill(); ctx.stroke();
  roundRect(ctx, gx, entry.y + gap / 2, arm, post, 2 * s);
  ctx.fill(); ctx.stroke();
  roundRect(ctx, gx, topY, post, gap + post * 2, 2 * s);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#FFE08A";
  ctx.beginPath();
  const ex = entry.x + 12 * s, ey = entry.y;
  ctx.moveTo(ex - 6 * s, ey - 7 * s);
  ctx.lineTo(ex + 8 * s, ey);
  ctx.lineTo(ex - 6 * s, ey + 7 * s);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawMeter(ctx, game) {
  const { loop, meterW, scale: s } = game.layout;
  const cap = 5;
  const free = game.freePlaces();
  const h = 108 * s;
  const w = 28 * s;
  const x = Math.max(6 * s, loop.x - meterW + 2 * s);
  const y = loop.y + loop.h - h - 6 * s;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fillStyle = "#10182C";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = "#9AABC8";
  ctx.font = `700 ${Math.max(8, 8.5 * s)}px Fredoka, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("FREE", x + w / 2, y + 11 * s);

  const inner = h - 42 * s;
  const filled = (free / cap) * inner;
  const bx = x + 4 * s, by = y + 22 * s + (inner - filled), bw = w - 8 * s;
  // empty trough
  roundRect(ctx, bx, y + 22 * s, bw, inner, 4 * s);
  ctx.fillStyle = "#0A1020";
  ctx.fill();
  if (free > 0) {
    const g = ctx.createLinearGradient(0, by, 0, by + Math.max(4 * s, filled));
    g.addColorStop(0, "#6AE0FF");
    g.addColorStop(1, "#3D8AFF");
    roundRect(ctx, bx, by, bw, Math.max(4 * s, filled), 4 * s);
    ctx.fillStyle = g;
    ctx.fill();
  }
  ctx.fillStyle = "#E8EEF8";
  ctx.font = `600 ${Math.max(10, 11 * s)}px Fredoka, sans-serif`;
  ctx.fillText(`${free}/${cap}`, x + w / 2, y + h - 12 * s);
}

function contentRect(game) {
  const { cell, picX, picY } = game.layout;
  const pic = game.picture;
  const box = (game.layout && game.layout.content) || { c0: 0, r0: 0, w: pic.w, h: pic.h };
  return {
    box,
    x: picX + box.c0 * cell,
    y: picY + box.r0 * cell,
    w: box.w * cell,
    h: box.h * cell,
  };
}

function drawPicture(ctx, game, t) {
  const { cell, picX, picY } = game.layout;
  const pic = game.picture;
  if (!pic) return;
  // Almost flush so neighbouring stitches read as one solid picture,
  // not a grid with gutters showing through.
  const gap = Math.max(0.15, cell * 0.012);
  const s = cell - gap;
  const glow = game.won ? 0.35 + Math.sin((t || 0) * 4) * 0.1 : 0;
  const plate = contentRect(game);

  if (game.won) {
    ctx.save();
    ctx.shadowColor = "rgba(255, 230, 140, 0.8)";
    ctx.shadowBlur = 28;
    roundRect(ctx, plate.x - 6, plate.y - 6, plate.w + 12, plate.h + 12, 10);
    ctx.fillStyle = "rgba(255, 230, 140, 0.12)";
    ctx.fill();
    ctx.restore();
  }

  // Plain dark plate — no empty grid behind the starting picture.
  roundRect(ctx, plate.x - 4, plate.y - 4, plate.w + 8, plate.h + 8, 8);
  ctx.fillStyle = "#10182C";
  ctx.fill();

  for (let r = 0; r < pic.h; r++) {
    for (let c = 0; c < pic.w; c++) {
      const x = picX + c * cell + gap / 2;
      const y = picY + r * cell + gap / 2;
      const color = pic.color[r][c];
      const filled = pic.filled[r][c];
      if (!color) continue; // never draw a grid through unfilled padding
      if (filled) {
        drawYarnPixel(ctx, x, y, s, COLORS[color], glow);
      } else {
        // Collected: clearly empty recessed cell.
        const rr = Math.max(1, s * 0.12);
        roundRect(ctx, x, y, s, s, rr);
        ctx.fillStyle = "#070B16";
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.08)";
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }
  }
}

function drawYarnPixel(ctx, x, y, s, pal, glow) {
  const rr = Math.max(0.8, s * 0.1);
  ctx.save();
  // underside shadow for a thick yarn block
  roundRect(ctx, x, y + Math.max(1, s * 0.06), s, s, rr);
  ctx.fillStyle = pal.dark;
  ctx.fill();
  // saturated body
  const g = ctx.createLinearGradient(x, y, x + s, y + s);
  g.addColorStop(0, pal.light);
  g.addColorStop(0.38, pal.hex);
  g.addColorStop(1, pal.dark);
  roundRect(ctx, x, y, s, s, rr);
  ctx.fillStyle = g;
  ctx.fill();
  // clip yarn windings to the block
  ctx.beginPath();
  rounded(ctx, x, y, s, s, rr);
  ctx.clip();
  const step = Math.max(2, s * 0.2);
  ctx.lineCap = "round";
  ctx.lineWidth = Math.max(1.2, s * 0.1);
  ctx.strokeStyle = pal.light;
  ctx.globalAlpha = 0.5;
  for (let i = y + step * 0.35; i < y + s; i += step) {
    ctx.beginPath();
    ctx.moveTo(x - 1, i);
    ctx.lineTo(x + s + 1, i + s * 0.05);
    ctx.stroke();
  }
  ctx.strokeStyle = pal.dark;
  ctx.globalAlpha = 0.28;
  for (let i = y + step * 0.8; i < y + s; i += step) {
    ctx.beginPath();
    ctx.moveTo(x - 1, i);
    ctx.lineTo(x + s + 1, i + s * 0.05);
    ctx.stroke();
  }
  // soft highlight
  ctx.globalAlpha = 0.4;
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.ellipse(x + s * 0.32, y + s * 0.28, s * 0.3, s * 0.16, -0.45, 0, Math.PI * 2);
  ctx.fill();
  if (glow) {
    ctx.globalAlpha = glow;
    ctx.strokeStyle = pal.light;
    ctx.lineWidth = 2;
    roundRect(ctx, x + 0.5, y + 0.5, s - 1, s - 1, rr);
    ctx.stroke();
  }
  ctx.restore();
}

function drawStitches(ctx, game) {
  const sc = game.layout.scale || 1;
  for (const s of game.stitches) {
    const k = Math.min(1, s.t / s.dur);
    const x = s.x0 + (s.x1 - s.x0) * k;
    const y = s.y0 + (s.y1 - s.y0) * k;
    const pal = COLORS[s.color];
    // Thread pulled out of the picture toward the bobbin: a faint trail
    // from the empty cell and a short dart at the tip winding in.
    const dx = s.x1 - s.x0, dy = s.y1 - s.y0;
    const len = Math.hypot(dx, dy) || 1;
    const tail = Math.min(22 * sc, len * 0.4);
    const tx = x - (dx / len) * tail;
    const ty = y - (dy / len) * tail;
    ctx.save();
    ctx.strokeStyle = pal.hex;
    ctx.globalAlpha = 0.35 * (1 - k);
    ctx.lineWidth = 1.4 * sc;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(s.x0, s.y0);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.globalAlpha = 0.95;
    ctx.lineWidth = 2.8 * sc;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.fillStyle = pal.light;
    ctx.beginPath();
    ctx.arc(x, y, 2.6 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawTrackBobbins(ctx, game) {
  if (!game.path) return;
  const scale = game.layout.scale || 1;
  // Link bars first so bobbins sit on top
  const byLink = new Map();
  for (const b of game.track) {
    if (!b.linkId) continue;
    if (!byLink.has(b.linkId)) byLink.set(b.linkId, []);
    byLink.get(b.linkId).push(b);
  }
  ctx.save();
  for (const group of byLink.values()) {
    if (group.length < 2) continue;
    const pts = group.map((b) => game.path.at(b.pos));
    ctx.strokeStyle = "#FF8A3A";
    ctx.lineWidth = 5 * scale;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
    ctx.strokeStyle = "#FFE08A";
    ctx.lineWidth = 2 * scale;
    ctx.stroke();
  }
  ctx.restore();
  for (const b of game.track) {
    const pt = game.path.at(b.pos);
    const ang = (pt.angle || 0);
    drawBobbin(ctx, pt.x, pt.y, b.color, b.count, scale, ang, { empty: b.count <= 0 });
  }
}

function drawBobbin(ctx, x, y, color, count, scale = 1, angle = 0) {
  const pal = COLORS[color] || COLORS.coral;
  const rad = bobbinRadius(count) * scale;
  ctx.save();
  ctx.translate(x, y);
  // Shadow and the count badge stay in screen space so the number is
  // always upright, even while the spool rolls with the rail at corners.
  ctx.beginPath();
  ctx.arc(1, 3, rad, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.fill();

  ctx.save();
  if (angle) ctx.rotate(angle);

  // wood flange
  const wood = ctx.createRadialGradient(-rad * 0.3, -rad * 0.35, rad * 0.1, 0, 0, rad);
  wood.addColorStop(0, "#E0B86A");
  wood.addColorStop(0.55, "#A86A30");
  wood.addColorStop(1, "#5A3010");
  ctx.beginPath();
  ctx.arc(0, 0, rad, 0, Math.PI * 2);
  ctx.fillStyle = wood;
  ctx.fill();

  // yarn
  const yarnR = rad * 0.86;
  ctx.beginPath();
  ctx.arc(0, 0, yarnR, 0, Math.PI * 2);
  const yarn = ctx.createRadialGradient(-yarnR * 0.3, -yarnR * 0.3, yarnR * 0.08, 0, 0, yarnR);
  yarn.addColorStop(0, pal.light);
  yarn.addColorStop(0.45, pal.hex);
  yarn.addColorStop(1, pal.dark);
  ctx.fillStyle = yarn;
  ctx.fill();
  ctx.strokeStyle = pal.dark;
  ctx.lineWidth = 1;
  // winding rings
  ctx.globalAlpha = 0.35;
  for (let i = 3; i < 8; i++) {
    ctx.beginPath();
    ctx.arc(0, 0, yarnR * (i / 9), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // core
  const coreR = rad * 0.34;
  const core = ctx.createRadialGradient(-coreR * 0.3, -coreR * 0.3, 1, 0, 0, coreR);
  core.addColorStop(0, "#F6E0B0");
  core.addColorStop(0.6, "#C4944A");
  core.addColorStop(1, "#6A3E14");
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, Math.PI * 2);
  ctx.fillStyle = core;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, coreR * 0.45, 0, Math.PI * 2);
  ctx.fillStyle = "#120A06";
  ctx.fill();

  ctx.restore(); // end spool rotation — badge stays screen-upright

  // count badge — large, bold, dark pill, readable at phone size
  const label = String(count);
  const fontPx = Math.max(16, rad * 0.62);
  ctx.font = `700 ${fontPx}px Fredoka, sans-serif`;
  const tw = Math.max(ctx.measureText(label).width + fontPx * 0.85, rad * 1.15);
  const th = Math.max(18, fontPx * 1.15);
  const by = rad * 0.42;
  roundRect(ctx, -tw / 2, by, tw, th, th / 2);
  ctx.fillStyle = "rgba(6, 10, 20, 0.94)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = Math.max(1.2, rad * 0.06);
  ctx.stroke();
  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 0, by + th / 2 + 0.5);

  ctx.restore();
}

function drawParticles(ctx, game) {
  for (const p of game.particles) {
    const k = Math.min(1, p.t / 0.4);
    const pal = COLORS[p.color] || COLORS.coral;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.globalAlpha = 1 - k;
    if (p.kind === "stitch") {
      const sc = (game.layout && game.layout.scale) || 1;
      const s = (6 + k * 8) * sc;
      ctx.strokeStyle = pal.hex;
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-s, -s); ctx.lineTo(s, s);
      ctx.moveTo(s, -s); ctx.lineTo(-s, s);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, (8 + k * 16) * ((game.layout && game.layout.scale) || 1), 0, Math.PI * 2);
      ctx.strokeStyle = pal.light;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawWinGlow(ctx, game, t) {
  const plate = contentRect(game);
  const pulse = 0.45 + Math.sin(t * 5) * 0.2;
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.strokeStyle = "#FFE08A";
  ctx.lineWidth = 4 * (game.layout.scale || 1);
  ctx.shadowColor = "#FFE08A";
  ctx.shadowBlur = 18 * (game.layout.scale || 1);
  roundRect(ctx, plate.x - 8, plate.y - 8, plate.w + 16, plate.h + 16, 12);
  ctx.stroke();
  ctx.restore();
}

function rounded(ctx, x, y, w, h, r) {
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  rounded(ctx, x, y, w, h, r);
}

export function bobbinHTML(bob, extraClass = "") {
  if (!bob) return "";
  const revealed = !bob.mystery || bob.revealed;
  const band = sizeBand(bob.count);
  const colorCls = revealed ? bob.color : "mystery";
  const cls = `bobbin s${band} ${colorCls} ${extraClass}`.trim();
  const label = revealed ? bob.count : "?";
  const link = bob.linkId ? ` data-link="${bob.linkId}"` : "";
  return `<div class="${cls}" data-id="${bob.id}"${link}>
    <div class="flange"></div>
    <div class="spool"></div>
    <div class="core"></div>
    <div class="hole"></div>
    <div class="count">${label}</div>
  </div>`;
}
